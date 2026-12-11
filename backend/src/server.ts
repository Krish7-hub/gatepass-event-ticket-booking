import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { createApp } from './app';
import { config } from './config';
import { openDatabase } from './db';

mkdirSync(dirname(config.dbFile), { recursive: true });
const { app } = createApp({
  db: openDatabase(config.dbFile),
  jwtSecret: config.jwtSecret,
  adminSeed: { name: config.adminName, email: config.adminEmail, password: config.adminPassword },
});

app.listen(config.port, () => console.log(`API listening on http://localhost:${config.port}`));
