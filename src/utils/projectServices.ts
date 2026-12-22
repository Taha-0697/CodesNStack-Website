/**
 * Shared helpers for Portfolio Project multi-select Services (stored in existing `Project.category` string).
 * Backward-compatible with legacy single values ('erp', 'web', 'others', etc.).
 */

export interface ProjectServiceOption {
  id: string;
  label: string;
  shortLabel: string;
}

export const PROJECT_SERVICE_OPTIONS: ProjectServiceOption[] = [
  { id: 'erp', label: 'Custom ERP (.NET / MSSQL)', shortLabel: 'Custom ERP' },
  { id: 'web', label: 'Web Portals & Apps', shortLabel: 'Web Apps' },
  { id: 'mobile', label: 'Mobile (iOS / Android / Flutter)', shortLabel: 'Mobile' },
  { id: 'ai', label: 'AI Integrations & LLMs', shortLabel: 'AI & LLMs' },
  { id: 'cloud', label: 'Cloud & DevOps', shortLabel: 'Cloud & DevOps' },
  { id: 'proprietary', label: 'Proprietary Suite (SaaS & Packaged IP)', shortLabel: 'Proprietary' },
  { id: 'others', label: 'Others (Custom Service)', shortLabel: 'Others' },
];

const OTHERS_PREFIX = 'others:';

export interface ParsedProjectServices {
  selectedIds: string[];
  customOther: string;
  displayLabels: string[];
}

export function parseProjectServices(
  category?: string | null,
  customCategory?: string | null
): ParsedProjectServices {
  const raw = String(category || 'erp').trim();
  const parts = raw
    .split('|')
    .map(p => p.trim())
    .filter(Boolean);

  const selectedIds: string[] = [];
  let customOther = '';

  for (const part of parts) {
    const lower = part.toLowerCase();
    if (lower.startsWith(OTHERS_PREFIX)) {
      if (!selectedIds.includes('others')) selectedIds.push('others');
      const extracted = part.slice(OTHERS_PREFIX.length).trim();
      if (extracted) customOther = extracted;
    } else if (lower === 'others') {
      if (!selectedIds.includes('others')) selectedIds.push('others');
    } else {
      if (!selectedIds.includes(lower)) selectedIds.push(lower);
    }
  }

  if (!customOther && customCategory && String(customCategory).trim()) {
    customOther = String(customCategory).trim();
  }

  if (selectedIds.length === 0) {
    selectedIds.push('erp');
  }

  const displayLabels = selectedIds.map(id => {
    if (id === 'others') {
      return customOther || 'Others';
    }
    const found = PROJECT_SERVICE_OPTIONS.find(opt => opt.id === id);
    return found ? found.shortLabel : id.toUpperCase();
  });

  return { selectedIds, customOther, displayLabels };
}

export function serializeProjectServices(
  selectedIds: string[],
  customOther?: string
): string {
  const unique = Array.from(
    new Set(selectedIds.map(id => id.trim().toLowerCase()).filter(Boolean))
  );

  if (unique.length === 0) return 'erp';

  return unique
    .map(id => {
      if (id === 'others') {
        const cleanCustom = (customOther || '').trim();
        return cleanCustom ? `${OTHERS_PREFIX} ${cleanCustom}` : 'others';
      }
      return id;
    })
    .join(' | ');
}

export function projectMatchesServiceFilter(
  project: { category?: string | null; categories?: string[]; isProprietary?: boolean; customCategory?: string | null },
  activeCategory: string
): boolean {
  if (activeCategory === 'all') return true;
  if (activeCategory === 'proprietary' && project.isProprietary) return true;

  const { selectedIds } = parseProjectServices(project.category, project.customCategory);
  if (selectedIds.includes(activeCategory)) return true;

  if (Array.isArray(project.categories) && project.categories.includes(activeCategory)) {
    return true;
  }
  return false;
}
