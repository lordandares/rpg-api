# RPG Characters API (NestJS + GraphQL)

A backend for managing RPG characters and simulating battles.  
Implements character creation, listing, details, updates, leveling up, job changes, and a deterministic battle system with logs.  
All state is stored **in-memory** but it is using a **Hexagonal Pattern** with an example of a dummy database.

---

## Design Decisions

I chose a **Hexagonal Architecture** to decouple the core domain (characters, stats, battle logic) from delivery (GraphQL resolvers) and infrastructure (in memory repo). This ensures testability, clean boundaries, and the ability to swap adapters (DB, queues) without touching business rules. I also selected **GraphQL** because it gives clients flexible queries, introspection of all operations, and a self-documenting schema, ideal for evolving APIs while keeping a strong contract.

---

## Requirements

- Node.js 20+ (Node.js 22 also works)
- npm 10+
- Docker & Docker Compose (optional, for containerized dev)

---

## Run in Dev (local)

```bash
# install dependencies
npm install

# run with hot reload + mock seed (10 sample characters)
MOCK=true npm run start:dev
```

- API available at: `http://localhost:3000/graphql`
- If Apollo Sandbox is enabled in your GraphQL config, open that URL in a browser to explore the schema.

---

## Run with Docker Compose (no UI)

This runs the API only, equivalent to `MOCK=true npm run start:dev`.

**Run it:**
```bash
docker compose -f docker-compose.dev.yml up --build
```

---

## Use Postman (GraphQL introspection)

You can use Postman to load the GraphQL schema and run all operations:

1. Open Postman → New → GraphQL request
2. Endpoint: `http://localhost:3000/graphql`
3. Click **Introspect schema** → Postman fetches all queries & mutations.
4. Save requests in a Collection, add variables, and run queries/mutations.

---

## GraphQL Operations & Examples

### Mutations

#### Create Character
```graphql
mutation CreateCharacter($name: String!, $job: Job!) {
  createCharacter(createCharacterInput: { name: $name, job: $job }) {
    id
    name
    job
    alive
    hp
    maxHp
    stats { hpMax strength dexterity intelligence }
    attackModifier
    speedModifier
  }
}
```
**Variables**
```json
{ "name": "Alice_", "job": "Warrior" }
```

---

#### Update Character (rename only)
```graphql
mutation UpdateCharacter($id: Int!, $name: String) {
  updateCharacter(updateCharacterInput: { id: $id, name: $name }) {
    id
    name
    job
    alive
  }
}
```
**Variables**
```json
{ "id": 1, "name": "AliceX" }
```

---

#### Remove Character
```graphql
mutation RemoveCharacter($id: Int!) {
  removeCharacter(id: $id) {
    id
    name
    alive
  }
}
```
**Variables**
```json
{ "id": 1 }
```

---

#### Level Up
```graphql
mutation LevelUp($id: Int!) {
  levelUp(id: $id) {
    id
    name
    level
    hp
    maxHp
    stats { hpMax strength dexterity intelligence }
    attackModifier
    speedModifier
  }
}
```
**Variables**
```json
{ "id": 1 }
```

---

#### Change Job
```graphql
mutation ChangeJob($id: Int!, $job: Job!) {
  changeJob(id: $id, job: $job) {
    id
    name
    job
    hp
    maxHp
    stats { hpMax strength dexterity intelligence }
    attackModifier
    speedModifier
  }
}
```
**Variables**
```json
{ "id": 1, "job": "Mage" }
```

---

#### Start Battle
```graphql
mutation Battle($a: Int!, $b: Int!) {
  startBattle(PlayerA: $a, PlayerB: $b) {
    winnerId
    winnerName
    loserId
    loserName
    log
  }
}
```
**Variables**
```json
{ "a": 1, "b": 2 }
```

---

### Queries

#### List Characters
```graphql
query {
  characters {
    id
    name
    job
    alive
  }
}
```

---

#### Get Character Details
```graphql
query Character($id: Int!) {
  character(id: $id) {
    id
    name
    job
    alive
    hp
    maxHp
    stats { hpMax strength dexterity intelligence }
    attackModifier
    speedModifier
  }
}
```
**Variables**
```json
{ "id": 1 }
```

## Testing

Run unit and e2e tests:

```bash
npm run test
npm run test:cov
npm run test:e2e
```

---

## Troubleshooting

- If you see dependency conflicts in Docker builds, add `--legacy-peer-deps` to `npm install` or align `@nestjs` + `@nestjs/apollo` versions.
- If Postman introspection fails, ensure your server is running and CORS is enabled in `main.ts`.
