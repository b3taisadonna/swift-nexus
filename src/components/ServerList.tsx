import { useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { type TunnelConfig } from '@/lib/wireguard';
import { countryByCode, flagFromCode, isEuropean } from '@/lib/countries';
import { Search, Plus, Trash2, ShieldCheck } from 'lucide-react';

interface ServerListProps {
  tunnels: TunnelConfig[];
  activeId: string | null;
  onSelect: (id: string) => void;
  onDelete: (id: string) => void;
  onImport: () => void;
  onBack: () => void;
}

export const ServerList = ({ tunnels, activeId, onSelect, onDelete, onImport, onBack }: ServerListProps) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [countryFilter, setCountryFilter] = useState('all');

  const availableCountries = useMemo(() => {
    const codes = Array.from(new Set(tunnels.map((tunnel) => tunnel.country).filter(Boolean)));
    return codes
      .map((code) => countryByCode(code))
      .filter((country): country is NonNullable<typeof country> => country !== null)
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [tunnels]);

  const europeanCount = tunnels.filter((tunnel) => isEuropean(tunnel.country)).length;

  const filteredTunnels = tunnels.filter((tunnel) => {
    const matchesCountry =
      countryFilter === 'all'
        ? true
        : countryFilter === 'europe'
          ? isEuropean(tunnel.country)
          : tunnel.country === countryFilter;
    const term = searchTerm.toLowerCase();
    const matchesTerm =
      tunnel.name.toLowerCase().includes(term) ||
      tunnel.endpoint.toLowerCase().includes(term) ||
      (countryByCode(tunnel.country)?.name.toLowerCase().includes(term) ?? false);
    return matchesCountry && matchesTerm;
  });

  return (
    <div className="space-y-4 animate-slide-up">
      <div className="flex items-center gap-2 mb-4">
        <Button variant="ghost" onClick={onBack} className="p-2">
          ←
        </Button>
        <h2 className="text-xl font-semibold">WireGuard configs</h2>
      </div>

      {tunnels.length > 0 && (
        <div className="space-y-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Search configs..."
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
              className="pl-10"
            />
          </div>

          <div className="space-y-2">
            <Select value={countryFilter} onValueChange={setCountryFilter}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="max-h-72">
                <SelectItem value="all">🌐 All countries ({tunnels.length})</SelectItem>
                {europeanCount > 0 && <SelectItem value="europe">🇪🇺 Europe ({europeanCount})</SelectItem>}
                {availableCountries.map((country) => (
                  <SelectItem key={country.code} value={country.code}>
                    {country.flag} {country.name} (
                    {tunnels.filter((tunnel) => tunnel.country === country.code).length})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
      )}

      <div className="space-y-2 max-h-96 overflow-y-auto">
        {filteredTunnels.map((tunnel) => {
          const country = countryByCode(tunnel.country);
          return (
            <Card
              key={tunnel.id}
              className={`p-4 cursor-pointer transition-all duration-200 hover:bg-muted/50 ${
                activeId === tunnel.id ? 'ring-2 ring-primary' : ''
              }`}
              onClick={() => onSelect(tunnel.id)}
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <span className="text-2xl flex-shrink-0">{country?.flag ?? flagFromCode(tunnel.country)}</span>
                  <div className="min-w-0">
                    <div className="font-medium truncate">{country?.name ?? tunnel.name}</div>
                    <div className="text-sm text-muted-foreground truncate">
                      {country ? tunnel.name : tunnel.endpoint || 'Endpoint missing'}
                    </div>
                    {country && (
                      <div className="text-xs text-muted-foreground truncate">{tunnel.endpoint || 'Endpoint missing'}</div>
                    )}
                  </div>
                  {activeId === tunnel.id && (
                    <div className="flex items-center gap-1 bg-primary/10 text-primary px-2 py-1 rounded-full text-xs flex-shrink-0">
                      <ShieldCheck className="w-3 h-3" />
                      Active
                    </div>
                  )}
                </div>
                <Button
                  variant="ghost"
                  className="p-2 flex-shrink-0"
                  onClick={(event) => {
                    event.stopPropagation();
                    onDelete(tunnel.id);
                  }}
                  aria-label={`Delete ${tunnel.name}`}
                >
                  <Trash2 className="w-4 h-4 text-muted-foreground" />
                </Button>
              </div>
            </Card>
          );
        })}

        {tunnels.length === 0 && (
          <Card className="p-4 text-sm text-muted-foreground space-y-2">
            <div className="font-medium text-foreground">No config yet</div>
            <div>
              Add a WireGuard config from your VPN provider or your own server. Paste the text of the `.conf` file.
            </div>
          </Card>
        )}

        {tunnels.length > 0 && filteredTunnels.length === 0 && (
          <Card className="p-4 text-sm text-muted-foreground">No config matches this filter.</Card>
        )}
      </div>

      <Button className="w-full flex items-center gap-2" onClick={onImport}>
        <Plus className="w-4 h-4" />
        Add WireGuard config
      </Button>
    </div>
  );
};
