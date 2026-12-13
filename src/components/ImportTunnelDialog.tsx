import { useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { countryByCode, getEuropeCountries, getOtherCountries, guessCountryCode } from '@/lib/countries';

interface ImportTunnelDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSave: (configText: string, name: string, country: string) => string | null;
}

export const ImportTunnelDialog = ({ open, onOpenChange, onSave }: ImportTunnelDialogProps) => {
  const [name, setName] = useState('');
  const [text, setText] = useState('');
  const [country, setCountry] = useState('');
  const [error, setError] = useState<string | null>(null);

  const europeCountries = useMemo(() => getEuropeCountries(), []);
  const otherCountries = useMemo(() => getOtherCountries(), []);
  const guessedCode = useMemo(() => guessCountryCode(text), [text]);
  const selectedCode = country || guessedCode;
  const selectedCountry = countryByCode(selectedCode);

  const reset = () => {
    setName('');
    setText('');
    setCountry('');
    setError(null);
  };

  const handleSave = () => {
    const problem = onSave(text, name, selectedCode);
    if (problem) {
      setError(problem);
      return;
    }
    reset();
    onOpenChange(false);
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) reset();
        onOpenChange(next);
      }}
    >
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Add WireGuard config</DialogTitle>
          <DialogDescription>
            Paste the content of your `.conf` file. You get this file from your VPN provider or from your own
            WireGuard server.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="tunnel-name">Name (optional)</Label>
            <Input
              id="tunnel-name"
              placeholder="My server"
              value={name}
              onChange={(event) => setName(event.target.value)}
            />
          </div>

          <div className="space-y-2">
            <Label>Country</Label>
            <Select value={selectedCode} onValueChange={setCountry}>
              <SelectTrigger>
                <SelectValue placeholder="Select a country" />
              </SelectTrigger>
              <SelectContent className="max-h-72">
                <SelectGroup>
                  <SelectLabel>Europe</SelectLabel>
                  {europeCountries.map((item) => (
                    <SelectItem key={item.code} value={item.code}>
                      {item.flag} {item.name}
                    </SelectItem>
                  ))}
                </SelectGroup>
                <SelectGroup>
                  <SelectLabel>Other countries</SelectLabel>
                  {otherCountries.map((item) => (
                    <SelectItem key={item.code} value={item.code}>
                      {item.flag} {item.name}
                    </SelectItem>
                  ))}
                </SelectGroup>
              </SelectContent>
            </Select>
            {!country && guessedCode && (
              <div className="text-xs text-muted-foreground">
                Detected from the config: {selectedCountry?.flag} {selectedCountry?.name}
              </div>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="tunnel-config">Config</Label>
            <Textarea
              id="tunnel-config"
              placeholder={'[Interface]\nPrivateKey = ...\nAddress = 10.0.0.2/32\n\n[Peer]\nPublicKey = ...\nEndpoint = vpn.example.com:51820\nAllowedIPs = 0.0.0.0/0, ::/0'}
              value={text}
              onChange={(event) => {
                setText(event.target.value);
                setError(null);
              }}
              className="min-h-40 font-mono text-xs"
            />
          </div>

          {error && <div className="text-sm text-destructive">{error}</div>}

          <Button className="w-full" onClick={handleSave} disabled={text.trim().length === 0}>
            Save config
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};
