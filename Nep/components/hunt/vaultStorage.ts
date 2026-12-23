import AsyncStorage from '@react-native-async-storage/async-storage';

import type { Unlocked } from '~/types/gems';

const VAULT_KEY = 'nep.vault.gems.v1';
const ownedKey = (account: string) => `nep.owned.gems.v1.${account}`;

export interface SavedGemEntry extends Unlocked {
  savedAt: string;
}

export async function readSavedGems(): Promise<SavedGemEntry[]> {
  const raw = await AsyncStorage.getItem(VAULT_KEY).catch(() => null);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export async function saveGemToVault(gem: Unlocked): Promise<SavedGemEntry[]> {
  const current = await readSavedGems();
  const filtered = current.filter((item) => item.id !== gem.id);
  const next: SavedGemEntry[] = [{ ...gem, savedAt: new Date().toISOString() }, ...filtered];
  await AsyncStorage.setItem(VAULT_KEY, JSON.stringify(next));
  return next;
}

export async function removeGemFromVault(id: string): Promise<SavedGemEntry[]> {
  const current = await readSavedGems();
  const next = current.filter((item) => item.id !== id);
  await AsyncStorage.setItem(VAULT_KEY, JSON.stringify(next));
  return next;
}

// Serialize cleanup and saves so a stale read cannot overwrite a newly created Gem.
let pendingOwned: Promise<unknown> = Promise.resolve();

function updateOwnedGems(account: string, gem?: Unlocked) {
  const result = pendingOwned.then(() => syncOwnedGems(account, gem));
  pendingOwned = result.catch(() => undefined);
  return result;
}

async function syncOwnedGems(account: string, gem?: Unlocked): Promise<Unlocked[]> {
  const key = ownedKey(account);
  const raw = await AsyncStorage.getItem(key);
  const parsed = raw ? JSON.parse(raw) : [];
  if (!Array.isArray(parsed)) return [];
  const now = Date.now();
  const live = parsed.filter(
    (item) => typeof item?.expires_at === 'string' && Date.parse(item.expires_at) > now
  );
  if (gem) {
    const next = [gem, ...live.filter((item) => item.id !== gem.id)];
    await AsyncStorage.setItem(key, JSON.stringify(next));
  } else if (live.length !== parsed.length) {
    const cleanup = live.length
      ? AsyncStorage.setItem(key, JSON.stringify(live))
      : AsyncStorage.removeItem(key);
    await cleanup.catch(() => undefined);
  }
  return live;
}

export function readOwnedGems(account: string): Promise<Unlocked[]> {
  return updateOwnedGems(account).catch(() => []);
}

export async function saveOwnedGem(account: string, gem: Unlocked): Promise<void> {
  await updateOwnedGems(account, gem);
}
