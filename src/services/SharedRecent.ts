// Recientes compartidos del ecosistema (mismo contrato que Atelier): localStorage + ecosystem_state.
import { arenaCloudSync } from './CloudSync';

export interface SharedRecentEntry {
  app: 'atelier' | 'unumbral' | 'arena' | 'directorio';
  id: string;
  title: string;
  subtitle: string;
  href: string;
  updatedAt: number;
}

export const SHARED_RECENT_KEY = 'omni_shared_recent_v1';
const MAX_ENTRIES = 12;
const APPS = new Set(['atelier', 'unumbral', 'arena', 'directorio']);
let pushTimer: ReturnType<typeof setTimeout> | undefined;

/** Los datos vienen de otra app o de la nube: se validan y se descarta cualquier href que no sea web. */
export function mergeRecents(...lists: unknown[]): SharedRecentEntry[] {
  const byKey = new Map<string, SharedRecentEntry>();
  for (const list of lists) {
    if (!Array.isArray(list)) continue;
    for (const raw of list as Partial<SharedRecentEntry>[]) {
      if (!raw || !APPS.has(raw.app ?? '') || !raw.id || !raw.title || typeof raw.href !== 'string') continue;
      if (!/^(https?:\/\/|\/|\.{1,2}\/|#)/i.test(raw.href)) continue;
      const entry: SharedRecentEntry = {
        app: raw.app!,
        id: String(raw.id),
        title: String(raw.title),
        subtitle: String(raw.subtitle ?? ''),
        href: raw.href,
        updatedAt: Number(raw.updatedAt) || 0,
      };
      const key = `${entry.app}:${entry.id}`;
      if (!byKey.has(key) || byKey.get(key)!.updatedAt < entry.updatedAt) byKey.set(key, entry);
    }
  }
  return [...byKey.values()].sort((a, b) => b.updatedAt - a.updatedAt).slice(0, MAX_ENTRIES);
}

export function loadSharedRecents(): SharedRecentEntry[] {
  try {
    return mergeRecents(JSON.parse(localStorage.getItem(SHARED_RECENT_KEY) ?? '[]'));
  } catch {
    return [];
  }
}

function store(list: SharedRecentEntry[]): void {
  try {
    localStorage.setItem(SHARED_RECENT_KEY, JSON.stringify(list));
  } catch {
    // Sin espacio o modo privado: los recientes son prescindibles.
  }
}

export async function syncSharedRecents(): Promise<SharedRecentEntry[]> {
  if (!arenaCloudSync.isConfigured()) return loadSharedRecents();
  const remote = await arenaCloudSync.pullScope<unknown>('shared_recent');
  const merged = mergeRecents(loadSharedRecents(), remote.payload);
  store(merged);
  if (remote.ok && JSON.stringify(merged) !== JSON.stringify(remote.payload)) {
    await arenaCloudSync.pushScope('shared_recent', merged);
  }
  return merged;
}

export function recordSharedRecent(entry: Omit<SharedRecentEntry, 'updatedAt'>, now = Date.now()): void {
  store(mergeRecents(loadSharedRecents(), [{ ...entry, updatedAt: now }]));
  if (!arenaCloudSync.isConfigured()) return;
  clearTimeout(pushTimer);
  // Trae antes de subir para no pisar lo que escribieron las otras apps.
  pushTimer = setTimeout(() => void syncSharedRecents(), 800);
}
