export type Job = 'Warrior' | 'Thief' | 'Mage';

export interface Stats {
  hpMax: number;
  strength: number;
  dexterity: number;
  intelligence: number;
}

export interface CharacterModel {
  id: number;
  name: string;
  job: Job;
  alive: boolean;
  hp: number;
  stats: Stats;
  level: number;
}

/** Base stats for level 1 */
export function baseStats(job: Job): Stats {
  switch (job) {
    case 'Warrior':
      return { hpMax: 20, strength: 10, dexterity: 5, intelligence: 5 };
    case 'Thief':
      return { hpMax: 15, strength: 4, dexterity: 10, intelligence: 4 };
    case 'Mage':
      return { hpMax: 12, strength: 5, dexterity: 6, intelligence: 10 };
  }
}

/** level-up rule :
 *  Every level: +3 HP max, +1 STR, +1 DEX, +1 INT
 */
export function applyLevelUp(c: CharacterModel) {
  c.level += 1;
  c.stats = {
    hpMax: c.stats.hpMax + 3,
    strength: c.stats.strength + 1,
    dexterity: c.stats.dexterity + 1,
    intelligence: c.stats.intelligence + 1,
  };
  // heal a bit on level up; clamp at new max
  c.hp = Math.min(c.stats.hpMax, c.hp + 3);
}

/** Modifiers depend on job + current stats */
export function attackModifier(c: CharacterModel): number {
  const { strength, dexterity, intelligence } = c.stats;
  switch (c.job) {
    case 'Warrior':
      return Math.floor(0.8 * strength + 0.2 * dexterity);
    case 'Thief':
      return Math.floor(
        0.25 * strength + 1.0 * dexterity + 0.25 * intelligence,
      );
    case 'Mage':
      return Math.floor(0.2 * strength + 0.2 * dexterity + 1.2 * intelligence);
  }
}
export function speedModifier(c: CharacterModel): number {
  const { strength, dexterity, intelligence } = c.stats;
  switch (c.job) {
    case 'Warrior':
      return Math.floor(0.6 * dexterity + 0.2 * intelligence);
    case 'Thief':
      return Math.floor(0.8 * dexterity);
    case 'Mage':
      return Math.floor(0.4 * dexterity + 0.1 * strength);
  }
}
