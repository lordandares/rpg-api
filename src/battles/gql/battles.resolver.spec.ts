import { Test } from '@nestjs/testing';
import { BattlesResolver } from './battles.resolver';
import { BattlesService } from '../app/battles.service';

describe('BattlesResolver', () => {
  let resolver: BattlesResolver;
  let svc: { start: jest.Mock };

  beforeEach(async () => {
    svc = { start: jest.fn() };

    const moduleRef = await Test.createTestingModule({
      providers: [BattlesResolver, { provide: BattlesService, useValue: svc }],
    }).compile();

    resolver = moduleRef.get(BattlesResolver);
  });

  it('calls BattlesService.start with PlayerA and PlayerB and returns result', async () => {
    // Arrange
    const aId = 1;
    const bId = 2;
    const fakeResult = {
      winnerId: aId,
      winnerName: 'Alice',
      loserId: bId,
      loserName: 'Bob',
      log: [
        'Battle between ...',
        'Alice wins the battle! Alice still has 5 HP remaining!',
      ],
    };
    svc.start.mockResolvedValue(fakeResult);

    // Act
    const out = await resolver.startBattle(aId, bId);

    // Assert
    expect(svc.start).toHaveBeenCalledTimes(1);
    expect(svc.start).toHaveBeenCalledWith(aId, bId);
    expect(out).toEqual(fakeResult);
  });

  it('propagates errors from BattlesService.start', async () => {
    const aId = 10;
    const bId = 10; // same id will typically trigger a BadRequestException in the service
    const err = new Error('Choose two different characters');
    svc.start.mockRejectedValue(err);

    await expect(resolver.startBattle(aId, bId)).rejects.toThrow(err);
  });
});
