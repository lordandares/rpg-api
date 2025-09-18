import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { CharactersRepoPort } from '../domain/ports/characters.repo.port';
import {
  CharacterModel,
  Job,
  baseStats,
  applyLevelUp,
  attackModifier,
  speedModifier,
} from '../domain/character.model';
import { CreateCharacterInput } from '../gql/dto/create-character.input';
import { UpdateCharacterInput } from '../gql/dto/update-character.input';
import { Character, JobEnum, StatsGQL } from '../gql/entities/character.entity';

@Injectable()
export class CharactersService {
  private idSeq = 1;
  constructor(private readonly repo: CharactersRepoPort) {}

  private toGQL(character: CharacterModel): Character {
    return {
      id: character.id,
      name: character.name,
      job: character.job as JobEnum,
      alive: character.alive,
      hp: character.hp,
      stats: { ...character.stats } as StatsGQL,
      level: character.level,
      attackModifier: attackModifier(character),
      speedModifier: speedModifier(character),
      maxHp: 100,
    };
  }

  async create(input: CreateCharacterInput): Promise<Character> {
    const stats = baseStats(input.job as Job);
    const model: CharacterModel = {
      id: this.idSeq++,
      name: input.name,
      job: input.job as Job,
      alive: true,
      hp: stats.hpMax,
      stats,
      level: 1,
    };
    await this.repo.create(model);
    return this.toGQL(model);
  }

  async findAll(): Promise<Character[]> {
    const list = await this.repo.list();
    return list.map((m) => this.toGQL(m));
  }

  async findOne(id: number): Promise<Character> {
    const character = await this.repo.findById(id);
    if (!character) throw new NotFoundException('Character not found');
    return this.toGQL(character);
  }

  async update(id: number, input: UpdateCharacterInput): Promise<Character> {
    const character = await this.repo.findById(id);
    if (!character) throw new NotFoundException('Character not found');

    if (input.name) character.name = input.name;

    // Keep job changes out
    if (input.job && input.job !== (character.job as any)) {
      throw new BadRequestException('Use changeJob mutation to change job');
    }

    await this.repo.save(character);
    return this.toGQL(character);
  }

  async levelUp(id: number): Promise<Character> {
    const character = await this.repo.findById(id);
    if (!character) throw new NotFoundException('Character not found');
    if (!character.alive)
      throw new BadRequestException('Cannot level up a dead character');

    applyLevelUp(character);
    await this.repo.save(character);
    return this.toGQL(character);
  }

  async changeJob(id: number, job: JobEnum): Promise<Character> {
    const character = await this.repo.findById(id);
    if (!character) throw new NotFoundException('Character not found');

    character.job = job as Job;
    const stat = baseStats(job as Job);
    character.stats = stat;
    character.hp = Math.min(character.hp, stat.hpMax);
    await this.repo.save(character);
    return this.toGQL(character);
  }

  async remove(id: number): Promise<Character> {
    const removed = await this.repo.remove(id);
    if (!removed) throw new NotFoundException('Character not found');
    return this.toGQL(removed);
  }
}
