// Smoke test without a database or Google: fake Prisma + fake verifier. Run: pnpm --filter @alaa/api test
const assert = require('node:assert');
process.env.JWT_SECRET = 'x'.repeat(40);
require('reflect-metadata');
const { AuthController } = require('./dist/apps/api/src/auth.controller');
const { SaveController } = require('./dist/apps/api/src/save.controller');

const users = new Map();
const db = {
  user: {
    async upsert({ where, create, update }) {
      for (const u of users.values()) if (u.googleSub === where.googleSub) return Object.assign(u, update);
      const u = { id: 'u' + (users.size + 1), save: null, ...create };
      users.set(u.id, u);
      return u;
    },
    async findUnique({ where }) { return users.get(where.id) ?? null; },
    async update({ where, data }) { return Object.assign(users.get(where.id), data); },
  },
};
const google = { async verify(t) { if (t !== 'good') throw new Error('bad'); return { sub: 'g-1', name: 'Alaa' }; } };

(async () => {
  const auth = new AuthController(db, google);
  await assert.rejects(auth.signIn({ idToken: 'evil' }), /invalid Google token/);
  const { token, name } = await auth.signIn({ idToken: 'good' });
  assert.equal(name, 'Alaa');
  const bearer = 'Bearer ' + token;
  const saves = new SaveController(db);
  assert.equal((await saves.get(bearer)).save, null);
  await assert.rejects(saves.get('Bearer nope'));
  // phone A: level 5, 100 gold; phone B (later): level 3, 30 gold, an achievement → merged
  await saves.put({ save: { version: 2, unlockedLevel: 5, totalCoins: 100, updatedAt: 1000, bestTimes: { 1: 50 }, upgrades: { max_health: 2 } } }, bearer);
  const r = await saves.put({ save: { version: 2, unlockedLevel: 3, totalCoins: 30, updatedAt: 2000, bestTimes: { 1: 40 }, achievements: ['x'], upgrades: { max_health: 1 }, hacked: true } }, bearer);
  assert.equal(r.save.unlockedLevel, 5);
  assert.equal(r.save.totalCoins, 30);
  assert.equal(r.save.bestTimes['1'], 40);
  assert.deepEqual(r.save.achievements, ['x']);
  assert.equal(r.save.upgrades.max_health, 2);
  assert.equal(r.save.hacked, undefined);
  console.log('api smoke test: OK');
})().catch((e) => { console.error(e); process.exit(1); });
