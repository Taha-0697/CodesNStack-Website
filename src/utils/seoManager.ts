import type { AppView } from '../components/layout/Navbar';

export interface RouteSeoMeta {
  title: string;
  description: string;
  canonicalPath: string;
  robots?: string;
}

const BASE_URL = 'https://codesnstack.com';

export const ROUTE_SEO_META: Record<AppView, RouteSeoMeta> = {
  website: {
    title: 'CodesNStack | Global Digital Engineering — Custom ERPs, Apps, WordPress, Shopify & Odoo',
    description:
      'Digital engineering partner for the USA, UK, Germany, UAE, Oman, and Pakistan. Custom-coded ERPs, websites, web apps, Android & iOS mobile apps, plus WordPress, Shopify, and Odoo platforms.',
    canonicalPath: '/',
  },
  'case-studies': {
    title: 'Case Studies | CodesNStack Enterprise Engineering Portfolio',
    description:
      'Explore enterprise ERP, cloud migration, logistics, fintech, and AI delivery case studies built by CodesNStack.',
    canonicalPath: '/case-studies',
  },
  'project-case-study': {
    title: 'Project Case Study | CodesNStack',
    description:
      'Deep-dive architecture breakdown, tech stack, and measurable business outcomes from a CodesNStack delivery.',
    canonicalPath: '/case-studies',
  },
  'service-custom-dotnet-erp': {
    title: 'Custom Web & .NET ERP Development | CodesNStack',
    description:
      'Bespoke multi-entity ERP platforms built with .NET Core, React, Next.js, and PostgreSQL/MSSQL for GCC enterprises.',
    canonicalPath: '/services/custom-web-erp',
  },
  'service-odoo-enterprise': {
    title: 'Odoo Enterprise Implementation & Customization | CodesNStack',
    description:
      'End-to-end Odoo ERP customization, accounting/ZATCA localization, migrations, and API integrations.',
    canonicalPath: '/services/odoo-enterprise',
  },
  'service-web-apps': {
    title: 'Custom Web Applications & SaaS Portals | CodesNStack',
    description:
      'High-performance enterprise web applications, B2B portals, and SaaS platforms engineered for reliability.',
    canonicalPath: '/services/custom-web-apps',
  },
  'service-mobile-apps': {
    title: 'Custom iOS & Android Mobile App Development | CodesNStack',
    description:
      'Native Swift, Kotlin, and cross-platform Flutter mobile apps integrated with enterprise backends.',
    canonicalPath: '/services/mobile-apps',
  },
  'service-ai-and-agents': {
    title: 'AI Integrations & Autonomous Business Agents | CodesNStack',
    description:
      'Enterprise LLM workflows, document intelligence, n8n automation, and predictive analytics agents.',
    canonicalPath: '/services/ai-integrations',
  },
  'service-cloud-devops': {
    title: 'Cloud Architecture & 24/7 DevOps Operations | CodesNStack',
    description:
      'AWS, Azure, Kubernetes, Terraform, zero-trust security, and 24/7 Linux server administration.',
    canonicalPath: '/services/cloud-devops',
  },
  'service-erp-modernization': {
    title: 'Legacy ERP Modernization & Cloud Migration | CodesNStack',
    description:
      'Zero-downtime modernization of legacy ERP and monolithic databases into cloud-native architectures.',
    canonicalPath: '/services/erp-modernization',
  },
  admin: {
    title: 'Command Center | CodesNStack',
    description: 'Internal CodesNStack administration and automation portal.',
    canonicalPath: '/admin',
    robots: 'noindex, nofollow',
  },
};

function upsertMeta(attr: 'name' | 'property', key: string, content: string): void {
  let el = document.querySelector(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function upsertCanonical(url: string): void {
  let link = document.querySelector('link[rel="canonical"]');
  if (!link) {
    link = document.createElement('link');
    link.setAttribute('rel', 'canonical');
    document.head.appendChild(link);
  }
  link.setAttribute('href', url);
}

/**
 * Sync document title, meta description, canonical URL, Open Graph, Twitter,
 * and robots directives whenever the active SPA route changes.
 */
export function applyRouteSeo(view: AppView, language: 'en' | 'ar'): void {
  const meta = ROUTE_SEO_META[view] || ROUTE_SEO_META.website;
  const canonicalUrl = `${BASE_URL}${meta.canonicalPath}`;

  document.title = meta.title;
  upsertMeta('name', 'title', meta.title);
  upsertMeta('name', 'description', meta.description);
  upsertMeta('name', 'robots', meta.robots || 'index, follow');
  upsertMeta('property', 'og:title', meta.title);
  upsertMeta('property', 'og:description', meta.description);
  upsertMeta('property', 'og:url', canonicalUrl);
  upsertMeta('property', 'og:locale', language === 'ar' ? 'ar_OM' : 'en_US');
  upsertMeta('property', 'twitter:title', meta.title);
  upsertMeta('property', 'twitter:description', meta.description);
  upsertMeta('property', 'twitter:url', canonicalUrl);
  upsertCanonical(canonicalUrl);
}
