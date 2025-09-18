/* eslint-disable @typescript-eslint/no-unsafe-argument */
import { Test } from '@nestjs/testing';
import { BadRequestException, NotFoundException } from '@nestjs/common';

import { CharactersService } from '../app/characters.service';
import { CharactersRepoPort } from '../domain/ports/characters.repo.port';
import { MemoryCharactersRepo } from '../infra/memory/memory-characters.repo';

import { Job, baseStats } from '../domain/character.model';
import { JobEnum } from '../gql/entities/character.entity';

function makeCreateInput(name: string, job: JobEnum) {
  return { name, job };
}

describe('CharactersService (with MemoryCharactersRepo)', () => {
  let svc: CharactersService;

  beforeEach(async () => {
    const mod = await Test.createTestingModule({
      providers: [
        CharactersService,
        { provide: CharactersRepoPort, useClass: MemoryCharactersRepo },
      ],
    }).compile();

    svc = mod.get(CharactersService);
  });

  it('creates a character with base stats and level 1', async () => {
    const out = await svc.create(makeCreateInput('John_', JobEnum.Warrior));

    expect(out.id).toBe(1);
    expect(out.name).toBe('John_');
    expect(out.job).toBe(JobEnum.Warrior);
    expect(out.alive).toBe(true);

    const base = baseStats('Warrior' as Job);
    expect(out.hp).toBe(base.hpMax);
    expect(out.stats).toEqual(base);

    expect(out.level).toBe(1);

    expect(typeof out.attackModifier).toBe('number');
    expect(typeof out.speedModifier).toBe('number');
  });

  it('findAll returns the created characters', async () => {
    await svc.create(makeCreateInput('A___', JobEnum.Warrior));
    await svc.create(makeCreateInput('B___', JobEnum.Mage));
    const all = await svc.findAll();

    expect(all.length).toBe(2);
    expect(all.map((c) => c.name)).toEqual(['A___', 'B___']);
  });

  it('findOne returns character and throws if not found', async () => {
    const created = await svc.create(makeCreateInput('Solo_', JobEnum.Thief));
    const found = await svc.findOne(created.id);

    expect(found.id).toBe(created.id);
    await expect(svc.findOne(999)).rejects.toBeInstanceOf(NotFoundException);
  });

  it('update can rename but forbids job change (use changeJob)', async () => {
    const made = await svc.create(makeCreateInput('OldName', JobEnum.Mage));

    const renamed = await svc.update(made.id, {
      id: made.id,
      name: 'NewName',
    } as any);
    expect(renamed.name).toBe('NewName');
    expect(renamed.job).toBe(JobEnum.Mage);

    await expect(
      svc.update(made.id, { id: made.id, job: JobEnum.Warrior } as any),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('levelUp increases level, raises stats, and clamps hp to new max', async () => {
    const c = await svc.create(makeCreateInput('Lvl_', JobEnum.Warrior));

    const before = await svc.findOne(c.id);
    const beforeMax = before.stats.hpMax;

    const after = await svc.levelUp(c.id);
    expect(after.level).toBe(2);
    expect(after.stats.hpMax).toBeGreaterThan(beforeMax);
    expect(after.hp).toBeLessThanOrEqual(after.stats.hpMax);
  });

  it('levelUp throws if character not found or dead', async () => {
    await expect(svc.levelUp(999)).rejects.toBeInstanceOf(NotFoundException);

    const made = await svc.create(makeCreateInput('Dead_', JobEnum.Mage));
    await svc.remove(made.id);
    await expect(svc.levelUp(made.id)).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });

  it('changeJob rebases stats to new job and clamps HP', async () => {
    const made = await svc.create(makeCreateInput('Switcher', JobEnum.Warrior));
    const before = await svc.findOne(made.id);

    const changed = await svc.changeJob(made.id, JobEnum.Mage);
    expect(changed.job).toBe(JobEnum.Mage);

    const mageBase = baseStats('Mage' as Job);
    expect(changed.stats).toEqual(mageBase);
    expect(changed.hp).toBeLessThanOrEqual(mageBase.hpMax);

    expect(typeof changed.attackModifier).toBe('number');
    expect(typeof changed.speedModifier).toBe('number');

    expect(changed.stats).not.toEqual(before.stats);
  });

  it('remove returns the removed character, then findOne throws', async () => {
    const c = await svc.create(makeCreateInput('Temp_', JobEnum.Thief));
    const removed = await svc.remove(c.id);

    expect(removed.id).toBe(c.id);
    await expect(svc.findOne(c.id)).rejects.toBeInstanceOf(NotFoundException);
  });
});
