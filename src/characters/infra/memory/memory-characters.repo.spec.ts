import { MemoryCharactersRepo } from './memory-characters.repo';
import type { CharacterModel, Job } from '../../domain/character.model';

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
  level: number = 1,
): CharacterModel {
  return {
    id,
    name,
    job,
    alive: true,
    hp: hp ?? stats.hpMax,
    stats: { ...stats },
    level,
  } as CharacterModel;
}

const BASE = {
  Warrior: { hpMax: 20, strength: 10, dexterity: 5, intelligence: 5 },
  Thief: { hpMax: 15, strength: 4, dexterity: 10, intelligence: 4 },
  Mage: { hpMax: 12, strength: 5, dexterity: 6, intelligence: 10 },
} as const;

describe('MemoryCharactersRepo', () => {
  let repo: MemoryCharactersRepo;

  beforeEach(() => {
    repo = new MemoryCharactersRepo();
  });

  it('creates and finds by id', async () => {
    const c = makeChar(1, 'Alice', 'Warrior', BASE.Warrior);
    await repo.create(c);

    const found = await repo.findById(1);
    expect(found).toBeTruthy();
    expect(found!.id).toBe(1);
    expect(found!.name).toBe('Alice');
    expect(found!.job).toBe('Warrior');
  });

  it('returns null for unknown id', async () => {
    const found = await repo.findById(999);
    expect(found).toBeNull();
  });

  it('lists all characters', async () => {
    await repo.create(makeChar(1, 'A', 'Warrior', BASE.Warrior));
    await repo.create(makeChar(2, 'B', 'Mage', BASE.Mage));
    const all = await repo.list();
    expect(all.map((c) => c.id).sort()).toEqual([1, 2]);
  });

  it('save updates character and byName index', async () => {
    await repo.create(makeChar(10, 'OldName', 'Thief', BASE.Thief));

    const before = await repo.findById(10);
    expect(before!.name).toBe('OldName');

    // change name and hp
    const changed = { ...before!, name: 'NewName', hp: 7 };
    await repo.save(changed);

    const after = await repo.findById(10);
    expect(after!.name).toBe('NewName');
    expect(after!.hp).toBe(7);

    // byName index switched
    const byOld = await repo.findByName('OldName');
    const byNew = await repo.findByName('NewName');
    expect(byOld).toBeNull();
    expect(byNew).toBeTruthy();
    expect(byNew!.id).toBe(10);
  });

  it('remove deletes from store and clears byName index, returning the removed clone', async () => {
    await repo.create(makeChar(20, 'Temp_', 'Mage', BASE.Mage));

    const removed = await repo.remove(20);
    expect(removed).toBeTruthy();
    expect(await repo.findById(20)).toBeNull();
    expect(await repo.findByName('Temp_')).toBeNull();
  });

  it('findByName returns by case-insensitive match', async () => {
    await repo.create(makeChar(30, 'CaseName', 'Warrior', BASE.Warrior));
    expect((await repo.findByName('casename'))!.id).toBe(30);
    expect((await repo.findByName('CASENAME'))!.id).toBe(30);
  });

  it('returns deep clones so external mutation cannot affect stored state (findById)', async () => {
    await repo.create(makeChar(40, 'CloneMe', 'Thief', BASE.Thief));
    const a = await repo.findById(40);
    expect(a).toBeTruthy();

    // mutate the object returned by repo
    a!.name = 'Hacked';
    a!.stats.dexterity = 999;

    // fetch again: should be unchanged
    const again = await repo.findById(40);
    expect(again!.name).toBe('CloneMe');
    expect(again!.stats.dexterity).toBe(BASE.Thief.dexterity);
  });

  it('returns deep clones in list() as well', async () => {
    await repo.create(makeChar(50, 'ListA', 'Warrior', BASE.Warrior));
    const arr = await repo.list();
    arr[0].name = 'Mutated';
    arr[0].stats.strength = 123;

    const again = await repo.findById(50);
    expect(again!.name).toBe('ListA');
    expect(again!.stats.strength).toBe(BASE.Warrior.strength);
  });

  it('concurrent saves are serialized via mutex (no index corruption)', async () => {
    await repo.create(makeChar(60, 'Race', 'Warrior', BASE.Warrior));

    const first = await repo.findById(60);

    // create two concurrent save operations changing the name differently
    const v1 = { ...first!, name: 'RaceA' };
    const v2 = { ...first!, name: 'RaceB' };

    await Promise.all([repo.save(v1), repo.save(v2)]);

    // final state should be one of the two names (whichever saved last),
    // and byName index must point correctly (no stale entry left)
    const final = await repo.findById(60);
    expect(['RaceA', 'RaceB']).toContain(final!.name);

    const byA = await repo.findByName('RaceA');
    const byB = await repo.findByName('RaceB');

    // exactly one of these should resolve to id 60; the other should be null
    const hits = [byA?.id === 60, byB?.id === 60].filter(Boolean).length;
    expect(hits).toBe(1);
  });

  it('remove on unknown id returns null and does nothing', async () => {
    await repo.create(makeChar(70, 'Exists', 'Mage', BASE.Mage));
    const rem = await repo.remove(999);
    expect(rem).toBeNull();

    // original still there
    expect((await repo.findById(70))!.name).toBe('Exists');
  });
});
