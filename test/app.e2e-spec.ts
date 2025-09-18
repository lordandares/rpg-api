/* eslint-disable @typescript-eslint/no-unsafe-call */
/* eslint-disable @typescript-eslint/no-unsafe-return */
/* eslint-disable @typescript-eslint/no-unsafe-member-access */
/* eslint-disable @typescript-eslint/no-unsafe-assignment */
// test/app.e2e-spec.ts
import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module';

function gql(app: INestApplication, query: string, variables?: any) {
  return request(app.getHttpServer())
    .post('/graphql')
    .send({ query, variables })
    .then((res: { status: number; body: any }) => {
      if (res.status !== 200) {
        console.error('GraphQL error:', JSON.stringify(res.body, null, 2));
      }
      expect(res.status).toBe(200);
      return res;
    });
}

describe('GraphQL E2E', () => {
  let app: INestApplication;

  // fresh app for each test keeps the in-memory repo isolated
  beforeEach(async () => {
    const modRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = modRef.createNestApplication();
    await app.init();
  });

  afterEach(async () => {
    await app.close();
  });

  it('creates, lists, fetches details (hp & maxHp), renames, levels up, changes job, and battles', async () => {
    // 1) Create two characters
    const CREATE = /* GraphQL */ `
      mutation Create($name: String!, $job: Job!) {
        createCharacter(createCharacterInput: { name: $name, job: $job }) {
          id
          name
          job
          hp
          alive
          maxHp
          stats {
            hpMax
            strength
            dexterity
            intelligence
          }
          attackModifier
          speedModifier
        }
      }
    `;

    const a = await gql(app, CREATE, { name: 'Alice_', job: 'Warrior' }).then(
      (r: { body: { data: { createCharacter: any } } }) =>
        r.body.data.createCharacter,
    );
    const b = await gql(app, CREATE, { name: 'Bob__', job: 'Mage' }).then(
      (r: { body: { data: { createCharacter: any } } }) =>
        r.body.data.createCharacter,
    );

    expect(a.name).toBe('Alice_');
    expect(a.job).toBe('Warrior');
    expect(a.hp).toBe(a.stats.hpMax);
    expect(a.maxHp).toBe(a.stats.hpMax); // derived via ResolveField

    expect(b.name).toBe('Bob__');
    expect(b.job).toBe('Mage');

    // 2) List
    const LIST = /* GraphQL */ `
      query {
        characters {
          id
          name
          job
        }
      }
    `;
    const list = await gql(app, LIST).then(
      (r: { body: { data: { characters: any } } }) => r.body.data.characters,
    );
    expect(list.map((x: any) => x.name).sort()).toEqual(['Alice_', 'Bob__']);

    // 3) Details
    const GET_ONE = /* GraphQL */ `
      query One($id: Int!) {
        character(id: $id) {
          id
          name
          job
          hp
          alive
          maxHp
          stats {
            hpMax
            strength
            dexterity
            intelligence
          }
          attackModifier
          speedModifier
        }
      }
    `;
    const detA1 = await gql(app, GET_ONE, { id: Number(a.id) }).then(
      (r: { body: { data: { character: any } } }) => r.body.data.character,
    );
    expect(detA1.id).toBe(a.id);
    expect(detA1.maxHp).toBe(detA1.stats.hpMax);

    // 4) Rename (update)
    const UPDATE = /* GraphQL */ `
      mutation Upd($id: Int!, $name: String) {
        updateCharacter(updateCharacterInput: { id: $id, name: $name }) {
          id
          name
          job
        }
      }
    `;
    const updA = await gql(app, UPDATE, {
      id: Number(a.id),
      name: 'AliceX',
    }).then(
      (r: { body: { data: { updateCharacter: any } } }) =>
        r.body.data.updateCharacter,
    );
    expect(updA.name).toBe('AliceX');

    // 5) Level up
    const LEVEL_UP = /* GraphQL */ `
      mutation Level($id: Int!) {
        levelUp(id: $id) {
          id
          name
          hp
          maxHp
          stats {
            hpMax
            strength
            dexterity
            intelligence
          }
          attackModifier
          speedModifier
        }
      }
    `;
    const lvlA = await gql(app, LEVEL_UP, { id: Number(a.id) }).then(
      (r: { body: { data: { levelUp: any } } }) => r.body.data.levelUp,
    );
    expect(lvlA.maxHp).toBe(lvlA.stats.hpMax);
    expect(lvlA.hp).toBeLessThanOrEqual(lvlA.maxHp);

    // 6) Change job (rebase stats, clamp HP)
    const CHANGE_JOB = /* GraphQL */ `
      mutation CJ($id: Int!, $job: Job!) {
        changeJob(id: $id, job: $job) {
          id
          name
          job
          hp
          maxHp
          stats {
            hpMax
            strength
            dexterity
            intelligence
          }
          attackModifier
          speedModifier
        }
      }
    `;
    const cjA = await gql(app, CHANGE_JOB, {
      id: Number(a.id),
      job: 'Mage',
    }).then(
      (r: { body: { data: { changeJob: any } } }) => r.body.data.changeJob,
    );
    expect(cjA.job).toBe('Mage');
    expect(cjA.maxHp).toBe(cjA.stats.hpMax);
    expect(cjA.hp).toBeLessThanOrEqual(cjA.maxHp);

    // 7) Battle end-to-end
    const START_BATTLE = /* GraphQL */ `
      mutation Battle($a: Int!, $b: Int!) {
        startBattle(PlayerA: $a, PlayerB: $b) {
          winnerId
          loserId
          log
        }
      }
    `;
    const battle = await gql(app, START_BATTLE, {
      a: Number(a.id),
      b: Number(b.id),
    }).then(
      (r: { body: { data: { startBattle: any } } }) => r.body.data.startBattle,
    );

    expect([battle.winnerId, battle.loserId].sort()).toEqual(
      [Number(a.id), Number(b.id)].sort(),
    );
    expect(Array.isArray(battle.log)).toBe(true);
    expect(battle.log[0]).toMatch(/Battle between .* begins!/);
    expect(battle.log[battle.log.length - 1]).toMatch(/wins the battle!/);

    // verify persistence: loser dead, winner alive with remaining HP
    const detA2 = await gql(app, GET_ONE, { id: Number(a.id) }).then(
      (r: { body: { data: { character: any } } }) => r.body.data.character,
    );
    const detB2 = await gql(app, GET_ONE, { id: Number(b.id) }).then(
      (r: { body: { data: { character: any } } }) => r.body.data.character,
    );

    const loserAfter = battle.loserId === Number(a.id) ? detA2 : detB2;
    const winnerAfter = battle.winnerId === Number(a.id) ? detA2 : detB2;

    expect(loserAfter).toMatchObject({ alive: false, hp: 0 });
    expect(winnerAfter.alive).toBe(true);
    expect(winnerAfter.hp).toBeGreaterThan(0);
  });

  it('returns a GraphQL error when trying to battle the same id twice', async () => {
    const CREATE = `
      mutation($name: String!, $job: Job!) {
        createCharacter(createCharacterInput: { name: $name, job: $job }) { id }
      }
    `;
    const c = await gql(app, CREATE, { name: 'Solo_', job: 'Thief' }).then(
      (r: { body: { data: { createCharacter: any } } }) =>
        r.body.data.createCharacter,
    );

    // same ids -> BadRequestException surfaces as GraphQL error
    const BATTLE = `mutation($id: Int!) { startBattle(PlayerA: $id, PlayerB: $id) { winnerId } }`;
    const res = await request(app.getHttpServer())
      .post('/graphql')
      .send({ query: BATTLE, variables: { id: Number(c.id) } });

    expect(res.status).toBe(200);
    expect(res.body.errors?.length).toBe(1);
    expect(String(res.body.errors[0].message)).toMatch(
      /Choose two different characters/,
    );
  });
});
