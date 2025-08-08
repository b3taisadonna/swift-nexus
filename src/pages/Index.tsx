import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { useVPN } from '@/hooks/useVPN';
import { VPNConnectButton } from '@/components/VPNConnectButton';
import { ConnectionLines } from '@/components/ConnectionLines';
import { StatusCard } from '@/components/StatusCard';
import { ServerList } from '@/components/ServerList';
import { SettingsPanel } from '@/components/SettingsPanel';
import { OnboardingScreen } from '@/components/OnboardingScreen';
import { Settings, Map } from 'lucide-react';
import networkBg from '@/assets/network-bg.jpg';

type View = 'main' | 'servers' | 'settings';

const Index = () => {
  const [showOnboarding, setShowOnboarding] = useState(true);
  const [currentView, setCurrentView] = useState<View>('main');
  
  const {
    status,
    currentLocation,
    ipAddress,
    connectionSpeed,
    servers,
    isAutoConnect,
    protocol,
    killSwitch,
    toggle,
    connect,
    updateSettings,
  } = useVPN();

  useEffect(() => {
    // Check if user has seen onboarding
    const hasSeenOnboarding = localStorage.getItem('hasSeenOnboarding');
    if (hasSeenOnboarding) {
      setShowOnboarding(false);
    }
  }, []);

  const handleOnboardingComplete = () => {
    localStorage.setItem('hasSeenOnboarding', 'true');
    setShowOnboarding(false);
  };

  const handleServerSelect = (serverId: string) => {
    connect(serverId);
    setCurrentView('main');
  };

  if (showOnboarding) {
    return <OnboardingScreen onComplete={handleOnboardingComplete} />;
  }

  const renderCurrentView = () => {
    switch (currentView) {
      case 'servers':
        return (
          <ServerList
            servers={servers}
            currentLocation={currentLocation}
            onSelectServer={handleServerSelect}
            onBack={() => setCurrentView('main')}
          />
        );
      case 'settings':
        return (
          <SettingsPanel
            settings={{ status, currentLocation, ipAddress, connectionSpeed, isAutoConnect, protocol, killSwitch }}
            onUpdateSettings={updateSettings}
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

            <StatusCard
              status={status}
              ipAddress={ipAddress}
              currentLocation={currentLocation}
              connectionSpeed={connectionSpeed}
            />

            <div className="flex gap-4 mt-6 justify-center">
              <Button
                variant="outline"
                onClick={() => setCurrentView('servers')}
                className="flex items-center gap-2"
              >
                <Map className="w-4 h-4" />
                Servers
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
        <div className="w-full max-w-md mx-auto space-y-6">
          {renderCurrentView()}
        </div>
      </div>
    </div>
  );
};

export default Index;
