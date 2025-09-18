import { CharacterModel } from '../character.model';

export abstract class CharactersRepoPort {
  abstract create(c: CharacterModel): Promise<void>;
  abstract findById(id: number): Promise<CharacterModel | null>;
  abstract list(): Promise<CharacterModel[]>;
  abstract save(c: CharacterModel): Promise<void>;
  abstract remove(id: number): Promise<CharacterModel | null>;
}
