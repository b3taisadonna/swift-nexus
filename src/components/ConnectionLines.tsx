import { VPNStatus } from '@/hooks/useVPN';

interface ConnectionLinesProps {
  status: VPNStatus;
}

export const ConnectionLines = ({ status }: ConnectionLinesProps) => {
  if (status !== 'connected') return null;

  return (
    <div className="connection-lines">
      {Array.from({ length: 8 }).map((_, index) => (
        <div
          key={index}
          className="connection-line"
          style={{
            left: `${Math.random() * 100}%`,
            top: `${Math.random() * 100}%`,
            animationDelay: `${Math.random() * 2}s`,
            height: `${Math.random() * 40 + 20}px`,
          }}
        />
      ))}
    </div>
  );
};