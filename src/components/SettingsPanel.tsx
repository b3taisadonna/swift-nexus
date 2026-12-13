import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import { type TunnelConfig } from '@/lib/wireguard';
import { Shield, Wifi, Zap } from 'lucide-react';

interface SettingsPanelProps {
  isAutoConnect: boolean;
  tunnel: TunnelConfig | null;
  vpnVersion: string;
  onToggleAutoConnect: (value: boolean) => void;
  onBack: () => void;
}

export const SettingsPanel = ({
  isAutoConnect,
  tunnel,
  vpnVersion,
  onToggleAutoConnect,
  onBack,
}: SettingsPanelProps) => {
  return (
    <div className="space-y-6 animate-slide-up">
      <div className="flex items-center gap-2 mb-4">
        <Button variant="ghost" onClick={onBack} className="p-2">
          ←
        </Button>
        <h2 className="text-xl font-semibold">Settings</h2>
      </div>

      <Card className="vpn-card">
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Wifi className="w-5 h-5 text-primary" />
              <div>
                <div className="font-medium">Auto-Connect</div>
                <div className="text-sm text-muted-foreground">Connect on app start with the active config</div>
              </div>
            </div>
            <Switch checked={isAutoConnect} onCheckedChange={onToggleAutoConnect} />
          </div>

          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Zap className="w-5 h-5 text-primary" />
              <div>
                <div className="font-medium">Protocol</div>
                <div className="text-sm text-muted-foreground">WireGuard (kernel or userspace)</div>
              </div>
            </div>
            <div className="text-sm text-muted-foreground">{vpnVersion || 'included'}</div>
          </div>

          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Shield className="w-5 h-5 text-primary" />
              <div>
                <div className="font-medium">Active config</div>
                <div className="text-sm text-muted-foreground truncate">{tunnel?.name ?? 'none'}</div>
              </div>
            </div>
            <div className="text-sm text-muted-foreground truncate max-w-36">{tunnel?.endpoint ?? '—'}</div>
          </div>
        </div>
      </Card>

      <Card className="vpn-card">
        <div className="space-y-4">
          <h3 className="font-semibold">Privacy & Security</h3>
          <div className="space-y-3 text-sm text-muted-foreground">
            <div className="flex items-start gap-2">
              <div className="w-2 h-2 bg-primary rounded-full mt-1.5 flex-shrink-0" />
              <div>The app sends your traffic only to the server in your own config</div>
            </div>
            <div className="flex items-start gap-2">
              <div className="w-2 h-2 bg-primary rounded-full mt-1.5 flex-shrink-0" />
              <div>WireGuard encrypts the tunnel with ChaCha20-Poly1305</div>
            </div>
            <div className="flex items-start gap-2">
              <div className="w-2 h-2 bg-primary rounded-full mt-1.5 flex-shrink-0" />
              <div>Your private key stays in this app and never leaves the device</div>
            </div>
            <div className="flex items-start gap-2">
              <div className="w-2 h-2 bg-primary rounded-full mt-1.5 flex-shrink-0" />
              <div>Android always-on VPN: turn it on in the Android settings for this app</div>
            </div>
          </div>
        </div>
      </Card>
    </div>
  );
};
