import { Card } from '@/components/ui/card';
import { VPNStatus, ServerLocation } from '@/hooks/useVPN';
import { MapPin, Wifi, Globe } from 'lucide-react';

interface StatusCardProps {
  status: VPNStatus;
  ipAddress: string;
  currentLocation: ServerLocation | null;
  connectionSpeed: number;
}

export const StatusCard = ({ status, ipAddress, currentLocation, connectionSpeed }: StatusCardProps) => {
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
          <div className={`text-lg font-semibold ${getStatusColor()}`}>
            {getStatusText()}
          </div>
          {status === 'disconnected' && (
            <div className="text-sm text-muted-foreground mt-1">
              Your connection is not secure
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 gap-3">
          <div className="flex items-center gap-3">
            <Globe className="w-5 h-5 text-primary" />
            <div>
              <div className="text-sm text-muted-foreground">IP Address</div>
              <div className="font-mono text-sm">{ipAddress}</div>
            </div>
          </div>

          {currentLocation && (
            <div className="flex items-center gap-3">
              <MapPin className="w-5 h-5 text-primary" />
              <div>
                <div className="text-sm text-muted-foreground">Location</div>
                <div className="text-sm">
                  {currentLocation.flag} {currentLocation.name}
                </div>
              </div>
            </div>
          )}

          {status === 'connected' && (
            <div className="flex items-center gap-3">
              <Wifi className="w-5 h-5 text-primary" />
              <div>
                <div className="text-sm text-muted-foreground">Speed</div>
                <div className="text-sm">{connectionSpeed} Mbps</div>
              </div>
            </div>
          )}
        </div>

        {status === 'disconnected' && (
          <div className="bg-muted/50 p-3 rounded-lg">
            <div className="text-xs text-muted-foreground text-center">
              🔒 No-logs policy • Your privacy is our priority
            </div>
          </div>
        )}
      </div>
    </Card>
  );
};