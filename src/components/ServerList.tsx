import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { ServerLocation } from '@/hooks/useVPN';
import { Search, Zap } from 'lucide-react';

interface ServerListProps {
  servers: ServerLocation[];
  currentLocation: ServerLocation | null;
  onSelectServer: (serverId: string) => void;
  onBack: () => void;
}

export const ServerList = ({ servers, currentLocation, onSelectServer, onBack }: ServerListProps) => {
  const [searchTerm, setSearchTerm] = useState('');

  const filteredServers = servers.filter(server =>
    server.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    server.country.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const sortedServers = [...filteredServers].sort((a, b) => a.ping - b.ping);

  return (
    <div className="space-y-4 animate-slide-up">
      <div className="flex items-center gap-2 mb-4">
        <Button variant="ghost" onClick={onBack} className="p-2">
          ←
        </Button>
        <h2 className="text-xl font-semibold">Select Server</h2>
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <Input
          placeholder="Search countries..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="pl-10"
        />
      </div>

      <div className="space-y-2 max-h-96 overflow-y-auto">
        {sortedServers.map((server, index) => (
          <Card
            key={server.id}
            className={`p-4 cursor-pointer transition-all duration-200 hover:bg-muted/50 ${
              currentLocation?.id === server.id ? 'ring-2 ring-primary' : ''
            }`}
            onClick={() => onSelectServer(server.id)}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <span className="text-2xl">{server.flag}</span>
                <div>
                  <div className="font-medium">{server.name}</div>
                  <div className="text-sm text-muted-foreground">{server.country}</div>
                </div>
                {index === 0 && (
                  <div className="flex items-center gap-1 bg-primary/10 text-primary px-2 py-1 rounded-full text-xs">
                    <Zap className="w-3 h-3" />
                    Fastest
                  </div>
                )}
              </div>
              <div className="text-right">
                <div className="text-sm font-medium">{server.ping}ms</div>
                <div className="text-xs text-muted-foreground">ping</div>
              </div>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
};