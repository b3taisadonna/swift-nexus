import { useState, useCallback } from 'react';

export type VPNStatus = 'disconnected' | 'connecting' | 'connected';

export interface ServerLocation {
  id: string;
  name: string;
  country: string;
  countryCode: string;
  city: string;
  ping: number;
  flag: string;
}

export interface VPNState {
  status: VPNStatus;
  currentLocation: ServerLocation | null;
  ipAddress: string;
  connectionSpeed: number;
  isAutoConnect: boolean;
  protocol: 'wireguard' | 'openvpn';
  killSwitch: boolean;
}

const mockServers: ServerLocation[] = [
  { id: '1', name: 'Germany - Frankfurt', country: 'Germany', countryCode: 'DE', city: 'Frankfurt', ping: 12, flag: '🇩🇪' },
  { id: '2', name: 'USA - New York', country: 'United States', countryCode: 'US', city: 'New York', ping: 45, flag: '🇺🇸' },
  { id: '3', name: 'UK - London', country: 'United Kingdom', countryCode: 'GB', city: 'London', ping: 28, flag: '🇬🇧' },
  { id: '4', name: 'Japan - Tokyo', country: 'Japan', countryCode: 'JP', city: 'Tokyo', ping: 89, flag: '🇯🇵' },
  { id: '5', name: 'Australia - Sydney', country: 'Australia', countryCode: 'AU', city: 'Sydney', ping: 156, flag: '🇦🇺' },
  { id: '6', name: 'Canada - Toronto', country: 'Canada', countryCode: 'CA', city: 'Toronto', ping: 52, flag: '🇨🇦' },
];

export const useVPN = () => {
  const [vpnState, setVPNState] = useState<VPNState>({
    status: 'disconnected',
    currentLocation: null,
    ipAddress: '192.168.1.1',
    connectionSpeed: 0,
    isAutoConnect: true,
    protocol: 'wireguard',
    killSwitch: true,
  });

  const connect = useCallback(async (serverId?: string) => {
    setVPNState(prev => ({ ...prev, status: 'connecting' }));
    
    // Simulate connection delay
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    const server = serverId 
      ? mockServers.find(s => s.id === serverId) 
      : mockServers[0]; // Fastest server
    
    setVPNState(prev => ({
      ...prev,
      status: 'connected',
      currentLocation: server || mockServers[0],
      ipAddress: `10.${Math.floor(Math.random() * 255)}.${Math.floor(Math.random() * 255)}.${Math.floor(Math.random() * 255)}`,
      connectionSpeed: Math.floor(Math.random() * 100) + 50,
    }));
  }, []);

  const disconnect = useCallback(async () => {
    setVPNState(prev => ({ ...prev, status: 'connecting' }));
    
    // Simulate disconnection delay
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    setVPNState(prev => ({
      ...prev,
      status: 'disconnected',
      currentLocation: null,
      ipAddress: '192.168.1.1',
      connectionSpeed: 0,
    }));
  }, []);

  const toggle = useCallback(async () => {
    if (vpnState.status === 'connected') {
      await disconnect();
    } else if (vpnState.status === 'disconnected') {
      await connect();
    }
  }, [vpnState.status, connect, disconnect]);

  const updateSettings = useCallback((settings: Partial<VPNState>) => {
    setVPNState(prev => ({ ...prev, ...settings }));
  }, []);

  return {
    ...vpnState,
    servers: mockServers,
    connect,
    disconnect,
    toggle,
    updateSettings,
  };
};