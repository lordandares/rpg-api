/* eslint-disable @typescript-eslint/no-unsafe-member-access */
/* eslint-disable @typescript-eslint/no-unsafe-call */
/* eslint-disable @typescript-eslint/no-unsafe-assignment */
import { CharactersRepoPort } from '../../domain/ports/characters.repo.port';
import { CharacterModel } from '../../domain/character.model';
import { Mutex } from 'async-mutex';

// eslint-disable-next-line @typescript-eslint/no-unsafe-return
const clone = <T>(v: T): T => JSON.parse(JSON.stringify(v));

export class MemoryCharactersRepo implements CharactersRepoPort {
  private byId = new Map<number, CharacterModel>();
  private byName = new Map<string, number>();
  private lock = new Mutex();

  async create(c: CharacterModel) {
    await this.lock.runExclusive(() => {
      this.byId.set(c.id, clone(c));
      this.byName.set(c.name.toLowerCase(), c.id);
    });
  }

  async findById(id: number) {
    const v = this.byId.get(id);
    return await Promise.resolve(v ? clone(v) : null);
  }

  async list() {
    return await Promise.resolve([...this.byId.values()].map(clone));
  }

  async save(c: CharacterModel) {
    await this.lock.runExclusive(() => {
      const existing = this.byId.get(c.id);
      if (existing) {
        const oldKey = existing.name.toLowerCase();
        const newKey = c.name.toLowerCase();
        if (oldKey !== newKey) {
          this.byName.delete(oldKey);
        }
      }
      this.byId.set(c.id, clone(c));
      this.byName.set(c.name.toLowerCase(), c.id);
    });
  }

  async remove(id: number) {
    let removed: CharacterModel | null = null;
    await this.lock.runExclusive(() => {
      const cur = this.byId.get(id) ?? null;
      if (cur) {
        this.byId.delete(id);
        this.byName.delete(cur.name.toLowerCase());
      }
      removed = cur ? clone(cur) : null;
    });
    return removed;
  }

  async findByName(name: string) {
    const id = this.byName.get(name.toLowerCase());
    return id ? this.findById(id) : null;
  }
}
