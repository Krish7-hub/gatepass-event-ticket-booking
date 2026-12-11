import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { createApp } from './app';
import { config } from './config';
import { openDatabase } from './db';

/** Adds an admin, a demo user and sample events. Safe to run repeatedly. */
mkdirSync(dirname(config.dbFile), { recursive: true });
const { auth, events } = createApp({
  db: openDatabase(config.dbFile),
  jwtSecret: config.jwtSecret,
  adminSeed: { name: config.adminName, email: config.adminEmail, password: config.adminPassword },
});

try {
  auth.register({ name: 'Demo User', email: 'demo@example.com', password: 'Demo@1234' });
} catch {
  /* demo user already exists */
}
const inDays = (d: number, hour: number) => {
  const t = new Date();
  t.setUTCDate(t.getUTCDate() + d);
  t.setUTCHours(hour, 30, 0, 0);
  return t.toISOString();
};

const samples = [
  { code: 'CON-ARIJIT', name: 'Arijit Singh Live', venue: 'Jawaharlal Nehru Stadium, Delhi', category: 'concert', dateTime: inDays(12, 13), price: 2499, seatsAvailable: 240 },
  { code: 'CON-PRAT', name: 'Prateek Kuhad: Acoustic Evenings', venue: 'Phoenix Marketcity Arena, Mumbai', category: 'concert', dateTime: inDays(25, 14), price: 1799, seatsAvailable: 120 },
  { code: 'CNF-REACT', name: 'React India Summit', venue: 'Taj Convention Centre, Goa', category: 'conference', dateTime: inDays(40, 4), price: 3999, seatsAvailable: 300 },
  { code: 'CNF-AI', name: 'Build with AI Day', venue: 'IISc Auditorium, Bengaluru', category: 'conference', dateTime: inDays(18, 4), price: 999, seatsAvailable: 80 },
  { code: 'SPT-IPL', name: 'Eliminator: Chennai vs Mumbai', venue: 'M. A. Chidambaram Stadium, Chennai', category: 'sports', dateTime: inDays(9, 14), price: 1500, seatsAvailable: 5 },
  { code: 'SPT-ISL', name: 'ISL Derby: Kolkata Clash', venue: 'Salt Lake Stadium, Kolkata', category: 'sports', dateTime: inDays(33, 13), price: 600, seatsAvailable: 500 },
  { code: 'THR-HAM', name: 'Hamlet (Hindi adaptation)', venue: 'Prithvi Theatre, Mumbai', category: 'theatre', dateTime: inDays(6, 14), price: 700, seatsAvailable: 60 },
  { code: 'THR-MUGH', name: 'Mughal-e-Azam: The Musical', venue: 'NCPA Jamshed Bhabha Theatre, Mumbai', category: 'theatre', dateTime: inDays(50, 14), price: 2200, seatsAvailable: 150 },
];

let added = 0;
for (const s of samples) {
  try {
    events.create(s);
    added++;
  } catch {
    /* already seeded */
  }
}
console.log(`Seed complete: ${added} new events. Admin: ${config.adminEmail} / ${config.adminPassword}`);
