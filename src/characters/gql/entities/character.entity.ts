import { Field, Int, ObjectType, registerEnumType } from '@nestjs/graphql';

export enum JobEnum {
  Warrior = 'Warrior',
  Thief = 'Thief',
  Mage = 'Mage',
}
registerEnumType(JobEnum, { name: 'Job' });

@ObjectType()
export class StatsGQL {
  @Field(() => Int) hpMax!: number;
  @Field(() => Int) strength!: number;
  @Field(() => Int) dexterity!: number;
  @Field(() => Int) intelligence!: number;
}

@ObjectType()
export class Character {
  @Field(() => Int) id!: number;
  @Field() name!: string;
  @Field(() => JobEnum) job!: JobEnum;
  @Field() alive!: boolean;
  @Field(() => Int) hp!: number;
  @Field(() => StatsGQL) stats!: StatsGQL;
  @Field(() => Int) level!: number;
  @Field(() => Int) attackModifier!: number;
  @Field(() => Int) speedModifier!: number;
  @Field(() => Int) maxHp!: number;
}
