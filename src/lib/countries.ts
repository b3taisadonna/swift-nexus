/** Country helpers: names, flag emoji and a guess from a config. */

export interface Country {
  code: string;
  name: string;
  flag: string;
}

const ISO_CODES =
  'AD AE AF AG AI AL AM AO AQ AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS BT BV BW BY BZ ' +
  'CA CC CD CF CG CH CI CK CL CM CN CO CR CU CV CW CX CY CZ DE DJ DK DM DO DZ EC EE EG EH ER ES ET FI FJ FK FM FO FR ' +
  'GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GS GT GU GW GY HK HM HN HR HT HU ID IE IL IM IN IO IQ IR IS IT JE JM JO ' +
  'JP KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML MM MN MO MP MQ MR ' +
  'MS MT MU MV MW MX MY MZ NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PR PS PT PW PY QA RE RO ' +
  'RS RU RW SA SB SC SD SE SG SH SI SJ SK SL SM SN SO SR SS ST SV SX SY SZ TC TD TF TG TH TJ TK TL TM TN TO TR TT TV ' +
  'TW TZ UA UG UM US UY UZ VA VC VE VG VI VN VU WF WS YE YT ZA ZM ZW';

const CODE_SET = new Set(ISO_CODES.split(' '));

export const flagFromCode = (code?: string): string => {
  if (!code || !/^[a-zA-Z]{2}$/.test(code)) return '🌐';
  const upper = code.toUpperCase();
  if (!CODE_SET.has(upper)) return '🌐';
  return String.fromCodePoint(...[...upper].map((letter) => 0x1f1e6 + letter.charCodeAt(0) - 65));
};

type DisplayNamesCtor = new (locales: string[], options: { type: string }) => {
  of: (code: string) => string | undefined;
};

let cache: Country[] | null = null;

export const getAllCountries = (): Country[] => {
  if (cache) return cache;
  const DisplayNames = (Intl as unknown as { DisplayNames?: DisplayNamesCtor }).DisplayNames;
  const names = typeof DisplayNames === 'function' ? new DisplayNames(['en'], { type: 'region' }) : null;

  cache = ISO_CODES.split(' ')
    .map((code) => ({ code, name: names?.of(code) ?? code, flag: flagFromCode(code) }))
    .sort((a, b) => a.name.localeCompare(b.name));

  return cache;
};

export const countryByCode = (code?: string): Country | null => {
  if (!code) return null;
  const upper = code.toUpperCase();
  return getAllCountries().find((country) => country.code === upper) ?? null;
};

const EUROPE_CODES =
  'AD AL AM AT AX BA BE BG BY CH CY CZ DE DK EE ES FI FO FR GB GG GI GR HR HU IE IM IS IT JE LI LT LU LV MC ' +
  'MD ME MK MT NL NO PL PT RO RS RU SE SI SJ SK SM UA VA';

const EUROPE_SET = new Set(EUROPE_CODES.split(' '));

/** True for a country in geographic Europe. */
export const isEuropean = (code?: string): boolean => !!code && EUROPE_SET.has(code.toUpperCase());

export const getEuropeCountries = (): Country[] => getAllCountries().filter((country) => isEuropean(country.code));

export const getOtherCountries = (): Country[] => getAllCountries().filter((country) => !isEuropean(country.code));

const GENERIC_TLDS = new Set([
  'com', 'net', 'org', 'io', 'app', 'cloud', 'xyz', 'dev', 'me', 'info',
  'biz', 'co', 'vpn', 'pro', 'site', 'online', 'tech', 'network', 'host',
]);

/** Guess a country from the endpoint host or from the config name. */
export const guessCountryCode = (text: string): string => {
  if (!text) return '';

  const hostMatch = text.match(/(?:[a-z0-9-]+\.)+[a-z]{2,}/i);
  const host = hostMatch ? hostMatch[0].toLowerCase() : '';

  if (host) {
    const labels = host.split('.');
    const tld = labels[labels.length - 1];
    if (tld.length === 2 && !GENERIC_TLDS.has(tld) && CODE_SET.has(tld.toUpperCase())) {
      return tld.toUpperCase();
    }
    for (const label of labels) {
      const part = label.match(/^([a-z]{2})[0-9-]*$/);
      if (part) {
        const code = part[1].toUpperCase();
        if (CODE_SET.has(code) && !GENERIC_TLDS.has(part[1])) return code;
      }
    }
  }

  // Proton VPN and other providers name servers like "NL-FREE#102".
  const hint = text.match(/\b([A-Z]{2})-[A-Z0-9]{2,}\b/);
  if (hint && CODE_SET.has(hint[1])) return hint[1];

  const lower = text.toLowerCase();
  for (const country of getAllCountries()) {
    if (country.name.length > 3 && lower.includes(country.name.toLowerCase())) {
      return country.code;
    }
  }
  return '';
};
