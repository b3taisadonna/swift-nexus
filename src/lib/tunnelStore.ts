import { isNativeVPN, WireGuard, type TunnelConfig } from '@/lib/wireguard';
import { guessCountryCode } from '@/lib/countries';

/** Old key with plain-text configs. Used only for the browser and for migration. */
const LEGACY_KEY = 'securevpn.tunnels';

const normalise = (value: unknown): TunnelConfig[] => {
  if (!Array.isArray(value)) return [];
  return (value as TunnelConfig[]).map((tunnel) => ({
    ...tunnel,
    country: tunnel.country || guessCountryCode(`${tunnel.endpoint ?? ''} ${tunnel.name ?? ''}`),
  }));
};

/**
 * Read the saved configs.
 * On Android the configs come from the native plugin and are encrypted with the Android Keystore.
 */
export const loadStoredTunnels = async (): Promise<TunnelConfig[]> => {
  if (isNativeVPN()) {
    try {
      const result = await WireGuard.loadTunnels();
      const stored = normalise(JSON.parse(result.data || '[]'));
      if (stored.length > 0) {
        localStorage.removeItem(LEGACY_KEY);
        return stored;
      }

      // Move old plain-text configs into the encrypted store.
      const legacy = localStorage.getItem(LEGACY_KEY);
      if (legacy) {
        const migrated = normalise(JSON.parse(legacy));
        if (migrated.length > 0) {
          await WireGuard.saveTunnels({ data: JSON.stringify(migrated) });
        }
        localStorage.removeItem(LEGACY_KEY);
        return migrated;
      }
      return [];
    } catch {
      return [];
    }
  }

  try {
    return normalise(JSON.parse(localStorage.getItem(LEGACY_KEY) || '[]'));
  } catch {
    return [];
  }
};

export const saveStoredTunnels = async (tunnels: TunnelConfig[]): Promise<void> => {
  const data = JSON.stringify(tunnels);
  if (isNativeVPN()) {
    localStorage.removeItem(LEGACY_KEY);
    await WireGuard.saveTunnels({ data });
    return;
  }
  localStorage.setItem(LEGACY_KEY, data);
};

export const clearStoredTunnels = async (): Promise<void> => {
  localStorage.removeItem(LEGACY_KEY);
  if (isNativeVPN()) {
    await WireGuard.clearTunnels();
  }
};
