export interface CountryDialOption {
  iso: string;
  name: string;
  code: string;
}

export const COUNTRY_DIAL_OPTIONS: CountryDialOption[] = [
  { iso: 'OM', name: 'Oman', code: '+968' },
  { iso: 'PK', name: 'Pakistan', code: '+92' },
  { iso: 'AE', name: 'UAE', code: '+971' },
  { iso: 'SA', name: 'Saudi Arabia', code: '+966' },
  { iso: 'QA', name: 'Qatar', code: '+974' },
  { iso: 'KW', name: 'Kuwait', code: '+965' },
  { iso: 'BH', name: 'Bahrain', code: '+973' },
  { iso: 'US', name: 'United States', code: '+1' },
  { iso: 'GB', name: 'United Kingdom', code: '+44' },
  { iso: 'DE', name: 'Germany', code: '+49' },
  { iso: 'CA', name: 'Canada', code: '+1' },
  { iso: 'IN', name: 'India', code: '+91' },
  { iso: 'EG', name: 'Egypt', code: '+20' },
  { iso: 'MY', name: 'Malaysia', code: '+60' },
];

const TIMEZONE_TO_ISO: Record<string, string> = {
  'Asia/Muscat': 'OM',
  'Asia/Karachi': 'PK',
  'Asia/Dubai': 'AE',
  'Asia/Riyadh': 'SA',
  'Asia/Qatar': 'QA',
  'Asia/Kuwait': 'KW',
  'Asia/Bahrain': 'BH',
  'Europe/London': 'GB',
  'Europe/Berlin': 'DE',
  'Asia/Kolkata': 'IN',
  'Asia/Calcutta': 'IN',
  'Africa/Cairo': 'EG',
  'Asia/Kuala_Lumpur': 'MY',
  'America/New_York': 'US',
  'America/Chicago': 'US',
  'America/Denver': 'US',
  'America/Los_Angeles': 'US',
  'America/Toronto': 'CA',
};

export function getDialCodeForIso(iso: string): string {
  const upper = iso.toUpperCase();
  return COUNTRY_DIAL_OPTIONS.find((c) => c.iso === upper)?.code || '+968';
}

export function detectLocalDialCode(): string {
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
    if (TIMEZONE_TO_ISO[tz]) return getDialCodeForIso(TIMEZONE_TO_ISO[tz]);

    const lang = (navigator.language || '').toUpperCase();
    const parts = lang.split('-');
    if (parts.length >= 2) {
      const match = COUNTRY_DIAL_OPTIONS.find((c) => c.iso === parts[1]);
      if (match) return match.code;
    }
  } catch {
    // Fallback below
  }
  return '+968';
}

export async function detectVisitorDialCode(): Promise<string> {
  const fallback = detectLocalDialCode();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 3000);
  try {
    const res = await fetch('https://ipapi.co/json/', { signal: controller.signal });
    if (!res.ok) return fallback;
    const data = await res.json();
    const callingCode = String(data?.country_calling_code || '').trim();
    if (/^\+\d{1,4}$/.test(callingCode)) return callingCode;
    if (data?.country_code) return getDialCodeForIso(String(data.country_code));
  } catch {
    // Silent fallback to timezone/locale heuristic
  } finally {
    clearTimeout(timer);
  }
  return fallback;
}

/**
 * Formats a dial code and raw user phone input into compact E.164 format
 * (e.g., "+968" + "9412 2731" -> "+96894122731", "+92" + "03012463203" -> "+923012463203").
 */
export function formatPhoneWithDialCode(dialCode: string, rawPhone: string): string {
  const trimmed = rawPhone.trim();
  if (!trimmed) return '';

  const digits = trimmed.replace(/[^\d+]/g, '');
  if (digits.startsWith('+')) {
    return `+${digits.slice(1).replace(/[^\d]/g, '')}`;
  }
  if (digits.startsWith('00')) {
    return `+${digits.slice(2).replace(/[^\d]/g, '')}`;
  }

  const cleanCode = dialCode.startsWith('+') ? dialCode : `+${dialCode.replace(/[^\d]/g, '')}`;
  const codeDigits = cleanCode.slice(1);
  let localDigits = digits.replace(/[^\d]/g, '');

  // Strip leading local trunk zero (e.g. Pakistan 03012463203 -> 3012463203)
  if (localDigits.startsWith('0')) {
    localDigits = localDigits.replace(/^0+/, '');
  }
  // Avoid duplicating country code if user pasted it without '+'
  if (localDigits.startsWith(codeDigits) && localDigits.length > codeDigits.length + 6) {
    return `+${localDigits}`;
  }
  return `${cleanCode}${localDigits}`;
}
