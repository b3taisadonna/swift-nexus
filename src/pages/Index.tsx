import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { useVPN } from '@/hooks/useVPN';
import { VPNConnectButton } from '@/components/VPNConnectButton';
import { ConnectionLines } from '@/components/ConnectionLines';
import { StatusCard } from '@/components/StatusCard';
import { ServerList } from '@/components/ServerList';
import { SettingsPanel } from '@/components/SettingsPanel';
import { OnboardingScreen } from '@/components/OnboardingScreen';
import { ImportTunnelDialog } from '@/components/ImportTunnelDialog';
import { Settings, List, Plus } from 'lucide-react';
import networkBg from '@/assets/network-bg.jpg';

type View = 'main' | 'connections' | 'settings';

const Index = () => {
  const [showOnboarding, setShowOnboarding] = useState(true);
  const [currentView, setCurrentView] = useState<View>('main');
  const [importOpen, setImportOpen] = useState(false);

  const {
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
    connect,
    toggle,
    setAutoConnect,
  } = useVPN();

  useEffect(() => {
    const hasSeenOnboarding = localStorage.getItem('hasSeenOnboarding');
    if (hasSeenOnboarding) {
      setShowOnboarding(false);
    }
  }, []);

  const handleOnboardingComplete = () => {
    localStorage.setItem('hasSeenOnboarding', 'true');
    setShowOnboarding(false);
  };

  const handleConfigSelect = (tunnelId: string) => {
    void connect(tunnelId);
    setCurrentView('main');
  };

  if (showOnboarding) {
    return <OnboardingScreen onComplete={handleOnboardingComplete} />;
  }

  const renderCurrentView = () => {
    switch (currentView) {
      case 'connections':
        return (
          <ServerList
            tunnels={tunnels}
            activeId={activeId}
            onSelect={handleConfigSelect}
            onDelete={removeTunnel}
            onImport={() => setImportOpen(true)}
            onBack={() => setCurrentView('main')}
          />
        );
      case 'settings':
        return (
          <SettingsPanel
            isAutoConnect={isAutoConnect}
            tunnel={activeTunnel}
            vpnVersion={vpnVersion}
            onToggleAutoConnect={setAutoConnect}
            onBack={() => setCurrentView('main')}
          />
        );
      default:
        return (
          <>
            <div className="relative mb-8">
              <VPNConnectButton status={status} onToggle={toggle} />
              <ConnectionLines status={status} />
            </div>

            <StatusCard status={status} tunnel={activeTunnel} rx={rx} tx={tx} error={error} />

            {tunnels.length === 0 && (
              <Button className="w-full mt-6 flex items-center gap-2" onClick={() => setImportOpen(true)}>
                <Plus className="w-4 h-4" />
                Add WireGuard config
              </Button>
            )}

            <div className="flex gap-4 mt-6 justify-center">
              <Button
                variant="outline"
                onClick={() => setCurrentView('connections')}
                className="flex items-center gap-2"
              >
                <List className="w-4 h-4" />
                Configs
              </Button>
              <Button
                variant="outline"
                onClick={() => setCurrentView('settings')}
                className="flex items-center gap-2"
              >
                <Settings className="w-4 h-4" />
                Settings
              </Button>
            </div>
          </>
        );
    }
  };

  return (
    <div
      className="min-h-screen bg-background flex flex-col relative overflow-hidden"
      style={{
        backgroundImage: `linear-gradient(rgba(34, 34, 45, 0.9), rgba(34, 34, 45, 0.9)), url(${networkBg})`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        backgroundAttachment: 'fixed',
      }}
    >
      <div className="flex-1 flex flex-col items-center justify-center p-4 z-10">
        <div className="w-full max-w-md mx-auto space-y-6">{renderCurrentView()}</div>
      </div>

      <ImportTunnelDialog open={importOpen} onOpenChange={setImportOpen} onSave={addTunnel} />
    </div>
  );
};

export default Index;
