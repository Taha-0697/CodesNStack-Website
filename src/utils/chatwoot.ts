export interface ChatwootConfig {
  baseUrl: string;
  websiteToken: string;
  enabled: boolean;
}

const CHATWOOT_STORAGE_KEY = 'codesnstack_chatwoot_config_v1';
const DEFAULT_BASE_URL = 'https://app.chatwoot.com';

declare global {
  interface Window {
    chatwootSettings?: Record<string, unknown>;
    chatwootSDK?: {
      run: (config: { websiteToken: string; baseUrl: string }) => void;
    };
    $chatwoot?: {
      toggle: (state?: 'open' | 'close') => void;
      setUser: (id: string, user: Record<string, unknown>) => void;
      setLocale: (locale: string) => void;
    };
  }
}

export function getChatwootConfig(): ChatwootConfig {
  const envUrl = (import.meta.env.VITE_CHATWOOT_BASE_URL || '').trim();
  const envToken = (import.meta.env.VITE_CHATWOOT_WEBSITE_TOKEN || '').trim();

  try {
    const raw = localStorage.getItem(CHATWOOT_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      const baseUrl = String(parsed.baseUrl || envUrl || DEFAULT_BASE_URL).replace(/\/$/, '');
      const websiteToken = String(parsed.websiteToken || envToken || '').trim();
      return {
        baseUrl,
        websiteToken,
        enabled: parsed.enabled !== false && Boolean(websiteToken),
      };
    }
  } catch {
    // Ignore storage read errors
  }

  return {
    baseUrl: (envUrl || DEFAULT_BASE_URL).replace(/\/$/, ''),
    websiteToken: envToken,
    enabled: Boolean(envToken),
  };
}

export function saveChatwootConfig(config: Partial<ChatwootConfig>): ChatwootConfig {
  const current = getChatwootConfig();
  const next: ChatwootConfig = {
    baseUrl: String(config.baseUrl ?? current.baseUrl ?? DEFAULT_BASE_URL).trim().replace(/\/$/, '') || DEFAULT_BASE_URL,
    websiteToken: String(config.websiteToken ?? current.websiteToken ?? '').trim(),
    enabled: config.enabled !== undefined ? Boolean(config.enabled) : Boolean(config.websiteToken ?? current.websiteToken),
  };
  try {
    localStorage.setItem(CHATWOOT_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage write errors
  }
  return next;
}

export function isChatwootConfigured(): boolean {
  const cfg = getChatwootConfig();
  return cfg.enabled && Boolean(cfg.websiteToken);
}

export function initChatwoot(language: 'en' | 'ar' = 'en'): void {
  if (typeof window === 'undefined') return;
  const cfg = getChatwootConfig();
  if (!cfg.enabled || !cfg.websiteToken) return;

  window.chatwootSettings = {
    hideMessageBubble: true,
    position: language === 'ar' ? 'left' : 'right',
    locale: language,
    type: 'standard',
  };

  if (window.$chatwoot) {
    window.$chatwoot.setLocale(language);
    return;
  }

  const scriptId = 'chatwoot-sdk-script';
  if (document.getElementById(scriptId)) return;

  const script = document.createElement('script');
  script.id = scriptId;
  script.src = `${cfg.baseUrl}/packs/js/sdk.js`;
  script.defer = true;
  script.async = true;
  script.onload = () => {
    window.chatwootSDK?.run({
      websiteToken: cfg.websiteToken,
      baseUrl: cfg.baseUrl,
    });
  };
  document.head.appendChild(script);
}

export function openChatwoot(): boolean {
  if (typeof window === 'undefined') return false;
  if (window.$chatwoot) {
    window.$chatwoot.toggle('open');
    return true;
  }
  return false;
}
