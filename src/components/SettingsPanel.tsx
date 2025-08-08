import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { VPNState } from '@/hooks/useVPN';
import { Shield, Wifi, Zap } from 'lucide-react';

interface SettingsPanelProps {
  settings: VPNState;
  onUpdateSettings: (settings: Partial<VPNState>) => void;
  onBack: () => void;
}

export const SettingsPanel = ({ settings, onUpdateSettings, onBack }: SettingsPanelProps) => {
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
                <div className="text-sm text-muted-foreground">
                  Automatically connect on unsecured networks
                </div>
              </div>
            </div>
            <Switch
              checked={settings.isAutoConnect}
              onCheckedChange={(checked) => onUpdateSettings({ isAutoConnect: checked })}
            />
          </div>

          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Shield className="w-5 h-5 text-primary" />
              <div>
                <div className="font-medium">Kill Switch</div>
                <div className="text-sm text-muted-foreground">
                  Block internet if VPN disconnects
                </div>
              </div>
            </div>
            <Switch
              checked={settings.killSwitch}
              onCheckedChange={(checked) => onUpdateSettings({ killSwitch: checked })}
            />
          </div>

          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <Zap className="w-5 h-5 text-primary" />
              <div>
                <div className="font-medium">VPN Protocol</div>
                <div className="text-sm text-muted-foreground">
                  Choose your preferred protocol
                </div>
              </div>
            </div>
            <Select
              value={settings.protocol}
              onValueChange={(value: 'wireguard' | 'openvpn') => 
                onUpdateSettings({ protocol: value })
              }
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="wireguard">WireGuard (Recommended)</SelectItem>
                <SelectItem value="openvpn">OpenVPN</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </Card>

      <Card className="vpn-card">
        <div className="space-y-4">
          <h3 className="font-semibold">Privacy & Security</h3>
          <div className="space-y-3 text-sm text-muted-foreground">
            <div className="flex items-start gap-2">
              <div className="w-2 h-2 bg-primary rounded-full mt-1.5 flex-shrink-0" />
              <div>No-logs policy - We don't track, collect, or share your data</div>
            </div>
            <div className="flex items-start gap-2">
              <div className="w-2 h-2 bg-primary rounded-full mt-1.5 flex-shrink-0" />
              <div>AES-256 encryption protects your connection</div>
            </div>
            <div className="flex items-start gap-2">
              <div className="w-2 h-2 bg-primary rounded-full mt-1.5 flex-shrink-0" />
              <div>DNS leak protection keeps your browsing private</div>
            </div>
          </div>
        </div>
      </Card>
    </div>
  );
};