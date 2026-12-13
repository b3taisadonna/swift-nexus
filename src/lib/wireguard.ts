import { Capacitor, registerPlugin } from '@capacitor/core';
import { guessCountryCode } from '@/lib/countries';

export interface WireGuardNativeStatus {
  state: 'UP' | 'DOWN' | 'TOGGLE';
  rx: number;
  tx: number;
  name?: string;
}

interface WireGuardPluginApi {
  prepare(): Promise<{ granted: boolean }>;
  connect(options: { name: string; config: string }): Promise<{ state: string; name: string }>;
  disconnect(): Promise<{ state: string }>;
  getStatus(): Promise<WireGuardNativeStatus>;
  getVersion(): Promise<{ version: string }>;
  saveTunnels(options: { data: string }): Promise<{ ok: boolean }>;
  loadTunnels(): Promise<{ data: string }>;
  clearTunnels(): Promise<{ ok: boolean }>;
}

export const WireGuard = registerPlugin<WireGuardPluginApi>('WireGuard', {
  web: () => ({
    prepare: async () => ({ granted: false }),
    connect: async () => {
      throw new Error('The VPN runs only in the Android app. Start the APK on a phone or an emulator.');
    },
    disconnect: async () => ({ state: 'DOWN' }),
    getStatus: async () => ({ state: 'DOWN', rx: 0, tx: 0 }),
    getVersion: async () => ({ version: '' }),
    saveTunnels: async ({ data }) => {
      localStorage.setItem('securevpn.tunnels', data);
      return { ok: true };
    },
    loadTunnels: async () => ({ data: localStorage.getItem('securevpn.tunnels') ?? '[]' }),
    clearTunnels: async () => {
      localStorage.removeItem('securevpn.tunnels');
      return { ok: true };
    },
  }),
});

export const isNativeVPN = () => Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android';

export interface TunnelConfig {
  id: string;
  name: string;
  address: string;
  endpoint: string;
  country: string;
  config: string;
}

/** Read the display values out of a wg-quick config text. */
export const parseConfigInfo = (text: string): { address: string; endpoint: string; dns: string } => {
  const info = { address: '', endpoint: '', dns: '' };
  let section: 'interface' | 'peer' | '' = '';

  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    if (/^\[interface\]$/i.test(line)) {
      section = 'interface';
      continue;
    }
    if (/^\[peer\]$/i.test(line)) {
      section = 'peer';
      continue;
    }
    const separator = line.indexOf('=');
    if (separator < 0) continue;
    const key = line.slice(0, separator).trim().toLowerCase();
    const value = line.slice(separator + 1).trim();
    if (section === 'interface' && key === 'address') info.address = value;
    if (section === 'interface' && key === 'dns') info.dns = value;
    if (section === 'peer' && key === 'endpoint' && !info.endpoint) info.endpoint = value;
  }

  return info;
};

/** Returns an error message, or null when the config looks usable. */
export const validateConfig = (text: string): string | null => {
  if (!/\[interface\]/i.test(text) || !/^\s*privatekey\s*=\s*\S+/im.test(text)) {
    return 'The config needs an [Interface] section with a PrivateKey.';
  }
  if (!/\[peer\]/i.test(text) || !/^\s*publickey\s*=\s*\S+/im.test(text)) {
    return 'The config needs a [Peer] section with a PublicKey.';
  }
  if (!/^\s*endpoint\s*=\s*\S+/im.test(text)) {
    return 'The config needs an Endpoint in the [Peer] section.';
  }
  return null;
};

export const createTunnel = (text: string, name: string, country = ''): TunnelConfig => {
  const info = parseConfigInfo(text);
  const fallbackName = info.endpoint ? info.endpoint.split(':')[0] : 'WireGuard';
  return {
    id: `tunnel-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    name: name.trim() || fallbackName,
    address: info.address,
    endpoint: info.endpoint,
    country: country || guessCountryCode(`${info.endpoint} ${name}`),
    config: text.trim(),
  };
};
