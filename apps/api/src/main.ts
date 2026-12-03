import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';

/** Accounts + cloud save API. Env: DATABASE_URL, GOOGLE_CLIENT_IDS, JWT_SECRET, PORT, CORS_ORIGINS. */
async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule);
  const extra = (process.env.CORS_ORIGINS ?? '').split(',').map((s) => s.trim()).filter(Boolean);
  // the Android app (Capacitor) runs on https://localhost; the web build on its own host (CORS_ORIGINS)
  app.enableCors({ origin: ['https://localhost', 'http://localhost', 'capacitor://localhost', 'http://localhost:5173', ...extra] });
  await app.listen(Number(process.env.PORT ?? 3000));
}

void bootstrap();
