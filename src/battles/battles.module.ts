import { Module } from '@nestjs/common';
import { BattlesService } from './app/battles.service';
import { BattlesResolver } from './gql/battles.resolver';
import { CharactersModule } from '../characters/characters.module';

@Module({
  imports: [CharactersModule],
  providers: [BattlesService, BattlesResolver],
})
export class BattlesModule {}
