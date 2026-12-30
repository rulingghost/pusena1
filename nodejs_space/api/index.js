const express = require('express');
const { join } = require('path');
const { NestFactory } = require('@nestjs/core');
const { ValidationPipe } = require('@nestjs/common');
const { ExpressAdapter } = require('@nestjs/platform-express');
const { AppModule } = require('../dist/app.module');
const { hydrateSecretsFromSupabase } = require('../dist/secrets/hydrate-secrets');

const server = express();
let initPromise = null;
let isReady = false;

async function ensureApp() {
  if (!initPromise) {
    initPromise = (async () => {
      await hydrateSecretsFromSupabase();
      const app = await NestFactory.create(AppModule, new ExpressAdapter(server), {
        logger: ['error', 'warn', 'log'],
      });

      app.useStaticAssets(join(process.cwd(), 'public'));
      app.use(express.json({ limit: '12mb' }));
      app.use(express.urlencoded({ extended: true, limit: '12mb' }));

      const corsOrigins = process.env.CORS_ORIGINS;
      app.enableCors({
        origin: corsOrigins ? corsOrigins.split(',').map((o) => o.trim()) : true,
        credentials: !!corsOrigins,
      });

      app.useGlobalPipes(
        new ValidationPipe({
          whitelist: true,
          transform: true,
          forbidNonWhitelisted: true,
        }),
      );

      await app.init();
      isReady = true;
    })().catch((err) => {
      initPromise = null;
      isReady = false;
      throw err;
    });
  }
  await initPromise;
}

module.exports = async function handler(req, res) {
  if (req.url === '/health' || req.url === '/api/health') {
    if (!process.env.DATABASE_URL) {
      res.statusCode = 200;
      res.setHeader('Content-Type', 'application/json');
      res.end(
        JSON.stringify({
          status: 'waiting_for_database',
          time: new Date().toISOString(),
        }),
      );
      return;
    }
    if (!isReady) {
      ensureApp().catch(() => {});
    }
    res.statusCode = 200;
    res.setHeader('Content-Type', 'application/json');
    res.end(
      JSON.stringify({
        status: 'ok',
        warming: !isReady,
        time: new Date().toISOString(),
      }),
    );
    return;
  }
  await ensureApp();
  return server(req, res);
};
