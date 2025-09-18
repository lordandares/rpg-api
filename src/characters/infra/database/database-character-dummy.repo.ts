import { CharactersRepoPort } from '../../domain/ports/characters.repo.port';
import { CharacterModel } from '../../domain/character.model';

/**
 * Dummy DB repo — simulates an async database by adding delays
 * and keeping everything in an internal array, the purpose is to show the use of the adapter and port
 */
export class DummyDbCharactersRepo implements CharactersRepoPort {
  private table: CharacterModel[] = [];

  private async simulateLatency<T>(result: T, ms = 30): Promise<T> {
    return new Promise((resolve) => setTimeout(() => resolve(result), ms));
  }

  async create(c: CharacterModel): Promise<void> {
    this.table.push({ ...c });
    await this.simulateLatency(undefined);
  }

  async findById(id: number): Promise<CharacterModel | null> {
    const row = this.table.find((r) => r.id === id);
    return this.simulateLatency(row ? { ...row } : null);
  }

  async list(): Promise<CharacterModel[]> {
    return this.simulateLatency(this.table.map((r) => ({ ...r })));
  }

  async save(c: CharacterModel): Promise<void> {
    const idx = this.table.findIndex((r) => r.id === c.id);
    if (idx >= 0) {
      this.table[idx] = { ...c };
    } else {
      this.table.push({ ...c });
    }
    await this.simulateLatency(undefined);
  }

  async remove(id: number): Promise<CharacterModel | null> {
    const idx = this.table.findIndex((r) => r.id === id);
    if (idx >= 0) {
      const [removed] = this.table.splice(idx, 1);
      return this.simulateLatency({ ...removed });
    }
    return this.simulateLatency(null);
  }
}
