import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { ValidationPipe, VersioningType } from '@nestjs/common';
import helmet from 'helmet';
import { CharactersService } from './characters/app/characters.service';
import { JobEnum } from './characters/gql/entities/character.entity';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // Security headers
  app.use(helmet());

  // CORS + global validation
  app.enableCors({ origin: true, credentials: true });
  app.setGlobalPrefix('api');
  app.enableVersioning({ type: VersioningType.URI });
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: true,
    }),
  );

  // Optional: seed mock data into the in-memory repo
  if (process.env.MOCK === 'true') {
    const characters = app.get(CharactersService);
    const jobs = [JobEnum.Warrior, JobEnum.Thief, JobEnum.Mage];
    for (let i = 1; i <= 10; i++) {
      await characters.create({
        name: `P${i}`,
        job: jobs[i % jobs.length],
      });
    }
    console.log('Mocked 10 players at startup');
  }

  await app.listen(process.env.PORT ?? 3000);
  console.log('GraphQL ready at http://localhost:3000/graphql');
}
bootstrap();
