import { Field, ObjectType } from '@nestjs/graphql';

@ObjectType()
export class BattleResult {
  @Field() winnerId!: number;
  @Field() loserId!: number;
  @Field() winnerName!: string;
  @Field() loserName!: string;
  @Field(() => [String]) log!: string[];
}
