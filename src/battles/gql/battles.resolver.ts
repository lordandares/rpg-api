import { Args, Int, Mutation, Resolver } from '@nestjs/graphql';
import { BattlesService } from '../app/battles.service';
import { BattleResult } from './entities/battle-result.entity';

@Resolver()
export class BattlesResolver {
  constructor(private readonly svc: BattlesService) {}

  @Mutation(() => BattleResult)
  startBattle(
    @Args('PlayerA', { type: () => Int }) aId: number,
    @Args('PlayerB', { type: () => Int }) bId: number,
  ) {
    return this.svc.start(aId, bId);
  }
}
