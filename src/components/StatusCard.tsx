import { Card } from '@/components/ui/card';
import { VPNStatus } from '@/hooks/useVPN';
import { type TunnelConfig } from '@/lib/wireguard';
import { countryByCode } from '@/lib/countries';
import { MapPin, Wifi, Globe, AlertTriangle, Lock } from 'lucide-react';

interface StatusCardProps {
  status: VPNStatus;
  tunnel: TunnelConfig | null;
  rx: number;
  tx: number;
  error: string | null;
}

const formatBytes = (bytes: number) => {
  if (bytes <= 0) return '0 MB';
  const megabytes = bytes / (1024 * 1024);
  if (megabytes < 1) return `${(bytes / 1024).toFixed(0)} KB`;
  if (megabytes < 1024) return `${megabytes.toFixed(1)} MB`;
  return `${(megabytes / 1024).toFixed(2)} GB`;
};

export const StatusCard = ({ status, tunnel, rx, tx, error }: StatusCardProps) => {
  const getStatusColor = () => {
    switch (status) {
      case 'connected':
        return 'status-connected';
      case 'connecting':
        return 'status-connecting';
      default:
        return 'status-disconnected';
    }
  };

  const getStatusText = () => {
    switch (status) {
      case 'connected':
        return 'Protected';
      case 'connecting':
        return 'Connecting...';
      default:
        return 'Unprotected';
    }
  };

  return (
    <Card className="vpn-card w-full max-w-md mx-auto">
      <div className="space-y-4">
        <div className="text-center">
          <div className={`text-lg font-semibold ${getStatusColor()}`}>{getStatusText()}</div>
          {status === 'disconnected' && (
            <div className="text-sm text-muted-foreground mt-1">
              {tunnel ? 'Your connection is not secure' : 'Add a config to start the VPN'}
            </div>
          )}
        </div>

        {error && (
          <div className="flex items-start gap-2 bg-destructive/10 text-destructive p-3 rounded-lg text-sm">
            <AlertTriangle className="w-4 h-4 mt-0.5 flex-shrink-0" />
            <div>{error}</div>
          </div>
        )}

        <div className="grid grid-cols-1 gap-3">
          {tunnel && (
            <div className="flex items-center gap-3">
              <MapPin className="w-5 h-5 text-primary" />
              <div className="min-w-0">
                <div className="text-sm text-muted-foreground">Server</div>
                <div className="text-sm truncate">
                  {countryByCode(tunnel.country)?.flag ?? '🌐'} {tunnel.endpoint || tunnel.name}
                </div>
              </div>
            </div>
          )}

          {tunnel?.address && (
            <div className="flex items-center gap-3">
              <Globe className="w-5 h-5 text-primary" />
              <div>
                <div className="text-sm text-muted-foreground">Tunnel IP</div>
                <div className="font-mono text-sm">{tunnel.address}</div>
              </div>
            </div>
          )}

          {status === 'connected' && (
            <div className="flex items-center gap-3">
              <Wifi className="w-5 h-5 text-primary" />
              <div>
                <div className="text-sm text-muted-foreground">Traffic</div>
                <div className="text-sm">
                  ↓ {formatBytes(rx)} · ↑ {formatBytes(tx)}
                </div>
              </div>
            </div>
          )}
        </div>

        <div
          className={`flex items-center justify-center gap-2 p-3 rounded-lg ${
            status === 'connected' ? 'bg-success/10 text-success' : 'bg-muted/50 text-muted-foreground'
          }`}
        >
          <Lock className="w-4 h-4 flex-shrink-0" />
          <div className="text-xs text-center">
            {status === 'connected'
              ? 'Encrypted with WireGuard • your private key stays on this device'
              : status === 'connecting'
                ? 'Starting the encrypted tunnel...'
                : 'WireGuard encryption • your private key stays on this device'}
          </div>
        </div>
      </div>
    </Card>
  );
};
