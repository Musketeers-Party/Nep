// Run with Node 24: node --test tests/gemStorage.test.cjs
const assert = require('node:assert/strict');
const { registerHooks } = require('node:module');
const test = require('node:test');

const data = new Map();
const storage = {
  getItem: async (key) => data.get(key) ?? null,
  setItem: async (key, value) => data.set(key, value),
  removeItem: async (key) => data.delete(key),
};
require.cache[require.resolve('@react-native-async-storage/async-storage')] = {
  loaded: true,
  exports: storage,
};
const hooks = registerHooks({
  resolve(id, context, next) {
    return next(id.startsWith('../types/') ? `${id}.ts` : id, context);
  },
});
const { saveNearby, readNearby } = require('../services/gemCache.ts');
const {
  readOwnedGems,
  saveOwnedGem,
  readSavedGems,
} = require('../components/hunt/vaultStorage.ts');
hooks.deregister();

const center = { latitude: 10.7769, longitude: 106.7009 };
const pin = {
  ...center,
  id: '01234567-89ab-cdef-abcd-123456789abc',
  category: 'story',
  hint: 'Hồ Gươm 🗺️',
  distance_m: 5000,
  expires_at: new Date(Date.now() + 86400000).toISOString(),
  seeded: false,
};
const expired = { ...pin, expires_at: new Date(0).toISOString() };

test('legacy and compact snapshots restore the same valid map fields', async () => {
  const key = 'nep.nearby.v1.user';
  const snapshot = { center, pins: [pin], savedAt: Date.now() };
  const pins = [pin, expired, null, { ...pin, distance_m: 5001 }];
  data.set(key, JSON.stringify({ ...snapshot, pins }));
  assert.deepEqual(await readNearby('user'), snapshot);
  await saveNearby('user', { ...snapshot, pins: [{ ...pin, message: 'private' }] });
  assert.ok(Buffer.byteLength(data.get(key)) < Buffer.byteLength(JSON.stringify(snapshot)));
  assert.ok(!data.get(key).includes('private'));
  assert.deepEqual(await readNearby('user'), snapshot);
  const stored = JSON.parse(data.get(key));
  assert.deepEqual(stored.pins[0], [
    pin.id,
    pin.latitude,
    pin.longitude,
    pin.category,
    pin.hint,
    pin.distance_m,
    pin.expires_at,
    false,
  ]);
  stored.pins.push(null, [1, 2]);
  data.set(key, JSON.stringify(stored));
  assert.deepEqual(await readNearby('user'), snapshot);
  assert.equal(await readNearby('other'), null);
});

test('expiry cleanup preserves saved Gems and concurrent writes', async () => {
  const key = 'nep.owned.gems.v1.user';
  data.set(key, JSON.stringify([expired]));
  data.set('nep.vault.gems.v1', JSON.stringify([expired]));
  assert.deepEqual(await readOwnedGems('user'), []);
  assert.ok(!data.has(key));
  const gem = { ...pin, message: 'private', has_image: false };
  data.set(key, JSON.stringify([expired]));
  const second = { ...gem, id: '01234567-89ab-cdef-abcd-123456789abd' };
  await Promise.all([
    saveOwnedGem('user', gem),
    readOwnedGems('user'),
    saveOwnedGem('user', second),
  ]);
  assert.deepEqual(JSON.parse(data.get(key)), [second, gem]);
  assert.deepEqual(await readSavedGems(), [expired]);
});

test('a failed cleanup still returns live Gems and allows later saves', async (t) => {
  const key = 'nep.owned.gems.v1.user';
  const gem = { ...pin, message: 'private', has_image: false };
  data.set(key, JSON.stringify([expired, gem]));
  t.mock.method(
    storage,
    'setItem',
    async () => {
      throw new Error('full');
    },
    { times: 1 }
  );
  assert.deepEqual(await readOwnedGems('user'), [gem]);
  await saveOwnedGem('user', gem);
  assert.deepEqual(JSON.parse(data.get(key)), [gem]);
});
