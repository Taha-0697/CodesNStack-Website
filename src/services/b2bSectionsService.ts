/**
 * B2B Website Sections Service
 * Manages persistent state for:
 * 1. Infinite Logo Marquee ("Trusted by teams worldwide")
 * 2. Case Studies ("Selected Work") with multi-service field sync
 * 
 * Persisted in localStorage with instant live preview reactivity via custom events.
 */

export type ServiceField =
  | 'Custom Web ERP (.NET Core)'
  | 'Odoo Enterprise & Python Bridges'
  | 'Custom Web Apps & REST APIs'
  | 'Custom Mobile Apps (iOS, Android & Flutter)'
  | 'AI Integrations, LLMs & Agentic Automation'
  | '24/7 Server Management & Cloud DevOps'
  | 'Proprietary Suite'
  | 'ERP Modernization & System Integration';

export const SERVICE_FIELDS: ServiceField[] = [
  'Custom Web ERP (.NET Core)',
  'Odoo Enterprise & Python Bridges',
  'Custom Web Apps & REST APIs',
  'Custom Mobile Apps (iOS, Android & Flutter)',
  'AI Integrations, LLMs & Agentic Automation',
  '24/7 Server Management & Cloud DevOps',
  'Proprietary Suite',
  'ERP Modernization & System Integration'
];

export interface ClientLogo {
  id: string;
  name: string;
  tagline: string;
  category: string;
  logoSvg?: string;
  imageUrl?: string;
  linkType?: 'none' | 'website' | 'case_study';
  websiteUrl?: string;
  caseStudySlug?: string;
  caseStudyId?: string;
  active: boolean;
  order: number;
}

export interface MarqueeSettings {
  direction: 'ltr' | 'rtl';
  speed: number; // in seconds
  isPaused: boolean;
  pauseOnHover: boolean;
  headingText: string;
}

export interface CaseStudy {
  id: string;
  slug?: string;
  title: string;
  categoryTag: string;
  serviceField: ServiceField;
  summary: string;
  challenge?: string;
  solution?: string;
  outcomeHighlight: string;
  impactMetrics?: string[];
  techStack?: string[];
  linkedProjectId?: string;
  imageUrl: string;
  websiteUrl?: string;
  storyUrl: string;
  client: string;
  industry: string;
  isHero: boolean;
  isStacked: boolean;
  stackedPosition?: 1 | 2;
  isProprietary?: boolean;
  demoProductName?: string;
  bookDemoUrl?: string;
  order: number;
}

const STORAGE_KEYS = {
  LOGOS: 'codesnstack_b2b_logos_v5',
  MARQUEE_SETTINGS: 'codesnstack_b2b_marquee_settings_v5',
  CASE_STUDIES: 'codesnstack_b2b_casestudies_v5',
};

// Automatic legacy cleanup: purge any old version keys or entries containing legacy names
if (typeof window !== 'undefined' && window.localStorage) {
  try {
    const keysToPurge: string[] = [];
    for (let i = 0; i < window.localStorage.length; i++) {
      const key = window.localStorage.key(i);
      if (key) {
        const val = window.localStorage.getItem(key) || '';
        if (
          val.toLowerCase().includes('bashalog') ||
          key.includes('_v1') ||
          key.includes('_v2') ||
          key.includes('_v3') ||
          key.includes('_v4')
        ) {
          keysToPurge.push(key);
        }
      }
    }
    keysToPurge.forEach((k) => window.localStorage.removeItem(k));
  } catch {
    // Ignore in non-browser or sandboxed storage environments
  }
}

export const B2B_SECTIONS_EVENT = 'codesnstack_b2b_sections_updated';

// Default Logos in CodesNStack' Dark Tech Brand Identity
export const DEFAULT_LOGOS: ClientLogo[] = [
  {
    id: 'logo-medpulse',
    name: 'MedPulse',
    tagline: 'Healthcare & Clinical ERP',
    category: 'Healthcare',
    active: true,
    order: 1,
    logoSvg: `<svg viewBox="0 0 140 36" fill="none" xmlns="http://www.w3.org/2000/svg" class="h-7 w-auto">
      <path d="M4 18h8l3-8 4 16 4-12 3 6h6" stroke="#6366F1" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
      <circle cx="36" cy="18" r="2.5" fill="#38BDF8"/>
      <text x="44" y="23" font-family="'Plus Jakarta Sans', sans-serif" font-weight="800" font-size="16" fill="currentColor">MedPulse</text>
    </svg>`
  },
  {
    id: 'logo-respos',
    name: 'Respos',
    tagline: 'Omnichannel POS & ERP',
    category: 'Retail & POS',
    active: true,
    order: 2,
    logoSvg: `<svg viewBox="0 0 130 36" fill="none" xmlns="http://www.w3.org/2000/svg" class="h-7 w-auto">
      <rect x="4" y="8" width="20" height="20" rx="6" fill="#6366F1"/>
      <path d="M9 14h10M9 18h7M9 22h10" stroke="#FFFFFF" stroke-width="2" stroke-linecap="round"/>
      <text x="32" y="23" font-family="'Plus Jakarta Sans', sans-serif" font-weight="800" font-size="16" fill="currentColor">Respos</text>
    </svg>`
  },
  {
    id: 'logo-vanguard-tms',
    name: 'Vanguard Freight Network',
    tagline: 'Global Fleet & Cross-Border TMS',
    category: 'Logistics',
    active: true,
    order: 3,
    logoSvg: `<svg viewBox="0 0 160 36" fill="none" xmlns="http://www.w3.org/2000/svg" class="h-7 w-auto">
      <path d="M6 10l8-4 8 4v12l-8 4-8-4V10z" stroke="#38BDF8" stroke-width="2" fill="#6366F1" fill-opacity="0.2"/>
      <path d="M6 10l8 4 8-4M14 14v12" stroke="#38BDF8" stroke-width="2"/>
      <text x="30" y="23" font-family="'Plus Jakarta Sans', sans-serif" font-weight="800" font-size="14" fill="currentColor">Vanguard TMS</text>
    </svg>`
  },
  {
    id: 'logo-vanguard',
    name: 'Vanguard Global Trade',
    tagline: 'Cross-Border Supply Chain',
    category: 'Import / Export',
    active: true,
    order: 4,
    logoSvg: `<svg viewBox="0 0 160 36" fill="none" xmlns="http://www.w3.org/2000/svg" class="h-7 w-auto">
      <path d="M5 8l9 18 9-18h-4l-5 11-5-11H5z" fill="#6366F1"/>
      <text x="30" y="23" font-family="'Plus Jakarta Sans', sans-serif" font-weight="800" font-size="15" fill="currentColor">Vanguard</text>
    </svg>`
  },
  {
    id: 'logo-meridian',
    name: 'Meridian Capital Assets',
    tagline: 'Private Equity & Treasury',
    category: 'Fintech',
    active: true,
    order: 5,
    logoSvg: `<svg viewBox="0 0 150 36" fill="none" xmlns="http://www.w3.org/2000/svg" class="h-7 w-auto">
      <circle cx="14" cy="18" r="10" stroke="#818CF8" stroke-width="2.5"/>
      <path d="M14 8v20M4 18h20" stroke="#38BDF8" stroke-width="2" stroke-linecap="round"/>
      <text x="32" y="23" font-family="'Plus Jakarta Sans', sans-serif" font-weight="800" font-size="15" fill="currentColor">Meridian</text>
    </svg>`
  },
  {
    id: 'logo-apex',
    name: 'Apex Automations',
    tagline: 'Smart Factory Floor MES',
    category: 'Manufacturing',
    active: true,
    order: 6,
    logoSvg: `<svg viewBox="0 0 135 36" fill="none" xmlns="http://www.w3.org/2000/svg" class="h-7 w-auto">
      <path d="M14 6l10 20H4L14 6z" stroke="#6366F1" stroke-width="2.5" fill="#38BDF8" fill-opacity="0.2"/>
      <text x="30" y="23" font-family="'Plus Jakarta Sans', sans-serif" font-weight="800" font-size="16" fill="currentColor">Apex</text>
    </svg>`
  },
  {
    id: 'logo-zenith',
    name: 'Zenith Petrochem',
    tagline: 'Refinery Asset Reliability',
    category: 'Energy',
    active: true,
    order: 7,
    logoSvg: `<svg viewBox="0 0 145 36" fill="none" xmlns="http://www.w3.org/2000/svg" class="h-7 w-auto">
      <path d="M6 8h16l-14 16h16" stroke="#38BDF8" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
      <text x="32" y="23" font-family="'Plus Jakarta Sans', sans-serif" font-weight="800" font-size="16" fill="currentColor">Zenith</text>
    </svg>`
  },
  {
    id: 'logo-albayan',
    name: 'Al-Bayan Media Group',
    tagline: 'Digital Publishing & Ads',
    category: 'Media',
    active: true,
    order: 8,
    logoSvg: `<svg viewBox="0 0 155 36" fill="none" xmlns="http://www.w3.org/2000/svg" class="h-7 w-auto">
      <rect x="4" y="6" width="20" height="20" rx="4" stroke="#818CF8" stroke-width="2"/>
      <circle cx="14" cy="16" r="4" fill="#6366F1"/>
      <text x="32" y="23" font-family="'Plus Jakarta Sans', sans-serif" font-weight="800" font-size="15" fill="currentColor">Al-Bayan</text>
    </svg>`
  },
  {
    id: 'logo-omnicare',
    name: 'OmniCare Health',
    tagline: 'Multi-Hospital EHR Network',
    category: 'Healthcare',
    active: true,
    order: 9,
    logoSvg: `<svg viewBox="0 0 160 36" fill="none" xmlns="http://www.w3.org/2000/svg" class="h-7 w-auto">
      <circle cx="14" cy="18" r="9" stroke="#38BDF8" stroke-width="2.5"/>
      <path d="M14 13v10M9 18h10" stroke="#6366F1" stroke-width="2.5" stroke-linecap="round"/>
      <text x="32" y="23" font-family="'Plus Jakarta Sans', sans-serif" font-weight="800" font-size="15" fill="currentColor">OmniCare</text>
    </svg>`
  }
];

export const DEFAULT_MARQUEE_SETTINGS: MarqueeSettings = {
  direction: 'ltr',
  speed: 32, // seconds for full loop
  isPaused: false,
  pauseOnHover: true,
  headingText: 'Trusted by engineering and operations leaders worldwide'
};

// Helper: Broadcast state update event across window
function broadcastUpdate() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(B2B_SECTIONS_EVENT));
  }
}

// ----------------------------------------------------------------------
// MARQUEE & LOGO FUNCTIONS
// ----------------------------------------------------------------------

export function getClientLogos(): ClientLogo[] {
  if (typeof window === 'undefined') return DEFAULT_LOGOS;
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.LOGOS);
    if (!raw) {
      localStorage.setItem(STORAGE_KEYS.LOGOS, JSON.stringify(DEFAULT_LOGOS));
      return DEFAULT_LOGOS;
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : DEFAULT_LOGOS;
  } catch (err) {
    console.error('Failed to load logos from localStorage:', err);
    return DEFAULT_LOGOS;
  }
}

export function saveClientLogos(logos: ClientLogo[]): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(STORAGE_KEYS.LOGOS, JSON.stringify(logos));
  broadcastUpdate();
}

export function getMarqueeSettings(): MarqueeSettings {
  if (typeof window === 'undefined') return DEFAULT_MARQUEE_SETTINGS;
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.MARQUEE_SETTINGS);
    if (!raw) {
      localStorage.setItem(STORAGE_KEYS.MARQUEE_SETTINGS, JSON.stringify(DEFAULT_MARQUEE_SETTINGS));
      return DEFAULT_MARQUEE_SETTINGS;
    }
    return { ...DEFAULT_MARQUEE_SETTINGS, ...JSON.parse(raw) };
  } catch (err) {
    return DEFAULT_MARQUEE_SETTINGS;
  }
}

export function saveMarqueeSettings(settings: MarqueeSettings): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(STORAGE_KEYS.MARQUEE_SETTINGS, JSON.stringify(settings));
  broadcastUpdate();
  fetch('/api/b2b/marquee', {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      isPlaying: !settings.isPaused,
      direction: settings.direction,
      speedSeconds: settings.speed,
      pauseOnHover: settings.pauseOnHover,
      headingText: settings.headingText,
    }),
  }).catch(err => console.warn('[B2B] Failed to sync marquee settings to Neon DB:', err));
}

export function addClientLogo(logo: Omit<ClientLogo, 'id' | 'order'>): ClientLogo {
  const current = getClientLogos();
  const newLogo: ClientLogo = {
    ...logo,
    id: `logo-${Date.now()}`,
    order: current.length + 1
  };
  const updated = [...current, newLogo];
  saveClientLogos(updated);

  fetch('/api/b2b/logos', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(newLogo),
  })
    .then(res => (res.ok ? res.json() : null))
    .then(created => {
      if (created && created.id) {
        const latest = getClientLogos().map(l => (l.id === newLogo.id ? { ...l, id: created.id } : l));
        saveClientLogos(latest);
      }
    })
    .catch(err => console.warn('[B2B] Failed to create logo in Neon DB:', err));

  return newLogo;
}

export function updateClientLogo(id: string, updates: Partial<ClientLogo>): void {
  const current = getClientLogos();
  const updated = current.map(l => (l.id === id ? { ...l, ...updates } : l));
  saveClientLogos(updated);

  fetch(`/api/b2b/logos/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(updates),
  }).catch(err => console.warn('[B2B] Failed to update logo in Neon DB:', err));
}

export function deleteClientLogo(id: string): void {
  const current = getClientLogos();
  const updated = current.filter(l => l.id !== id);
  saveClientLogos(updated);

  fetch(`/api/b2b/logos/${id}`, { method: 'DELETE' }).catch(err =>
    console.warn('[B2B] Failed to delete logo in Neon DB:', err)
  );
}

export function toggleLogoActive(id: string): void {
  const current = getClientLogos();
  const target = current.find(l => l.id === id);
  const nextActive = target ? !target.active : true;
  const updated = current.map(l => (l.id === id ? { ...l, active: nextActive } : l));
  saveClientLogos(updated);

  fetch(`/api/b2b/logos/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ isActive: nextActive }),
  }).catch(err => console.warn('[B2B] Failed to toggle logo in Neon DB:', err));
}

// ----------------------------------------------------------------------
// CASE STUDIES FUNCTIONS
// ----------------------------------------------------------------------

export function getCaseStudies(): CaseStudy[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.CASE_STUDIES);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (err) {
    console.error('Failed to load case studies from localStorage:', err);
    return [];
  }
}

export const OTHERS_SERVICE_PREFIX = 'Others: ';

export function parseServicesField(serviceField?: string | null): string[] {
  if (!serviceField) return [];
  return String(serviceField)
    .split('|')
    .map(s => s.trim())
    .filter(Boolean);
}

export function serializeServicesField(selected: string[], customOtherText?: string): string {
  const cleaned = selected
    .map(s => s.trim())
    .filter(s => s && s !== 'Others' && !s.startsWith(OTHERS_SERVICE_PREFIX));

  const hasOthers = selected.some(
    s => s === 'Others' || s.startsWith(OTHERS_SERVICE_PREFIX)
  );
  if (hasOthers) {
    const custom = (customOtherText || '').trim();
    cleaned.push(custom ? `${OTHERS_SERVICE_PREFIX}${custom}` : 'Others');
  }

  return cleaned.join(' | ') || SERVICE_FIELDS[0];
}

export function caseStudyMatchesService(cs: CaseStudy, targetService: string): boolean {
  const list = parseServicesField(cs.serviceField);
  if (list.includes(targetService)) return true;
  if (targetService === 'Others') {
    return list.some(s => s === 'Others' || s.startsWith(OTHERS_SERVICE_PREFIX));
  }
  return cs.serviceField === targetService;
}

export function getCaseStudiesByService(serviceField: ServiceField): CaseStudy[] {
  const all = getCaseStudies();
  return all.filter(cs => caseStudyMatchesService(cs, serviceField));
}

export function saveCaseStudies(caseStudies: CaseStudy[]): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(STORAGE_KEYS.CASE_STUDIES, JSON.stringify(caseStudies));
  broadcastUpdate();
}

export function assignHeroCaseStudy(id: string): void {
  const current = getCaseStudies();
  const updated = current.map(cs => {
    if (cs.id === id) {
      return { ...cs, isHero: true, isStacked: false, stackedPosition: undefined };
    }
    if (cs.isHero) {
      return { ...cs, isHero: false };
    }
    return cs;
  });
  saveCaseStudies(updated);
  fetch(`/api/b2b/casestudies/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ isHero: true, isStacked: false }),
  }).catch(() => {});
}

export function assignStackedCaseStudy(id: string, position: 1 | 2): void {
  const current = getCaseStudies();
  const updated = current.map(cs => {
    if (cs.id === id) {
      return { ...cs, isStacked: true, stackedPosition: position, isHero: false };
    }
    if (cs.isStacked && cs.stackedPosition === position) {
      return { ...cs, isStacked: false, stackedPosition: undefined };
    }
    return cs;
  });
  saveCaseStudies(updated);
  fetch(`/api/b2b/casestudies/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ isStacked: true, stackedPosition: position, isHero: false }),
  }).catch(() => {});
}

export function extractCaseStudyWebsiteUrl(cs: {
  websiteUrl?: string | null;
  storyUrl?: string | null;
}): string | undefined {
  const candidates = [cs.websiteUrl, cs.storyUrl];
  for (const raw of candidates) {
    const trimmed = typeof raw === 'string' ? raw.trim() : '';
    if (trimmed && /^https?:\/\//i.test(trimmed)) {
      return trimmed;
    }
  }
  return undefined;
}

export function getCaseStudyByIdOrSlug(idOrSlug: string | null | undefined): CaseStudy | undefined {
  if (!idOrSlug) return undefined;
  const list = getCaseStudies();
  const normalized = idOrSlug.trim().toLowerCase();
  return list.find(
    cs =>
      cs.id === idOrSlug ||
      cs.linkedProjectId === idOrSlug ||
      (cs.slug && cs.slug.toLowerCase() === normalized) ||
      cs.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '') === normalized
  );
}

export function openCaseStudyPage(caseStudyId: string): void {
  if (typeof window === 'undefined' || !caseStudyId) return;
  window.dispatchEvent(
    new CustomEvent('codesnstack_open_case_study', { detail: { projectId: caseStudyId } })
  );
}

const LINKED_PROJECT_PREFIX = 'project:';

function extractLinkedProjectId(metrics: unknown): string | undefined {
  if (!Array.isArray(metrics)) return undefined;
  const entry = metrics.find(
    (m): m is string => typeof m === 'string' && m.startsWith(LINKED_PROJECT_PREFIX)
  );
  return entry ? entry.slice(LINKED_PROJECT_PREFIX.length).trim() || undefined : undefined;
}

function stripLinkedProjectMetric(metrics: unknown): string[] {
  if (!Array.isArray(metrics)) return [];
  return metrics.filter(
    (m): m is string => typeof m === 'string' && !m.startsWith(LINKED_PROJECT_PREFIX)
  );
}

function mergeLinkedProjectMetric(metrics: string[] | undefined, linkedProjectId?: string): string[] {
  const clean = stripLinkedProjectMetric(metrics);
  const id = linkedProjectId?.trim();
  return id ? [`${LINKED_PROJECT_PREFIX}${id}`, ...clean] : clean;
}

export function findLinkedCaseStudyForProject(project: {
  id: string;
  title?: string | { en?: string; ar?: string };
  client?: string;
}): CaseStudy | undefined {
  const list = getCaseStudies();
  const byId = list.find(cs => cs.linkedProjectId === project.id);
  if (byId) return byId;

  const projectTitle = (
    typeof project.title === 'object' ? project.title?.en : project.title || ''
  )
    .trim()
    .toLowerCase();
  if (!projectTitle) return undefined;

  return list.find(cs => cs.title.trim().toLowerCase() === projectTitle);
}

export function getDefaultTechStackForService(serviceField: ServiceField | string): string[] {
  switch (serviceField) {
    case 'Custom Web ERP (.NET Core)':
      return ['.NET Core', 'C#', 'Next.js', 'PostgreSQL', 'Redis'];
    case 'Odoo Enterprise & Python Bridges':
      return ['Odoo Enterprise', 'Python', 'PostgreSQL', 'MSSQL Bridge', 'Docker'];
    case 'Custom Web Apps & REST APIs':
      return ['React / Next.js', 'ASP.NET Web API', 'TypeScript', 'Redis'];
    case 'Custom Mobile Apps (iOS, Android & Flutter)':
      return ['Flutter', 'iOS & Android', 'Python FastAPI', 'PostgreSQL'];
    case 'AI Integrations, LLMs & Agentic Automation':
      return ['Python FastAPI', 'LLMs / RAG', 'pgvector', 'LlamaIndex'];
    case '24/7 Server Management & Cloud DevOps':
      return ['Kubernetes', 'Terraform', 'AWS / Azure', 'Istio', 'Grafana'];
    case 'ERP Modernization & System Integration':
      return ['Apache Kafka', 'PostgreSQL', 'CDC', 'Microservices'];
    case 'Proprietary Suite':
      return ['.NET 9 Core', 'React 19', 'Redis', 'PostgreSQL'];
    default:
      return ['Enterprise Architecture', 'REST APIs', 'Cloud Native'];
  }
}

export function addCaseStudy(cs: Omit<CaseStudy, 'id' | 'order' | 'isHero' | 'isStacked'>): CaseStudy {
  const current = getCaseStudies();
  const resolvedWebsiteUrl = extractCaseStudyWebsiteUrl(cs);
  const cleanMetrics = stripLinkedProjectMetric(cs.impactMetrics);
  const newCs: CaseStudy = {
    ...cs,
    id: `cs-${Date.now()}`,
    impactMetrics: cleanMetrics,
    websiteUrl: resolvedWebsiteUrl,
    storyUrl: resolvedWebsiteUrl || cs.storyUrl || '#contact',
    isHero: false,
    isStacked: false,
    order: current.length + 1
  };
  const updated = [...current, newCs];
  saveCaseStudies(updated);

  fetch('/api/b2b/casestudies', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      ...newCs,
      coverImageUrl: newCs.imageUrl,
      impactMetrics: mergeLinkedProjectMetric(cleanMetrics, newCs.linkedProjectId),
    }),
  })
    .then(res => (res.ok ? res.json() : null))
    .then(created => {
      if (created && created.id) {
        const latest = getCaseStudies().map(item => (item.id === newCs.id ? { ...item, id: created.id } : item));
        saveCaseStudies(latest);
      }
    })
    .catch(err => console.warn('[B2B] Failed to create case study in Neon DB:', err));

  return newCs;
}

export function updateCaseStudy(id: string, updates: Partial<CaseStudy>): void {
  const current = getCaseStudies();
  const existing = current.find(cs => cs.id === id);
  const normalizedUpdates: Partial<CaseStudy> = { ...updates };
  if ('websiteUrl' in updates) {
    const cleanWeb = updates.websiteUrl?.trim();
    if (cleanWeb && /^https?:\/\//i.test(cleanWeb)) {
      normalizedUpdates.websiteUrl = cleanWeb;
      if (!normalizedUpdates.storyUrl || normalizedUpdates.storyUrl === '#contact' || normalizedUpdates.storyUrl === '#') {
        normalizedUpdates.storyUrl = cleanWeb;
      }
    } else {
      normalizedUpdates.websiteUrl = undefined;
      if (normalizedUpdates.storyUrl && /^https?:\/\//i.test(normalizedUpdates.storyUrl)) {
        normalizedUpdates.storyUrl = '#contact';
      }
    }
  }

  const nextLinkedProjectId =
    'linkedProjectId' in normalizedUpdates
      ? normalizedUpdates.linkedProjectId
      : existing?.linkedProjectId;
  const nextCleanMetrics =
    'impactMetrics' in normalizedUpdates
      ? stripLinkedProjectMetric(normalizedUpdates.impactMetrics)
      : existing?.impactMetrics;

  const updated = current.map(cs =>
    cs.id === id
      ? {
          ...cs,
          ...normalizedUpdates,
          ...(nextCleanMetrics !== undefined ? { impactMetrics: nextCleanMetrics } : {}),
        }
      : cs
  );
  saveCaseStudies(updated);

  const apiPayload: Record<string, any> = {
    ...normalizedUpdates,
    ...(normalizedUpdates.imageUrl ? { coverImageUrl: normalizedUpdates.imageUrl } : {}),
  };
  if ('linkedProjectId' in normalizedUpdates || 'impactMetrics' in normalizedUpdates) {
    apiPayload.impactMetrics = mergeLinkedProjectMetric(nextCleanMetrics, nextLinkedProjectId);
  }

  fetch(`/api/b2b/casestudies/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(apiPayload),
  }).catch(err => console.warn('[B2B] Failed to update case study in Neon DB:', err));
}

export function deleteCaseStudy(id: string): void {
  const current = getCaseStudies();
  const updated = current.filter(cs => cs.id !== id);
  saveCaseStudies(updated);

  fetch(`/api/b2b/casestudies/${id}`, { method: 'DELETE' }).catch(err =>
    console.warn('[B2B] Failed to delete case study in Neon DB:', err)
  );
}

// Background Neon DB hydration for B2B CMS
export async function syncB2bFromNeon(): Promise<void> {
  if (typeof window === 'undefined') return;
  try {
    const [logosRes, csRes, marqueeRes] = await Promise.all([
      fetch('/api/b2b/logos'),
      fetch('/api/b2b/casestudies'),
      fetch('/api/b2b/marquee'),
    ]);

    if (logosRes.ok) {
      const dbLogos = await logosRes.json();
      if (Array.isArray(dbLogos) && dbLogos.length > 0) {
        const mappedLogos: ClientLogo[] = dbLogos.map((l: any) => ({
          id: l.id,
          name: l.companyName || l.name,
          tagline: l.tagline || '',
          category: l.category || '',
          logoSvg: l.logoSvg || undefined,
          imageUrl: l.logoUrl || l.imageUrl,
          linkType: (l.linkType as 'none' | 'website' | 'case_study') || (l.websiteUrl ? 'website' : (l.caseStudySlug || l.caseStudyId ? 'case_study' : 'none')),
          websiteUrl: l.websiteUrl || undefined,
          caseStudySlug: l.caseStudySlug || undefined,
          caseStudyId: l.caseStudyId || undefined,
          active: l.isActive !== undefined ? Boolean(l.isActive) : true,
          order: l.displayOrder ?? 0,
        }));
        localStorage.setItem(STORAGE_KEYS.LOGOS, JSON.stringify(mappedLogos));
      }
    }

    if (csRes.ok) {
      const dbCs = await csRes.json();
      if (Array.isArray(dbCs)) {
        const mappedCs: CaseStudy[] = dbCs.map((cs: any) => ({
          id: cs.id,
          slug: cs.slug || undefined,
          title: cs.title,
          categoryTag: cs.categoryTag || 'ERP Modernization',
          serviceField: (cs.serviceField || 'Custom Web ERP (.NET Core)') as ServiceField,
          summary: cs.summary || '',
          challenge: cs.challenge || undefined,
          solution: cs.solution || undefined,
          outcomeHighlight: cs.outcomeHighlight || '',
          impactMetrics: stripLinkedProjectMetric(cs.impactMetrics),
          linkedProjectId: extractLinkedProjectId(cs.impactMetrics),
          techStack: Array.isArray(cs.techStack) ? cs.techStack : [],
          imageUrl: cs.coverImageUrl || cs.imageUrl || '',
          websiteUrl: extractCaseStudyWebsiteUrl(cs),
          storyUrl: cs.storyUrl || '#',
          client: cs.clientName || cs.client || 'Enterprise Partner',
          industry: cs.industry || 'Enterprise Logistics',
          isHero: Boolean(cs.isHero),
          isStacked: Boolean(cs.isStacked),
          stackedPosition: cs.stackedPosition || undefined,
          isProprietary: Boolean(cs.isProprietary),
          demoProductName: cs.demoProductName || undefined,
          bookDemoUrl: cs.bookDemoUrl || undefined,
          order: cs.displayOrder ?? 0,
        }));
        localStorage.setItem(STORAGE_KEYS.CASE_STUDIES, JSON.stringify(mappedCs));
      }
    }

    if (marqueeRes.ok) {
      const dbMarquee = await marqueeRes.json();
      if (dbMarquee && dbMarquee.id) {
        const current = getMarqueeSettings();
        const synced: MarqueeSettings = {
          ...current,
          direction: (dbMarquee.direction === 'rtl' ? 'rtl' : 'ltr'),
          speed: dbMarquee.speedSeconds ?? current.speed,
          isPaused: dbMarquee.isPlaying !== undefined ? !dbMarquee.isPlaying : current.isPaused,
          pauseOnHover: dbMarquee.pauseOnHover !== undefined ? dbMarquee.pauseOnHover : current.pauseOnHover,
          headingText: dbMarquee.headingText || current.headingText,
        };
        localStorage.setItem(STORAGE_KEYS.MARQUEE_SETTINGS, JSON.stringify(synced));
      }
    }
    broadcastUpdate();
  } catch (err) {
    console.warn('[B2B] Background Neon sync failed:', err);
  }
}

if (typeof window !== 'undefined') {
  syncB2bFromNeon();
}

// ----------------------------------------------------------------------
// RESET TO PRISTINE CODESNSTACK DEFAULTS
// ----------------------------------------------------------------------

export function resetB2BSectionsToDefault(): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(STORAGE_KEYS.LOGOS, JSON.stringify(DEFAULT_LOGOS));
  localStorage.setItem(STORAGE_KEYS.MARQUEE_SETTINGS, JSON.stringify(DEFAULT_MARQUEE_SETTINGS));
  syncB2bFromNeon();
}
