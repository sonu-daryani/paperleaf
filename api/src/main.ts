import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import cookieParser from 'cookie-parser';
import { AppModule } from './app.module';
import { config } from './common/config';
import { AllExceptionsFilter } from './common/http-exception.filter';

export async function createApp() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, { logger: ['error', 'warn', 'log'] });
  app.use(cookieParser());
  app.setGlobalPrefix('api/v1', { exclude: ['/', 'health'] });
  app.enableCors({ origin: config.corsOrigins, credentials: true, exposedHeaders: ['*'], maxAge: 600 });
  app.useGlobalFilters(new AllExceptionsFilter());
  return app;
}

async function bootstrap() {
  const app = await createApp();
  const port = Number(process.env.PORT || 8001);
  await app.listen(port);
  console.log(`Paperleaf API on http://localhost:${port}`);
}

if (!process.env.VERCEL) bootstrap();
