import {
  Resolver,
  Query,
  Mutation,
  Args,
  Int,
  ResolveField,
  Parent,
} from '@nestjs/graphql';
import { CharactersService } from '../app/characters.service';
import { Character, JobEnum } from './entities/character.entity';
import { CreateCharacterInput } from './dto/create-character.input';
import { UpdateCharacterInput } from './dto/update-character.input';

@Resolver(() => Character)
export class CharactersResolver {
  constructor(private readonly charactersService: CharactersService) {}

  @ResolveField(() => Int)
  maxHp(@Parent() c: Character) {
    return c.stats.hpMax;
  }

  @Mutation(() => Character)
  createCharacter(
    @Args('createCharacterInput') createCharacterInput: CreateCharacterInput,
  ) {
    return this.charactersService.create(createCharacterInput);
  }

  @Query(() => [Character], { name: 'characters' })
  findAll() {
    return this.charactersService.findAll();
  }

  @Query(() => Character, { name: 'character' })
  findOne(@Args('id', { type: () => Int }) id: number) {
    return this.charactersService.findOne(id);
  }

  @Mutation(() => Character)
  updateCharacter(
    @Args('updateCharacterInput') updateCharacterInput: UpdateCharacterInput,
  ) {
    return this.charactersService.update(
      updateCharacterInput.id,
      updateCharacterInput,
    );
  }

  @Mutation(() => Character)
  removeCharacter(@Args('id', { type: () => Int }) id: number) {
    return this.charactersService.remove(id);
  }

  @Mutation(() => Character)
  levelUp(@Args('id', { type: () => Int }) id: number) {
    return this.charactersService.levelUp(id);
  }

  @Mutation(() => Character)
  changeJob(
    @Args('id', { type: () => Int }) id: number,
    @Args('job', { type: () => JobEnum }) job: JobEnum,
  ) {
    return this.charactersService.changeJob(id, job);
  }
}
