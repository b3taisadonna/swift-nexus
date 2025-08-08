import { Button } from '@/components/ui/button';
import { VPNStatus } from '@/hooks/useVPN';
import { Shield, ShieldCheck, Loader2 } from 'lucide-react';

interface VPNConnectButtonProps {
  status: VPNStatus;
  onToggle: () => void;
}

export const VPNConnectButton = ({ status, onToggle }: VPNConnectButtonProps) => {
  const getButtonContent = () => {
    switch (status) {
      case 'connected':
        return (
          <>
            <ShieldCheck className="w-12 h-12 text-white" />
            <span className="text-white font-semibold mt-2">Connected</span>
          </>
        );
      case 'connecting':
        return (
          <>
            <Loader2 className="w-12 h-12 text-white animate-spin" />
            <span className="text-white font-semibold mt-2">Connecting</span>
          </>
        );
      default:
        return (
          <>
            <Shield className="w-12 h-12 text-white" />
            <span className="text-white font-semibold mt-2">Connect</span>
          </>
        );
    }
  };

  const getButtonClasses = () => {
    const baseClasses = "vpn-connect-button flex flex-col items-center justify-center gap-2 border-0 hover:scale-105 active:scale-95 transition-all duration-300";
    
    switch (status) {
      case 'connected':
        return `${baseClasses} connected`;
      case 'connecting':
        return `${baseClasses} connecting`;
      default:
        return baseClasses;
    }
  };

  return (
    <Button
      className={getButtonClasses()}
      onClick={onToggle}
      disabled={status === 'connecting'}
    >
      {getButtonContent()}
    </Button>
  );
};