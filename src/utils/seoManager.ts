import type { AppView } from '../components/layout/Navbar';

export interface RouteSeoMeta {
  title: string;
  description: string;
  keywords: string;
  canonicalPath: string;
  robots?: string;
}

const BASE_URL = 'https://codesnstack.com';

export const ROUTE_SEO_META: Record<AppView, RouteSeoMeta> = {
  website: {
    title: 'CodesNStack | Global Digital Engineering — Custom ERPs, Apps, WordPress, Shopify & Odoo',
    description:
      'Digital engineering partner for USA, UK, Germany, UAE, Oman & Pakistan. Custom ERPs, web and mobile apps, WordPress, Shopify & Odoo.',
    keywords:
      'CodesNStack, custom ERP development, Odoo ERP partner, web app development, mobile app development, iOS Android Flutter, Shopify WordPress agency, AI chatbot integration, USA, UK, Germany, UAE, Oman, Pakistan',
    canonicalPath: '/',
  },
  'case-studies': {
    title: 'Case Studies | CodesNStack Enterprise Engineering Portfolio',
    description:
      'Explore enterprise ERP, cloud migration, logistics, fintech, and AI delivery case studies built by CodesNStack.',
    keywords:
      'ERP case studies, enterprise software portfolio, Odoo implementation examples, cloud migration case study, AI automation projects, CodesNStack',
    canonicalPath: '/case-studies',
  },
  'project-case-study': {
    title: 'Project Case Study | CodesNStack',
    description:
      'Deep-dive architecture breakdown, tech stack, and measurable business outcomes from a CodesNStack delivery.',
    keywords:
      'software architecture case study, system design breakdown, enterprise delivery, CodesNStack portfolio',
    canonicalPath: '/case-studies',
  },
  'service-custom-dotnet-erp': {
    title: 'Custom Web & .NET ERP Development | CodesNStack',
    description:
      'Bespoke multi-entity ERP platforms built with .NET Core, React, Next.js, and PostgreSQL/MSSQL for GCC enterprises.',
    keywords:
      'custom ERP development, .NET Core ERP, enterprise ERP GCC, UAE Oman ERP solutions, multi-branch ERP software, React Next.js ERP',
    canonicalPath: '/services/custom-web-erp',
  },
  'service-odoo-enterprise': {
    title: 'Odoo Enterprise Implementation & Customization | CodesNStack',
    description:
      'End-to-end Odoo ERP customization, accounting/ZATCA localization, migrations, and API integrations.',
    keywords:
      'Odoo ERP implementation, Odoo customization, Odoo partner UAE Oman, Odoo ZATCA accounting, Odoo migration services, Odoo API integration',
    canonicalPath: '/services/odoo-enterprise',
  },
  'service-web-apps': {
    title: 'Custom Web Applications & SaaS Portals | CodesNStack',
    description:
      'High-performance enterprise web applications, B2B portals, and SaaS platforms engineered for reliability.',
    keywords:
      'custom web app development, SaaS platform engineering, React Next.js development, PHP Laravel web apps, B2B client portals, USA UK Germany',
    canonicalPath: '/services/custom-web-apps',
  },
  'service-mobile-apps': {
    title: 'Custom iOS & Android Mobile App Development | CodesNStack',
    description:
      'Native Swift, Kotlin, and cross-platform Flutter mobile apps integrated with enterprise backends.',
    keywords:
      'mobile app development, Android Kotlin apps, iOS Swift apps, Flutter cross-platform development, enterprise mobile apps UAE Oman USA UK',
    canonicalPath: '/services/mobile-apps',
  },
  'service-ai-and-agents': {
    title: 'AI Integrations & Autonomous Business Agents | CodesNStack',
    description:
      'Enterprise LLM workflows, document intelligence, n8n automation, and predictive analytics agents.',
    keywords:
      'AI chatbot integration, LLM business agents, RAG knowledge base, n8n workflow automation, WhatsApp AI assistant, enterprise AI solutions',
    canonicalPath: '/services/ai-integrations',
  },
  'service-cloud-devops': {
    title: 'Cloud Architecture & 24/7 DevOps Operations | CodesNStack',
    description:
      'AWS, Azure, Kubernetes, Terraform, zero-trust security, and 24/7 Linux server administration.',
    keywords:
      'cloud architecture AWS Azure, DevOps CI/CD services, server management, zero-trust security, OWASP audits, Vercel hosting optimization',
    canonicalPath: '/services/cloud-devops',
  },
  'service-erp-modernization': {
    title: 'Legacy ERP Modernization & Cloud Migration | CodesNStack',
    description:
      'Zero-downtime modernization of legacy ERP and monolithic databases into cloud-native architectures.',
    keywords:
      'legacy ERP modernization, zero-downtime cloud migration, database migration PostgreSQL MSSQL, monolithic to microservices, ERP upgrade',
    canonicalPath: '/services/erp-modernization',
  },
  'service-shopify-wordpress': {
    title: 'Shopify, WordPress & WooCommerce Development | CodesNStack',
    description:
      'High-converting Shopify storefronts, custom WordPress & WooCommerce websites, checkout optimization, and ERP inventory sync.',
    keywords:
      'Shopify development agency, WordPress development services, WooCommerce customization, e-commerce ERP sync, Stripe payment integration, USA UK Germany UAE Oman',
    canonicalPath: '/services/shopify-wordpress-ecommerce',
  },
  'service-ui-ux-design': {
    title: 'UI/UX Design, Figma Prototypes & Design Systems | CodesNStack',
    description:
      'Conversion-focused web and mobile UI/UX design, interactive Figma prototypes, bilingual LTR/RTL design systems, and WCAG accessibility.',
    keywords:
      'UI UX design services, Figma prototyping, enterprise design system, bilingual Arabic English UI, SaaS dashboard design, mobile app UX',
    canonicalPath: '/services/ui-ux-design',
  },
  'service-seo-performance': {
    title: 'Technical SEO, Core Web Vitals & Speed Optimization | CodesNStack',
    description:
      'Engineering-led technical SEO, Core Web Vitals (LCP, INP, CLS), JSON-LD schema, XML sitemaps, and Google Search Console indexing.',
    keywords:
      'technical SEO services, Core Web Vitals optimization, LCP INP CLS fixes, JSON-LD schema markup, Google indexing optimization, B2B SEO agency',
    canonicalPath: '/services/seo-performance',
  },
  'service-qa-security': {
    title: 'Automated QA, Playwright Testing & OWASP Security Audits | CodesNStack',
    description:
      'Automated Playwright E2E and unit testing suites, OWASP Top 10 security reviews, RBAC/API hardening, and CI/CD quality gates.',
    keywords:
      'Playwright E2E testing, automated QA services, OWASP security audit, web app penetration review, RBAC security hardening, CI CD quality gates',
    canonicalPath: '/services/qa-security-audits',
  },
  'privacy-policy': {
    title: 'Privacy Policy | CodesNStack',
    description:
      'Privacy Policy and data deletion instructions for CodesNStack software engineering, live chat, email, WhatsApp Business, and Meta integrations.',
    keywords:
      'CodesNStack privacy policy, data protection, GDPR, WhatsApp Business privacy, data deletion request',
    canonicalPath: '/privacy-policy',
  },
  terms: {
    title: 'Terms & Conditions | CodesNStack',
    description:
      'Terms & Conditions governing CodesNStack software engineering, custom ERP, Odoo, web/mobile apps, AI automation, and consulting engagements.',
    keywords:
      'CodesNStack terms and conditions, software development terms, IP ownership, service agreement',
    canonicalPath: '/terms-and-conditions',
  },
  'data-deletion': {
    title: 'User Data Deletion | CodesNStack',
    description:
      'Instructions to request permanent deletion of user data collected by CodesNStack and its Meta/WhatsApp integrations.',
    keywords: 'CodesNStack data deletion, Meta data deletion request',
    canonicalPath: '/data-deletion',
    robots: 'noindex, nofollow',
  },
  blog: {
    title: 'Tech & Software Engineering Blogs | CodesNStack',
    description:
      'Explore AI-researched guides on custom ERPs, Odoo, web & mobile apps, AI agents, cloud DevOps, e-commerce, and technical SEO.',
    keywords: 'software engineering blog, custom ERP guide, Odoo tips, AI automation blog, technical SEO, CodesNStack',
    canonicalPath: '/blog/',
  },
  admin: {
    title: 'Command Center | CodesNStack',
    description: 'Internal CodesNStack administration and automation portal.',
    keywords: 'CodesNStack admin',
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
  upsertMeta('name', 'keywords', meta.keywords);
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
