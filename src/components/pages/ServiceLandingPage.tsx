import React from 'react';
import {
  ArrowRight,
  Calculator,
  CheckCircle2,
  Gauge,
  Palette,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
} from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { RelatedServiceCaseStudies } from '../common/RelatedServiceCaseStudies';
import type { ServiceField } from '../../services/b2bSectionsService';

export type DynamicServiceSlug =
  | 'shopify-wordpress'
  | 'ui-ux-design'
  | 'seo-performance'
  | 'qa-security';

interface ServicePillar {
  title: string;
  titleAr: string;
  desc: string;
  descAr: string;
}

interface ServiceDefinition {
  badge: string;
  badgeAr: string;
  headingStart: string;
  headingAccent: string;
  headingEnd: string;
  headingAr: string;
  subtitle: string;
  subtitleAr: string;
  ctaCalc: string;
  ctaCalcAr: string;
  ctaConsult: string;
  ctaConsultAr: string;
  sectionKicker: string;
  sectionTitle: string;
  sectionTitleAr: string;
  pillars: ServicePillar[];
  deliverables: string[];
  accentClass: string;
  icon: React.FC<{ className?: string }>;
  serviceField: ServiceField;
}

const SERVICE_DEFS: Record<DynamicServiceSlug, ServiceDefinition> = {
  'shopify-wordpress': {
    badge: 'E-Commerce & CMS Engineering',
    badgeAr: 'تطوير المتاجر الإلكترونية وإدارة المحتوى',
    headingStart: 'High-Converting ',
    headingAccent: 'Shopify, WordPress & WooCommerce',
    headingEnd: ' Stores.',
    headingAr: 'متاجر Shopify و WordPress و WooCommerce سريعة وعالية التحويل',
    subtitle:
      'Custom storefronts, headless commerce, checkout optimization, ERP inventory sync, and hardened WordPress platforms built for speed, SEO, and global sales across USA, UK, Germany, UAE, Oman & Pakistan.',
    subtitleAr:
      'تصميم وتطوير متاجر إلكترونية مخصصة، ربط المخزون مع أنظمة ERP، تحسين سرعة الدفع والأمان، وتهيئة كاملة لمحركات البحث لزيادة المبيعات.',
    ctaCalc: 'Calculate Store Cost',
    ctaCalcAr: 'احسب تكلفة المتجر',
    ctaConsult: 'Consult Commerce Architect',
    ctaConsultAr: 'استشر مهندس المتاجر',
    sectionKicker: 'Storefront Engineering & Growth',
    sectionTitle: 'Built to Convert Traffic Into Revenue',
    sectionTitleAr: 'ركائز تطوير المتاجر الإلكترونية',
    accentClass: 'text-emerald-600 dark:text-emerald-400',
    icon: ShoppingBag,
    serviceField: 'Custom Web Apps & REST APIs',
    pillars: [
      {
        title: 'Custom Shopify & Checkout Optimization',
        titleAr: 'تخصيص Shopify وتحسين الدفع',
        desc: 'Bespoke themes, Shopify Functions, multi-currency setups, payment gateways (Stripe, Tabby, PayPal), and frictionless checkout flows.',
        descAr: 'قوالب مخصصة، بوابات دفع عالمية وخليجية، وتجربة دفع سريعة ترفع معدل إتمام الطلبات.',
      },
      {
        title: 'Hardened WordPress & WooCommerce',
        titleAr: 'مواقع WordPress و WooCommerce مؤمّنة',
        desc: 'Lightweight custom blocks, clean plugin architecture, Core Web Vitals optimization, daily backups, and OWASP security hardening.',
        descAr: 'بناء خفيف وسريع بدون إضافات زائدة، تحسين سرعة التصفح، نسخ احتياطي يومي وحماية أمنية كاملة.',
      },
      {
        title: 'ERP, CRM & WhatsApp Sync',
        titleAr: 'ربط مباشر مع ERP و CRM والواتساب',
        desc: 'Real-time stock, pricing, order status, and invoice sync between your storefront, Odoo or custom ERP, HubSpot, and WhatsApp notifications.',
        descAr: 'مزامنة فورية للمخزون والفواتير وحالة الطلبات مع نظام Odoo أو أنظمة ERP المخصصة وإشعارات واتساب.',
      },
    ],
    deliverables: [
      'Custom Shopify / Liquid / Headless Storefronts',
      'WordPress & WooCommerce Speed + Security Rescue',
      'Multi-Currency, Tax & Shipping Integration',
      'Odoo / .NET ERP Inventory & Order Sync',
      'Technical SEO Schema & Product Feed Setup',
      'Ongoing Maintenance & Support SLA',
    ],
  },
  'ui-ux-design': {
    badge: 'Product Design & Design Systems',
    badgeAr: 'تصميم واجهات وتجربة المستخدم UI/UX',
    headingStart: 'Conversion-Focused ',
    headingAccent: 'UI/UX Design & Figma Systems',
    headingEnd: ' Users Love.',
    headingAr: 'تصميم UI/UX وأنظمة Figma احترافية ترفع التفاعل والتحويل',
    subtitle:
      'Intuitive web apps, SaaS dashboards, mobile experiences, and bilingual LTR/RTL design systems crafted to eliminate friction, speed up engineering, and elevate your brand.',
    subtitleAr:
      'تصميم تطبيقات الويب والجوال ولوحات التحكم ثنائية اللغة (عربي/إنجليزي) بنظام تصميم موحد يسهل التطوير ويضاعف رضا المستخدمين.',
    ctaCalc: 'Estimate Design Scope',
    ctaCalcAr: 'احسب تكلفة التصميم',
    ctaConsult: 'Book UX Strategy Call',
    ctaConsultAr: 'احجز جلسة تصميم',
    sectionKicker: 'Research, Prototypes & Accessibility',
    sectionTitle: 'Design That Ships Cleanly Into Code',
    sectionTitleAr: 'ركائز تصميم المنتجات الرقمية',
    accentClass: 'text-indigo-600 dark:text-indigo-400',
    icon: Palette,
    serviceField: 'Custom Web Apps & REST APIs',
    pillars: [
      {
        title: 'Interactive Figma Prototypes',
        titleAr: 'نماذج Figma تفاعلية',
        desc: 'Clickable user flows validated before development begins—cutting rework and aligning stakeholders early.',
        descAr: 'نماذج تفاعلية قابلة للاختبار قبل بدء البرمجة لتقليل الأخطاء وتسريع الإطلاق.',
      },
      {
        title: 'Enterprise Design Systems',
        titleAr: 'أنظمة تصميم للمؤسسات',
        desc: 'Reusable tokens, dark/light palettes, accessible typography, and component libraries synced directly with React/Tailwind.',
        descAr: 'مكونات قابلة لإعادة الاستخدام مع دعم الوضع الليلي والنهاري وتوافق كامل مع React و Tailwind.',
      },
      {
        title: 'Bilingual LTR & RTL Craft',
        titleAr: 'تصميم ثنائي اللغة عربي وإنجليزي',
        desc: 'Native English and Arabic layouts designed for GCC and Western markets with responsive mobile-first precision.',
        descAr: 'واجهات عربية وإنجليزية متقنة ومتجاوبة تماماً مع جميع الشاشات وأجهزة الجوال.',
      },
    ],
    deliverables: [
      'UX Discovery, User Journeys & Wireframes',
      'High-Fidelity Web & Mobile UI in Figma',
      'Dark/Light Theme & RTL Design Tokens',
      'Dashboard & Data-Grid Ergonomics',
      'WCAG Contrast & Keyboard Accessibility',
      'Developer Handoff Specs & QA Review',
    ],
  },
  'seo-performance': {
    badge: 'Technical SEO & Core Web Vitals',
    badgeAr: 'تحسين محركات البحث SEO والأداء',
    headingStart: 'Technical ',
    headingAccent: 'SEO, Core Web Vitals & Speed',
    headingEnd: ' Engineering.',
    headingAr: 'تحسين SEO التقني ومؤشرات Core Web Vitals لسرعة وتصدر نتائج البحث',
    subtitle:
      'Engineering-led SEO that wins organic B2B traffic: fast LCP/INP/CLS scores, structured JSON-LD schema, clean sitemaps, crawlability audits, and Google Search Console indexing.',
    subtitleAr:
      'تحسين تقني شامل للمواقع والتطبيقات يضمن سرعة تحميل فائقة، فهرسة صحيحة في Google، وبيانات منظمة JSON-LD لجذب عملاء جاهزين للشراء.',
    ctaCalc: 'Estimate SEO & Speed Audit',
    ctaCalcAr: 'احسب تكلفة تحسين SEO',
    ctaConsult: 'Request Technical SEO Audit',
    ctaConsultAr: 'اطلب تدقيق SEO تقني',
    sectionKicker: 'Search Architecture & Speed',
    sectionTitle: 'Engineered for Rankings & Conversions',
    sectionTitleAr: 'ركائز الأداء وتصدر البحث',
    accentClass: 'text-cyan-600 dark:text-cyan-400',
    icon: Gauge,
    serviceField: 'Custom Web Apps & REST APIs',
    pillars: [
      {
        title: 'Core Web Vitals Optimization',
        titleAr: 'تحسين مؤشرات Core Web Vitals',
        desc: 'Code splitting, lazy loading, image optimization, caching headers, and bundle reduction targeting LCP < 2.5s and low CLS.',
        descAr: 'تقليل حجم الملفات، ضغط الصور، تحسين التخزين المؤقت والوصول إلى سرعة تحميل ممتازة على الجوال وسطح المكتب.',
      },
      {
        title: 'Schema, Canonicals & Indexing',
        titleAr: 'البيانات المنظمة والفهرسة',
        desc: 'Clean Organization/ProfessionalService JSON-LD, exact canonical URLs, automated XML sitemaps, robots.txt, and IndexNow pings.',
        descAr: 'إعداد JSON-LD و Canonical و sitemap.xml و robots.txt لحل مشاكل الفهرسة في Google Search Console.',
      },
      {
        title: 'High-Intent B2B Content & Pages',
        titleAr: 'صفحات خدمات عالية التحويل',
        desc: 'Service landing pages aligned with commercial buyer keywords, internal linking architecture, and measurable conversion tracking.',
        descAr: 'صفحات خدمات موجهة للكلمات المفتاحية التجارية مع ربط داخلي ذكي وتتبع دقيق للتحويلات.',
      },
    ],
    deliverables: [
      'Full Crawlability & Indexing Audit',
      'Core Web Vitals (LCP, INP, CLS) Fixes',
      'JSON-LD Structured Data Implementation',
      'XML Sitemap, Canonical & Robots Optimization',
      'Keyword-Mapped Service Page Architecture',
      'Google Analytics & Search Console Setup',
    ],
  },
  'qa-security': {
    badge: 'Automated QA & Security Hardening',
    badgeAr: 'ضمان الجودة المؤتمت وأمن التطبيقات',
    headingStart: 'Automated ',
    headingAccent: 'Playwright QA & OWASP Security',
    headingEnd: ' Audits.',
    headingAr: 'اختبارات Playwright المؤتمتة وتدقيق الأمان OWASP لحماية أنظمتك',
    subtitle:
      'Protect uptime, customer data, and revenue before every release with automated unit/E2E test suites, API validation, RBAC reviews, and defense-in-depth security hardening.',
    subtitleAr:
      'احمِ بيانات عملائك وموثوقية منصتك قبل كل تحديث عبر اختبارات مؤتمتة شاملة ومراجعات أمنية عميقة وفق معايير OWASP.',
    ctaCalc: 'Estimate QA & Security Scope',
    ctaCalcAr: 'احسب تكلفة الفحص والأمان',
    ctaConsult: 'Schedule Security Review',
    ctaConsultAr: 'احجز مراجعة أمنية',
    sectionKicker: 'Reliability & Defense in Depth',
    sectionTitle: 'Ship Faster Without Breaking Production',
    sectionTitleAr: 'ركائز الجودة والأمان البرمجي',
    accentClass: 'text-amber-600 dark:text-amber-400',
    icon: ShieldCheck,
    serviceField: '24/7 Server Management & Cloud DevOps',
    pillars: [
      {
        title: 'Playwright E2E & Regression Suites',
        titleAr: 'اختبارات Playwright الشاملة',
        desc: 'Automated Chromium/mobile user-journey tests covering auth, checkout, forms, SEO metadata, and role permissions on every PR.',
        descAr: 'اختبار آلي لجميع مسارات المستخدمين والنماذج والصلاحيات مع كل تحديث قبل وصوله للعملاء.',
      },
      {
        title: 'OWASP Top 10 & API Security',
        titleAr: 'فحص OWASP وحماية الـ APIs',
        desc: 'Parameterized query verification, DTO validation, webhook HMAC signatures, CSRF/CORS hardening, and secret-hygiene audits.',
        descAr: 'تدقيق ضد الثغرات الشائعة، التحقق من تواقيع الويب هوك، وحماية الجلسات والمفاتيح السرية.',
      },
      {
        title: 'CI/CD Quality Gates & Monitoring',
        titleAr: 'بوابات الجودة في CI/CD',
        desc: 'GitHub Actions pipelines blocking broken builds, automated lint/type checks, dependency scanning, and backup recovery drills.',
        descAr: 'أنابيب نشر آلي تمنع رفع أي أخطاء إلى الإنتاج مع فحص الحزم وخطط استعادة النسخ الاحتياطية.',
      },
    ],
    deliverables: [
      'Playwright E2E Test Suite (Desktop & Mobile)',
      'Unit & API Integration Test Coverage',
      'OWASP Top 10 Code & Config Audit',
      'RBAC, Auth & Cookie Security Hardening',
      'CI/CD Automated Lint, Type & Build Gates',
      'Actionable Remediation Report & Retest',
    ],
  },
};

interface ServiceLandingPageProps {
  slug: DynamicServiceSlug;
  onOpenQuote: (serviceName: string) => void;
  onNavigateToEstimator: () => void;
}

export const ServiceLandingPage: React.FC<ServiceLandingPageProps> = ({
  slug,
  onOpenQuote,
  onNavigateToEstimator,
}) => {
  const { language } = useLanguage();
  const isAr = language === 'ar';
  const def = SERVICE_DEFS[slug];
  const BadgeIcon = def.icon;

  return (
    <div className="pt-24 pb-20 overflow-hidden">
      <section className="relative py-16 sm:py-24 border-b border-slate-200/80 dark:border-slate-800/80 section-surface-1">
        <div className="absolute top-0 right-1/4 w-96 h-96 bg-indigo-500/10 dark:bg-cyan-500/15 rounded-full blur-3xl pointer-events-none" />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-indigo-50 dark:bg-slate-900 border border-indigo-200 dark:border-cyan-500/30 text-xs font-semibold text-indigo-700 dark:text-cyan-400 mb-6 shadow-xs">
            <BadgeIcon className="w-3.5 h-3.5" />
            <span>{isAr ? def.badgeAr : def.badge}</span>
          </div>

          <h1 className="text-4xl sm:text-6xl font-black text-slate-900 dark:text-white tracking-tight leading-tight max-w-4xl mb-6 font-heading">
            {isAr ? (
              def.headingAr
            ) : (
              <>
                {def.headingStart}
                <span className="text-gradient-cyan">{def.headingAccent}</span>
                {def.headingEnd}
              </>
            )}
          </h1>

          <p className="text-slate-600 dark:text-slate-300 text-lg sm:text-xl max-w-3xl leading-relaxed mb-8">
            {isAr ? def.subtitleAr : def.subtitle}
          </p>

          <div className="flex flex-wrap items-center gap-4">
            <button
              onClick={onNavigateToEstimator}
              className="px-6 py-3.5 rounded-xl btn-primary-cta text-white font-extrabold text-sm tracking-wide flex items-center gap-2 cursor-pointer"
            >
              <Calculator className="w-4 h-4" />
              <span>{isAr ? def.ctaCalcAr : def.ctaCalc}</span>
            </button>
            <button
              onClick={() => onOpenQuote(def.badge)}
              className="px-6 py-3.5 rounded-xl btn-secondary-outline text-sm font-bold flex items-center gap-2 cursor-pointer"
            >
              <span>{isAr ? def.ctaConsultAr : def.ctaConsult}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </section>

      <section className="py-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 section-surface-2">
        <div className="text-center max-w-3xl mx-auto mb-14">
          <span className={`text-xs font-mono font-bold uppercase tracking-wider ${def.accentClass}`}>
            {def.sectionKicker}
          </span>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white mt-2 font-heading">
            {isAr ? def.sectionTitleAr : def.sectionTitle}
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-14">
          {def.pillars.map((pillar, idx) => (
            <div
              key={idx}
              className="p-8 rounded-2xl bg-white dark:bg-[#0E1526] border border-slate-200 dark:border-slate-800/80 hover:border-indigo-500/40 transition-all shadow-xs"
            >
              <div className="w-11 h-11 rounded-xl bg-indigo-50 dark:bg-slate-800 border border-indigo-200 dark:border-cyan-500/30 flex items-center justify-center text-indigo-600 dark:text-cyan-400 mb-5">
                <Sparkles className="w-5 h-5" />
              </div>
              <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-3 font-heading">
                {isAr ? pillar.titleAr : pillar.title}
              </h3>
              <p className="text-slate-600 dark:text-slate-400 text-sm leading-relaxed">
                {isAr ? pillar.descAr : pillar.desc}
              </p>
            </div>
          ))}
        </div>

        <div className="rounded-2xl p-8 bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800">
          <h3 className="text-lg font-extrabold text-slate-900 dark:text-white mb-5">
            {isAr ? 'أبرز المخرجات الهندسية' : 'Key Engineering Deliverables'}
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {def.deliverables.map((item) => (
              <div key={item} className="flex items-center gap-2.5 text-sm text-slate-700 dark:text-slate-300">
                <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                <span>{item}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <RelatedServiceCaseStudies serviceField={def.serviceField} onOpenQuote={() => onOpenQuote(def.badge)} />
    </div>
  );
};
