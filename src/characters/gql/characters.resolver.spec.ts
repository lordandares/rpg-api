import { Test } from '@nestjs/testing';
import { CharactersResolver } from './characters.resolver';
import { CharactersService } from '../app/characters.service';
import { JobEnum } from './entities/character.entity';

describe('CharactersResolver', () => {
  let resolver: CharactersResolver;
  const svc = {
    create: jest.fn(),
    findAll: jest.fn(),
    findOne: jest.fn(),
    update: jest.fn(),
    remove: jest.fn(),
    levelUp: jest.fn(),
    changeJob: jest.fn(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    const moduleRef = await Test.createTestingModule({
      providers: [
        CharactersResolver,
        { provide: CharactersService, useValue: svc },
      ],
    }).compile();

    resolver = moduleRef.get(CharactersResolver);
  });

  it('createCharacter calls service.create', async () => {
    const input = { name: 'Hero', job: JobEnum.Warrior };
    const expected = { id: 1, ...input };
    svc.create.mockResolvedValue(expected);

    const result = await resolver.createCharacter(input as any);

    expect(svc.create).toHaveBeenCalledWith(input);
    expect(result).toEqual(expected);
  });

  it('findAll calls service.findAll', async () => {
    const expected = [{ id: 1 }, { id: 2 }];
    svc.findAll.mockResolvedValue(expected);

    const result = await resolver.findAll();

    expect(svc.findAll).toHaveBeenCalled();
    expect(result).toEqual(expected);
  });

  it('findOne calls service.findOne', async () => {
    const expected = { id: 5, name: 'UnitTest' };
    svc.findOne.mockResolvedValue(expected);

    const result = await resolver.findOne(5);

    expect(svc.findOne).toHaveBeenCalledWith(5);
    expect(result).toEqual(expected);
  });

  it('updateCharacter calls service.update', async () => {
    const input = { id: 10, name: 'UpdatedName' };
    const expected = { id: 10, name: 'UpdatedName' };
    svc.update.mockResolvedValue(expected);

    const result = await resolver.updateCharacter(input as any);

    expect(svc.update).toHaveBeenCalledWith(10, input);
    expect(result).toEqual(expected);
  });

  it('removeCharacter calls service.remove', async () => {
    const expected = { id: 7 };
    svc.remove.mockResolvedValue(expected);

    const result = await resolver.removeCharacter(7);

    expect(svc.remove).toHaveBeenCalledWith(7);
    expect(result).toEqual(expected);
  });

  it('levelUp calls service.levelUp', async () => {
    const expected = { id: 3, level: 2 };
    svc.levelUp.mockResolvedValue(expected);

    const result = await resolver.levelUp(3);

    expect(svc.levelUp).toHaveBeenCalledWith(3);
    expect(result).toEqual(expected);
  });

  it('changeJob calls service.changeJob', async () => {
    const expected = { id: 8, job: JobEnum.Mage };
    svc.changeJob.mockResolvedValue(expected);

    const result = await resolver.changeJob(8, JobEnum.Mage);

    expect(svc.changeJob).toHaveBeenCalledWith(8, JobEnum.Mage);
    expect(result).toEqual(expected);
  });

  it('propagates errors from the service', async () => {
    const err = new Error('boom');
    svc.findOne.mockRejectedValue(err);

    await expect(resolver.findOne(99)).rejects.toThrow(err);
  });
});
