import { Module } from '@nestjs/common';
import { CharactersService } from './app/characters.service';
import { CharactersResolver } from './gql/characters.resolver';
import { CharactersRepoPort } from './domain/ports/characters.repo.port';
import { MemoryCharactersRepo } from './infra/memory/memory-characters.repo';
// For a dummy DB repo example:
//import { DummyDbCharactersRepo } from './infra/database/database-character-dummy.repo';

@Module({
  providers: [
    CharactersResolver,
    CharactersService,
    { provide: CharactersRepoPort, useClass: MemoryCharactersRepo },
    // For a dummy DB repo example:
    // { provide: CharactersRepoPort, useClass: DummyDbCharactersRepo },
  ],
  exports: [CharactersService, CharactersRepoPort],
})
export class CharactersModule {}
