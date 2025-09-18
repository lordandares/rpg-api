/* eslint-disable @typescript-eslint/no-unsafe-assignment */
import { Test } from '@nestjs/testing';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { BattlesService } from '../app/battles.service';
import { CharactersRepoPort } from '../../characters/domain/ports/characters.repo.port';
import { CharacterModel, Job } from '../../characters/domain/character.model';

class FakeRepo implements CharactersRepoPort {
  private store = new Map<number, CharacterModel>();

  async create(c: CharacterModel): Promise<void> {
    await Promise.resolve(
      this.store.set(c.id, { ...c, stats: { ...c.stats } }),
    );
  }
  async findById(id: number): Promise<CharacterModel | null> {
    const v = this.store.get(id);
    return await Promise.resolve(v ? { ...v, stats: { ...v.stats } } : null);
  }
  async list(): Promise<CharacterModel[]> {
    return await Promise.resolve(
      [...this.store.values()].map((v) => ({
        ...v,
        stats: { ...v.stats },
      })),
    );
  }
  async save(c: CharacterModel): Promise<void> {
    await Promise.resolve(
      this.store.set(c.id, { ...c, stats: { ...c.stats } }),
    );
  }
  async remove(id: number): Promise<CharacterModel | null> {
    const v = this.store.get(id) ?? null;
    if (v) this.store.delete(id);
    return await Promise.resolve(v ? { ...v, stats: { ...v.stats } } : null);
  }

  seed(c: CharacterModel) {
    return this.create(c);
  }
  snapshot(id: number) {
    return this.store.get(id);
  }
}
function makeCharVals(id: number, name: string, job: string): CharacterModel {
  return {
    id,
    name,
    job: job as any,
    alive: true,
    hp: 10,
    level: 1,
    stats: { hpMax: 10, strength: 5, dexterity: 5, intelligence: 5 },
  };
}

function makeChar(
  id: number,
  name: string,
  job: Job,
  stats: {
    hpMax: number;
    strength: number;
    dexterity: number;
    intelligence: number;
  },
  hp?: number,
): CharacterModel {
  return {
    id,
    name,
    job,
    alive: true,
    hp: hp ?? stats.hpMax,
    stats: { ...stats },
  } as CharacterModel;
}

/**
 * Using the same base stats:
 * Warrior: hpMax 20, STR 10, DEX 5, INT 5  -> decent attack, moderate speed
 * Thief:   hpMax 15, STR  4, DEX 10, INT 4 -> high speed
 * Mage:    hpMax 12, STR  5, DEX  6, INT 10 -> high attack, lower speed than Thief
 */
const BASE = {
  Warrior: { hpMax: 20, strength: 10, dexterity: 5, intelligence: 5 },
  Thief: { hpMax: 15, strength: 4, dexterity: 10, intelligence: 4 },
  Mage: { hpMax: 12, strength: 5, dexterity: 6, intelligence: 10 },
} as const;

describe('BattlesService', () => {
  let svc: BattlesService;
  let repo: FakeRepo;

  beforeEach(async () => {
    repo = new FakeRepo();

    const mod = await Test.createTestingModule({
      providers: [
        BattlesService,
        { provide: CharactersRepoPort, useValue: repo },
      ],
    }).compile();

    svc = mod.get(BattlesService);
  });

  it('throws if the same character is provided twice', async () => {
    await expect(svc.start(1, 1)).rejects.toBeInstanceOf(BadRequestException);
  });

  it('throws NotFound if a character does not exist', async () => {
    await repo.seed(makeChar(1, 'Alice', 'Warrior', BASE.Warrior));
    await expect(svc.start(1, 999)).rejects.toBeInstanceOf(NotFoundException);
  });

  it('throws if either character is dead', async () => {
    const a = makeChar(1, 'Alice', 'Warrior', BASE.Warrior);
    const b = makeChar(2, 'Bob', 'Mage', BASE.Mage);
    b.alive = false;
    await repo.seed(a);
    await repo.seed(b);
    await expect(svc.start(1, 2)).rejects.toBeInstanceOf(BadRequestException);
  });

  it('runs a deterministic battle with mocked RNG and persists results', async () => {
    const thief = makeChar(1, 'Tess', 'Thief', BASE.Thief);
    const mage = makeChar(2, 'Merl_', 'Mage', BASE.Mage);

    await repo.seed(thief);
    await repo.seed(mage);

    const rng = () => 0.9999;

    const result = await svc.start(1, 2, rng);

    expect([result.winnerId, result.loserId].sort()).toEqual([1, 2]);

    expect(result.log[0]).toMatch(
      /^Battle between Tess \(Thief\) - \d+ HP and Merl_ \(Mage\) - \d+ HP begins!$/,
    );
    expect(result.log[result.log.length - 1]).toMatch(
      /wins the battle! .* still has \d+ HP remaining!$/,
    );

    const persistedA = repo.snapshot(1)!;
    const persistedB = repo.snapshot(2)!;
    const winner = result.winnerId === 1 ? persistedA : persistedB;
    const loser = result.loserId === 1 ? persistedA : persistedB;

    expect(loser.alive).toBe(false);
    expect(loser.hp).toBeGreaterThanOrEqual(0);

    expect(winner.alive).toBe(true);
    expect(winner.hp).toBeGreaterThan(0);
  });

  it('never drops HP below 0 (clamped) and sets alive=false exactly at 0', async () => {
    const a = makeChar(10, 'A', 'Warrior', { ...BASE.Warrior, hpMax: 3 }, 3);
    const b = makeChar(11, 'B', 'Mage', { ...BASE.Mage, hpMax: 3 }, 3);
    await repo.seed(a);
    await repo.seed(b);

    const rng = () => 0.9999;

    const res = await svc.start(10, 11, rng);
    const loser = repo.snapshot(res.loserId)!;
    expect(loser.hp).toBe(0);
    expect(loser.alive).toBe(false);
  });

  it('does not log the draw when deciding who starts (implicit check)', async () => {
    const a = makeChar(21, 'Quick', 'Thief', BASE.Thief);
    const b = makeChar(22, 'Slow', 'Warrior', BASE.Warrior);
    await repo.seed(a);
    await repo.seed(b);

    const seq = [0.1, 0.1, 0.9, 0.2, 0.9, 0.2, 0.9, 0.2];
    let i = 0;
    const rng = () => {
      const v = seq[i % seq.length];
      i++;
      return v;
    };

    const out = await svc.start(21, 22, rng);
    const speedLines = out.log.filter((l) => l.includes('speed was faster'));
    expect(speedLines.length).toBeGreaterThan(0);
    expect(out.log.join('\n')).not.toMatch(/draw/i);
  });

  describe('BattlesService (else branch)', () => {
    let svc: BattlesService;
    let repo: FakeRepo;

    beforeEach(async () => {
      repo = new FakeRepo();
      const mod = await Test.createTestingModule({
        providers: [
          BattlesService,
          { provide: CharactersRepoPort, useValue: repo },
        ],
      }).compile();
      svc = mod.get(BattlesService);
    });

    it('runs the branch where B is faster than A', async () => {
      const A = makeCharVals(1, 'Alice', 'Warrior');
      const B = makeCharVals(2, 'Bob', 'Mage');
      await repo.create(A);
      await repo.create(B);

      const seq = [0.1, 0.9, 0.5, 0.5];
      let i = 0;
      const rng = () => {
        const v = seq[i % seq.length];
        i++;
        return v;
      };

      const result = await svc.start(1, 2, rng);

      const fasterLine = result.log.find((l) => l.includes('speed was faster'));
      expect(fasterLine).toMatch(
        /Bob \d+ speed was faster than Alice \d+ speed/,
      );

      const attackLines = result.log.filter((l) => l.includes('attacks'));
      expect(attackLines[0]).toMatch(/^Bob attacks Alice/);

      expect([result.winnerName, result.loserName]).toContain('Alice');
      expect([result.winnerName, result.loserName]).toContain('Bob');
    });
  });
});
