import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { CharactersRepoPort } from '../../characters/domain/ports/characters.repo.port';
import {
  CharacterModel,
  attackModifier,
  speedModifier,
} from '../../characters/domain/character.model';

function randIntInclusive(max: number, rng = Math.random): number {
  if (max <= 0) return 0;
  return Math.floor(rng() * (max + 1));
}

@Injectable()
export class BattlesService {
  constructor(private readonly repo: CharactersRepoPort) {}

  private ensureChar(id: number): Promise<CharacterModel> {
    return this.repo.findById(id).then((c) => {
      if (!c) throw new NotFoundException('Character not found');
      return c;
    });
  }

  async start(aId: number, bId: number, rng: () => number = Math.random) {
    if (aId === bId)
      throw new BadRequestException('Choose two different characters');

    // Clone working copies so we can persist at the end of each round/turn
    const A = structuredClone(await this.ensureChar(aId));
    const B = structuredClone(await this.ensureChar(bId));

    if (!A.alive || !B.alive) {
      throw new BadRequestException('Both characters must be alive to battle');
    }

    const log: string[] = [];
    log.push(
      `Battle between ${A.name} (${A.job}) - ${A.hp} HP and ${B.name} (${B.job}) - ${B.hp} HP begins!`,
    );

    const takeTurn = (attacker: CharacterModel, defender: CharacterModel) => {
      const dmg = randIntInclusive(attackModifier(attacker), rng);
      defender.hp = Math.max(0, defender.hp - dmg);
      if (defender.hp === 0) defender.alive = false;
      log.push(
        `${attacker.name} attacks ${defender.name} for ${dmg}, ${defender.name} has ${defender.hp} HP remaining.`,
      );
    };

    while (A.alive && B.alive) {
      // decide order (ignore draws in log)
      let sA = randIntInclusive(speedModifier(A), rng);
      let sB = randIntInclusive(speedModifier(B), rng);
      while (sA === sB) {
        sA = randIntInclusive(speedModifier(A), rng);
        sB = randIntInclusive(speedModifier(B), rng);
      }

      if (sA > sB) {
        log.push(
          `${A.name} ${sA} speed was faster than ${B.name} ${sB} speed and will begin this round.`,
        );
        takeTurn(A, B);
        if (B.alive) takeTurn(B, A);
      } else {
        log.push(
          `${B.name} ${sB} speed was faster than ${A.name} ${sA} speed and will begin this round.`,
        );
        takeTurn(B, A);
        if (A.alive) takeTurn(A, B);
      }
    }

    const winner = A.alive ? A : B;
    const loser = A.alive ? B : A;

    log.push(
      `${winner.name} wins the battle! ${winner.name} still has ${winner.hp} HP remaining!`,
    );

    // Persist final states so F2/F3 reflect dead/victor HP
    await this.repo.save(A);
    await this.repo.save(B);

    return {
      winnerId: winner.id,
      winnerName: winner.name,
      loserId: loser.id,
      loserName: loser.name,
      log,
    };
  }
}
