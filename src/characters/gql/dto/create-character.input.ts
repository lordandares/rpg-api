import { Field, InputType } from '@nestjs/graphql';
import { JobEnum } from '../entities/character.entity';
import { Matches, Length, IsEnum } from 'class-validator';

@InputType()
export class CreateCharacterInput {
  @Field()
  @Matches(/^[A-Za-z_]+$/)
  @Length(4, 15)
  name: string;

  @Field(() => JobEnum)
  @IsEnum(JobEnum)
  job: JobEnum;
}
