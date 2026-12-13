import { useCallback, useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import { createTunnel, isNativeVPN, validateConfig, WireGuard, type TunnelConfig } from '@/lib/wireguard';
import { loadStoredTunnels, saveStoredTunnels } from '@/lib/tunnelStore';

export type VPNStatus = 'disconnected' | 'connecting' | 'connected';

const ACTIVE_KEY = 'securevpn.activeTunnel';
const AUTO_CONNECT_KEY = 'securevpn.autoConnect';

const readBool = (key: string, fallback: boolean) => {
  const raw = localStorage.getItem(key);
  return raw === null ? fallback : raw === 'true';
};

export const useVPN = () => {
  const [tunnels, setTunnels] = useState<TunnelConfig[]>([]);
  const [tunnelsLoaded, setTunnelsLoaded] = useState(false);
  const [activeId, setActiveId] = useState<string | null>(() => localStorage.getItem(ACTIVE_KEY));
  const [status, setStatus] = useState<VPNStatus>('disconnected');
  const [rx, setRx] = useState(0);
  const [tx, setTx] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [isAutoConnect, setIsAutoConnect] = useState(() => readBool(AUTO_CONNECT_KEY, true));
  const [vpnVersion, setVpnVersion] = useState('');
  const autoConnectDone = useRef(false);

  const activeTunnel = tunnels.find((tunnel) => tunnel.id === activeId) ?? null;

  const persistTunnels = useCallback((next: TunnelConfig[]) => {
    setTunnels(next);
    void saveStoredTunnels(next).catch((caught) => {
      const message = caught instanceof Error ? caught.message : String(caught);
      setError(message);
      toast.error(message);
    });
  }, []);

  // The configs live in the encrypted native store, so they load asynchronously.
  useEffect(() => {
    let cancelled = false;
    loadStoredTunnels()
      .then((stored) => {
        if (cancelled) return;
        setTunnels(stored);
        setTunnelsLoaded(true);
      })
      .catch(() => {
        if (!cancelled) setTunnelsLoaded(true);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const addTunnel = useCallback(
    (text: string, name: string, country = ''): string | null => {
      const problem = validateConfig(text);
      if (problem) return problem;
      const tunnel = createTunnel(text, name, country);
      persistTunnels([...tunnels, tunnel]);
      setActiveId(tunnel.id);
      localStorage.setItem(ACTIVE_KEY, tunnel.id);
      return null;
    },
    [tunnels, persistTunnels],
  );

  const removeTunnel = useCallback(
    (id: string) => {
      persistTunnels(tunnels.filter((tunnel) => tunnel.id !== id));
      if (activeId === id) {
        setActiveId(null);
        localStorage.removeItem(ACTIVE_KEY);
      }
    },
    [tunnels, activeId, persistTunnels],
  );

  const selectTunnel = useCallback((id: string) => {
    setActiveId(id);
    localStorage.setItem(ACTIVE_KEY, id);
  }, []);

  const connect = useCallback(
    async (tunnelId?: string) => {
      if (!isNativeVPN()) {
        const message = 'The VPN runs only in the Android app.';
        setError(message);
        toast.error(message);
        return;
      }

      const tunnel = tunnels.find((item) => item.id === (tunnelId ?? activeId)) ?? tunnels[0];
      if (!tunnel) {
        // No config saved yet. Stay quiet: the config list already explains the first step.
        return;
      }

      setError(null);
      setStatus('connecting');

      try {
        const permission = await WireGuard.prepare();
        if (!permission.granted) {
          throw new Error('Android did not allow the VPN.');
        }
        const result = await WireGuard.connect({ name: 'securevpn', config: tunnel.config });
        if (result.state !== 'UP') {
          throw new Error('The tunnel did not start.');
        }
        selectTunnel(tunnel.id);
        setStatus('connected');
        toast.success(`Connected to ${tunnel.name}`);
      } catch (caught) {
        const message = caught instanceof Error ? caught.message : String(caught);
        setStatus('disconnected');
        setError(message);
        toast.error(message);
      }
    },
    [tunnels, activeId, selectTunnel],
  );

  const disconnect = useCallback(async () => {
    setStatus('connecting');
    try {
      await WireGuard.disconnect();
    } catch (caught) {
      const message = caught instanceof Error ? caught.message : String(caught);
      setError(message);
      toast.error(message);
    } finally {
      setStatus('disconnected');
      setRx(0);
      setTx(0);
    }
  }, []);

  const toggle = useCallback(async () => {
    if (status === 'connected') {
      await disconnect();
    } else if (status === 'disconnected') {
      await connect();
    }
  }, [status, connect, disconnect]);

  const setAutoConnect = useCallback((value: boolean) => {
    setIsAutoConnect(value);
    localStorage.setItem(AUTO_CONNECT_KEY, String(value));
  }, []);

  // Keep the UI in sync with the real tunnel state.
  useEffect(() => {
    if (!isNativeVPN()) return;
    let cancelled = false;

    const refresh = async () => {
      try {
        const current = await WireGuard.getStatus();
        if (cancelled) return;
        setRx(current.rx);
        setTx(current.tx);
        if (current.state === 'UP') {
          setStatus('connected');
        } else if (status !== 'connecting') {
          setStatus('disconnected');
        }
      } catch {
        // The plugin answers again once the app is ready.
      }
    };

    void refresh();
    const timer = window.setInterval(refresh, status === 'connected' ? 2000 : 6000);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [status]);

  useEffect(() => {
    if (!isNativeVPN()) return;
    WireGuard.getVersion()
      .then((result) => setVpnVersion(result.version))
      .catch(() => setVpnVersion(''));
  }, []);

  // Auto-connect once per app start when a config exists.
  useEffect(() => {
    if (autoConnectDone.current || !tunnelsLoaded) return;
    if (!isAutoConnect || tunnels.length === 0) return;
    autoConnectDone.current = true;
    void connect(activeId ?? tunnels[0].id);
  }, [isAutoConnect, tunnels, activeId, connect, tunnelsLoaded]);

  return {
    status,
    tunnels,
    activeId,
    activeTunnel,
    rx,
    tx,
    error,
    vpnVersion,
    isAutoConnect,
    addTunnel,
    removeTunnel,
    selectTunnel,
    connect,
    disconnect,
    toggle,
    setAutoConnect,
  };
};
