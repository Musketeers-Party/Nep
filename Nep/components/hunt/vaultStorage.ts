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

export async function readOwnedGems(account: string): Promise<Unlocked[]> {
  const raw = await AsyncStorage.getItem(ownedKey(account)).catch(() => null);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const now = Date.now();
    return parsed.filter(
      (item) => typeof item?.expires_at === 'string' && Date.parse(item.expires_at) > now
    );
  } catch {
    return [];
  }
}

export async function saveOwnedGem(account: string, gem: Unlocked): Promise<void> {
  const current = await readOwnedGems(account);
  const next = [gem, ...current.filter((item) => item.id !== gem.id)];
  await AsyncStorage.setItem(ownedKey(account), JSON.stringify(next));
}
