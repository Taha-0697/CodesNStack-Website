import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  FileText,
  Printer,
  Layers,
  Smartphone,
  Bot,
  Globe,
  ShieldCheck,
  Database,
  Code2,
  CheckCircle2,
  ArrowRight,
  Sparkles,
} from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { BrochureCardSkeleton } from '../common/Skeleton';
import { FacebookIcon, InstagramIcon, LinkedInIcon, WhatsAppIcon } from '../common/SocialIcons';

interface BrochureFlyerItem {
  id: string;
  iconKey: string;
  accent: string;
  badge: { en: string; ar: string };
  title: { en: string; ar: string };
  subtitle: { en: string; ar: string };
  points: { en: string[]; ar: string[] };
  eyebrow?: { en: string; ar: string };
  highlights?: { en: string[]; ar: string[] };
  roadmap?: Array<{ n: string; t: { en: string; ar: string }; d: { en: string; ar: string } }>;
  tags?: string[];
  hashtags?: string[];
  category?: string;
  displayOrder?: number;
}

interface BrochureFlyersSectionProps {
  onOpenConsultation?: () => void;
}

function renderFlyerIcon(iconKey: string, className = 'w-5 h-5') {
  switch (iconKey) {
    case 'smartphone':
      return <Smartphone className={className} />;
    case 'bot':
      return <Bot className={className} />;
    case 'globe':
      return <Globe className={className} />;
    case 'shield':
      return <ShieldCheck className={className} />;
    case 'database':
      return <Database className={className} />;
    case 'code':
      return <Code2 className={className} />;
    default:
      return <Layers className={className} />;
  }
}

function extractDynamicTerms(flyer: BrochureFlyerItem): string[] {
  const haystack = [
    flyer.title?.en || '',
    flyer.subtitle?.en || '',
    ...(flyer.points?.en || []),
    flyer.category || '',
  ].join(' ');

  const knownTerms = [
    'Custom ERP',
    'Odoo',
    'Odoo ERP',
    '.NET Core',
    'MVC',
    'React.js',
    'Next.js',
    'JavaScript',
    'PHP',
    'Laravel',
    'Android',
    'Kotlin',
    'iOS',
    'Swift',
    'Flutter',
    'WordPress',
    'Shopify',
    'WooCommerce',
    'SaaS',
    'AI Chatbots',
    'LLMs',
    'LLM',
    'RAG',
    'n8n',
    'CI/CD',
    'DevOps',
    'Cloud',
    'PostgreSQL',
    'MSSQL',
    'APIs',
    'UX',
    'SEO',
    'RBAC',
    'Security',
    'Playwright',
    'Automation',
  ];

  const found: string[] = [];
  for (const term of knownTerms) {
    const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    if (new RegExp(`(^|[^a-zA-Z0-9])${escaped}([^a-zA-Z0-9]|$)`, 'i').test(haystack)) {
      found.push(term);
    }
  }
  return Array.from(new Set(found));
}

function toHashtag(label: string): string {
  const cleaned = label.replace(/[^a-zA-Z0-9]+/g, '');
  return cleaned ? `#${cleaned}` : '';
}

function getFlyerThemeIndex(flyer: BrochureFlyerItem, fallbackIdx: number): number {
  if (typeof flyer.displayOrder === 'number' && flyer.displayOrder > 0) {
    return (flyer.displayOrder - 1) % 4;
  }
  const hash = Array.from(String(flyer.id || fallbackIdx)).reduce(
    (sum, ch) => sum + ch.charCodeAt(0),
    0
  );
  return hash % 4;
}

function getFlyerPrintMeta(flyer: BrochureFlyerItem, language: 'en' | 'ar') {
  // Match primarily on title + meaningful category so generic words in points (e.g. "cloud") never hijack another flyer
  const titleKey = String(flyer.title?.en || '').toLowerCase();
  const cat = String(flyer.category || '').toLowerCase();
  const meaningfulCat = /^daily-\d+$/.test(cat) ? '' : cat;
  const key = `${titleKey} ${meaningfulCat}`.trim();

  const dynamicTerms = extractDynamicTerms(flyer);
  const customTags = Array.isArray(flyer.tags) && flyer.tags.length > 0 ? flyer.tags : null;
  const customHighlights =
    flyer.highlights?.[language]?.length ? flyer.highlights[language] : null;
  const customRoadmap =
    Array.isArray(flyer.roadmap) && flyer.roadmap.length > 0
      ? flyer.roadmap.map((r) => ({ n: r.n, t: r.t[language], d: r.d[language] }))
      : null;

  const finalize = (defaults: {
    eyebrow: string;
    deliverablesHeading: string;
    whyHeading: string;
    highlights: string[];
    roadmap: Array<{ n: string; t: string; d: string }>;
    tags: string[];
    extraTag: string;
  }) => {
    const tags = customTags || defaults.tags;
    return {
      eyebrow: flyer.eyebrow?.[language] || defaults.eyebrow,
      deliverablesHeading: defaults.deliverablesHeading,
      whyHeading: defaults.whyHeading,
      highlights: customHighlights || defaults.highlights,
      roadmap: customRoadmap || defaults.roadmap,
      tags,
      hashtags:
        Array.isArray(flyer.hashtags) && flyer.hashtags.length > 0
          ? flyer.hashtags
          : Array.from(new Set([...tags.slice(0, 5).map(toHashtag), defaults.extraTag, '#CodesNStack'])).filter(Boolean),
    };
  };

  if (key.includes('erp') || key.includes('odoo') || key.includes('saas') || key.includes('inventory')) {
    const tags = Array.from(new Set([...dynamicTerms, 'Custom ERP', 'Odoo ERP', '.NET Core MVC', 'React.js', 'Next.js', 'PostgreSQL', 'RBAC Security'])).slice(0, 8);
    return finalize({
      eyebrow: language === 'ar' ? 'استشارة أنظمة ERP ومنصات SaaS' : 'ENTERPRISE ERP & SAAS CONSULTATION',
      deliverablesHeading: language === 'ar' ? 'مخرجات نظام ERP والمنصة' : 'ERP & SaaS Scope Included',
      whyHeading: language === 'ar' ? 'لماذا CodesNStack لأنظمة ERP؟' : 'Why Choose Us for ERP & SaaS',
      highlights: language === 'ar'
        ? ['تكامل المخزون والمالية والموارد البشرية', 'تخصيص كامل لوحدات Odoo و .NET Core', 'تقارير فورية وصلاحيات متعددة الفروع', 'ملكية كاملة للبيانات والكود المصدري']
        : ['Unified inventory, finance & HR workflows', 'Custom Odoo & .NET Core module builds', 'Real-time multi-branch analytics & RBAC', 'Full source code & business IP ownership'],
      roadmap: [
        { n: '01', t: language === 'ar' ? 'تحليل العمليات' : 'Workflow Audit', d: language === 'ar' ? 'رسم خرائط الفروع والأنظمة الحالية' : 'Map branches, bottlenecks & KPIs' },
        { n: '02', t: language === 'ar' ? 'تخصيص وبناء' : 'ERP Build & Sync', d: language === 'ar' ? 'تكامل APIs وترحيل البيانات بأمان' : 'API links & zero-loss data migration' },
        { n: '03', t: language === 'ar' ? 'تدريب وإطلاق' : 'Rollout & Support', d: language === 'ar' ? 'دعم فني وتطوير مستمر للفرق' : 'Team onboarding & ongoing care' },
      ],
      tags,
      extraTag: '#DigitalTransformation',
    });
  }

  if (key.includes('mobile') || key.includes('android') || key.includes('ios') || key.includes('flutter') || key.includes('kotlin') || key.includes('swift')) {
    const tags = Array.from(new Set([...dynamicTerms, 'Android Kotlin', 'iOS Swift', 'Flutter', 'REST APIs', 'Push Alerts', 'Offline Sync', 'App Store QA'])).slice(0, 8);
    return finalize({
      eyebrow: language === 'ar' ? 'تطوير تطبيقات الويب والجوال' : 'MOBILE APP PRODUCT ENGINEERING',
      deliverablesHeading: language === 'ar' ? 'مخرجات تطبيقات الجوال' : 'Mobile App Deliverables',
      whyHeading: language === 'ar' ? 'لماذا CodesNStack لتطبيقاتك؟' : 'Why Build Your App With Us',
      highlights: language === 'ar'
        ? ['تطبيقات أصيلة لـ Android و iOS و Flutter', 'أداء سريع وتصميم واجهات عالية التحويل', 'ربط كامل مع بوابات الدفع والإشعارات', 'رفع وإدارة التطبيقات على المتاجر الرسمية']
        : ['Native Kotlin, Swift & cross-platform Flutter', 'Smooth 60fps UX & responsive screen flows', 'Payments, push alerts & offline sync', 'App Store & Play Store launch handling'],
      roadmap: [
        { n: '01', t: language === 'ar' ? 'تصميم النماذج' : 'UX & Prototype', d: language === 'ar' ? 'مخططات تفاعلية وتجربة مستخدم واضحة' : 'Interactive Figma flows & screens' },
        { n: '02', t: language === 'ar' ? 'برمجة أسبوعية' : 'Sprint Builds', d: language === 'ar' ? 'نسخ تجريبية أسبوعية مع اختبار QA' : 'Weekly test builds & device QA' },
        { n: '03', t: language === 'ar' ? 'نشر وتطوير' : 'Store Launch', d: language === 'ar' ? 'نشر ومتابعة أداء وتحسينات مستمرة' : 'Store approval & release growth' },
      ],
      tags,
      extraTag: '#MobileApps',
    });
  }

  if (key.includes('wordpress') || key.includes('shopify') || key.includes('woocommerce') || key.includes('e-commerce') || key.includes('ecommerce') || key.includes('cms')) {
    const tags = Array.from(new Set([...dynamicTerms, 'Shopify', 'WordPress', 'WooCommerce', 'Technical SEO', 'JSON-LD Schema', 'Stripe / PayPal', 'Speed Tuning'])).slice(0, 8);
    return finalize({
      eyebrow: language === 'ar' ? 'المتاجر الإلكترونية والمنصات السريعة' : 'E-COMMERCE, CMS & GROWTH ACCELERATION',
      deliverablesHeading: language === 'ar' ? 'مخرجات المتجر والمنصة' : 'E-Commerce & CMS Scope',
      whyHeading: language === 'ar' ? 'لماذا CodesNStack لمتجرك؟' : 'Why Grow Your Store With Us',
      highlights: language === 'ar'
        ? ['متاجر Shopify و WordPress محسّنة للمبيعات', 'تحسين سرعة الصفحات ومعايير Core Web Vitals', 'ربط بوابات الدفع والشحن وتحليلات الأداء', 'تهيئة SEO تقني للظهور في الصفحة الأولى']
        : ['Custom Shopify & WordPress high-speed builds', 'Core Web Vitals & checkout friction fixes', 'Payment gateways, shipping & CRM sync', 'Technical SEO & structured schema setup'],
      roadmap: [
        { n: '01', t: language === 'ar' ? 'مراجعة المتجر' : 'Store Audit', d: language === 'ar' ? 'تحليل السرعة وتجربة الشراء والـ SEO' : 'Audit speed, checkout & SEO' },
        { n: '02', t: language === 'ar' ? 'بناء وتخصيص' : 'Theme & Setup', d: language === 'ar' ? 'تخصيص التصميم وربط الدفع والشحن' : 'Custom theme, payments & tracking' },
        { n: '03', t: language === 'ar' ? 'نمو وتحويلات' : 'Scale Revenue', d: language === 'ar' ? 'تحسين التحويلات ودعم فني مستمر' : 'CRO tuning & ongoing site care' },
      ],
      tags,
      extraTag: '#EcommerceGrowth',
    });
  }

  if (key.includes('devops') || key.includes('ci/cd') || key.includes('server') || key.includes('security') || key.includes('owasp') || (key.includes('cloud') && !key.includes('chatbot') && !key.includes('llm'))) {
    const tags = Array.from(new Set([...dynamicTerms, 'AWS / Azure', 'Vercel', 'CI/CD', 'Docker', 'Zero-Trust', 'OWASP Audits', 'Backups', 'Monitoring'])).slice(0, 8);
    return finalize({
      eyebrow: language === 'ar' ? 'البنية السحابية والأمان و DevOps' : 'CLOUD ARCHITECTURE, DEVOPS & SECURITY',
      deliverablesHeading: language === 'ar' ? 'مخرجات السحابة والأمان' : 'Cloud & Security Deliverables',
      whyHeading: language === 'ar' ? 'لماذا CodesNStack لبنيتك السحابية؟' : 'Why Trust Us With Your Infra',
      highlights: language === 'ar'
        ? ['خطوط نشر CI/CD آمنة ودون توقف', 'مراجعة ثغرات OWASP وصلاحيات RBAC', 'مراقبة أداء الخوادم والنسخ الاحتياطي التلقائي', 'تحسين تكاليف الاستضافة السحابية']
        : ['Zero-downtime CI/CD deployment pipelines', 'OWASP security reviews & strict RBAC', '24/7 uptime monitoring & auto backups', 'Cloud cost & latency optimization'],
      roadmap: [
        { n: '01', t: language === 'ar' ? 'تدقيق البنية' : 'Infra Audit', d: language === 'ar' ? 'فحص الأمان والأداء والتكاليف' : 'Security, SLA & cost baseline' },
        { n: '02', t: language === 'ar' ? 'تحصين وأتمتة' : 'Harden & CI/CD', d: language === 'ar' ? 'إعداد الخوادم والنشر الآلي الآمن' : 'Pipelines, WAF & encrypted secrets' },
        { n: '03', t: language === 'ar' ? 'مراقبة مستمرة' : 'Monitor & Scale', d: language === 'ar' ? 'تنبيهات فورية وخطط تعافي' : 'Alerts, scaling & DR readiness' },
      ],
      tags,
      extraTag: '#CloudDevOps',
    });
  }

  if (key.includes('ai') || key.includes('llm') || key.includes('chatbot') || key.includes('n8n') || key.includes('rag') || key.includes('automation')) {
    const tags = Array.from(new Set([...dynamicTerms, 'AI Chatbots', 'LLM Agents', 'RAG Search', 'n8n Automation', 'WhatsApp API', 'CRM Sync', 'Guardrails'])).slice(0, 8);
    return finalize({
      eyebrow: language === 'ar' ? 'الذكاء الاصطناعي وأتمتة الأعمال' : 'AI AGENTS & WORKFLOW AUTOMATION',
      deliverablesHeading: language === 'ar' ? 'مخرجات الذكاء الاصطناعي والأتمتة' : 'AI & Automation Capabilities',
      whyHeading: language === 'ar' ? 'لماذا CodesNStack للأتمتة الذكية؟' : 'Why Automate With CodesNStack',
      highlights: language === 'ar'
        ? ['مساعدون أذكياء لخدمة العملاء وتأهيل المبيعات', 'أتمتة n8n للـ CRM و WhatsApp والبريد', 'بحث معرفي RAG مرتبط ببيانات شركتك', 'ضوابط أمان دقيقة وتحويل فوري لفريقك']
        : ['24/7 AI chatbots & lead qualification', 'n8n automation for CRM, email & WhatsApp', 'Private RAG knowledge-base integration', 'Safe guardrails with human handoff'],
      roadmap: [
        { n: '01', t: language === 'ar' ? 'دراسة الأتمتة' : 'Use-Case Map', d: language === 'ar' ? 'تحديد العمليات ذات العائد الأعلى' : 'Pinpoint high-ROI automation wins' },
        { n: '02', t: language === 'ar' ? 'دمج النماذج' : 'Agent & n8n Build', d: language === 'ar' ? 'ربط الأدوات واختبار دقة الردود' : 'Connect LLMs, APIs & guardrails' },
        { n: '03', t: language === 'ar' ? 'تحسين مستمر' : 'Tune & Scale', d: language === 'ar' ? 'تحليل الأداء وخفض زمن الاستجابة' : 'Monitor accuracy, latency & cost' },
      ],
      tags,
      extraTag: '#AIAutomation',
    });
  }

  const tags = Array.from(new Set([...dynamicTerms, 'React.js', 'Next.js', '.NET Core', 'PHP / Laravel', 'UI/UX', 'REST APIs', 'Technical SEO'])).slice(0, 8);
  return finalize({
    eyebrow: language === 'ar' ? 'هندسة منصات الويب والمنتجات الرقمية' : 'CUSTOM WEB & DIGITAL PRODUCT ENGINEERING',
    deliverablesHeading: language === 'ar' ? 'مخرجات المشروع الأساسية' : 'Project Scope & Deliverables',
    whyHeading: language === 'ar' ? 'لماذا CodesNStack لمشروعك؟' : 'Why Partner With CodesNStack',
    highlights: language === 'ar'
      ? ['تصميم واجهات سريعة ومتجاوبة بالكامل', 'هندسة نظيفة وقابلة للتوسع المستقبلي', 'تهيئة SEO تقني وأداء عالٍ على الجوال', 'اختبارات جودة شاملة قبل كل إطلاق']
      : ['Fast, responsive & accessible UI/UX', 'Clean, maintainable scalable architecture', 'Technical SEO & Core Web Vitals baked in', 'Automated QA testing before every release'],
    roadmap: [
      { n: '01', t: language === 'ar' ? 'تخطيط ومعمارية' : 'Discovery & UX', d: language === 'ar' ? 'تحديد الأهداف وخارطة التنفيذ' : 'Goals, wireframes & clear scope' },
      { n: '02', t: language === 'ar' ? 'تطوير أسبوعي' : 'Agile Delivery', d: language === 'ar' ? 'عروض أسبوعية واختبارات جودة' : 'Weekly demos & automated QA' },
      { n: '03', t: language === 'ar' ? 'إطلاق ودعم' : 'Launch & Growth', d: language === 'ar' ? 'مراقبة الأداء وتحسين التحويلات' : 'Monitoring, SEO & feature scale' },
    ],
    tags,
    extraTag: '#WebEngineering',
  });
}

export const BrochureFlyersSection: React.FC<BrochureFlyersSectionProps> = ({
  onOpenConsultation,
}) => {
  const { language } = useLanguage();
  const [flyers, setFlyers] = useState<BrochureFlyerItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [printTargetId, setPrintTargetId] = useState<string | null>(null);
  const year = new Date().getFullYear();

  useEffect(() => {
    let cancelled = false;
    fetch('/api/b2b/brochures')
      .then((res) => (res.ok ? res.json() : []))
      .then((data) => {
        if (!cancelled && Array.isArray(data)) {
          setFlyers(data);
        }
      })
      .catch(() => {
        if (!cancelled) setFlyers([]);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const handleAfterPrint = () => {
      document.body.classList.remove('brochure-printing');
      setPrintTargetId(null);
    };
    window.addEventListener('afterprint', handleAfterPrint);
    return () => {
      window.removeEventListener('afterprint', handleAfterPrint);
      document.body.classList.remove('brochure-printing');
    };
  }, []);

  const handleConsultClick = () => {
    const contactEl = document.getElementById('contact');
    if (contactEl) {
      contactEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }
    onOpenConsultation?.();
  };

  const handlePrintSingle = (id: string) => {
    setPrintTargetId(id);
    document.body.classList.add('brochure-printing');
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        window.print();
      });
    });
  };

  const handlePrintAll = () => {
    setPrintTargetId(null);
    document.body.classList.add('brochure-printing');
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        window.print();
      });
    });
  };

  const printableFlyers = printTargetId
    ? flyers.filter((f) => f.id === printTargetId)
    : flyers;

  return (
    <section
      id="brochure"
      className="py-14 sm:py-20 section-surface-1 border-y border-slate-200/70 dark:border-slate-800/70 transition-colors"
    >
      {/* Screen Layout */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10 print:hidden">
        {/* Header */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="space-y-2.5 min-w-0">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-50 dark:bg-sky-500/10 border border-indigo-200 dark:border-sky-500/30 text-[11px] font-mono font-bold text-indigo-700 dark:text-sky-300">
              <FileText className="w-3.5 h-3.5" />
              <span>
                {language === 'ar'
                  ? 'كتيب الشركة ومنشورات الاستشارات'
                  : 'Company Brochure & Consultation Flyers'}
              </span>
            </div>
            <h2 className="text-xl sm:text-2xl lg:text-3xl xl:text-[2.1rem] font-black text-slate-900 dark:text-white tracking-tight lg:whitespace-nowrap">
              {language === 'ar'
                ? 'استشارات برمجية وحلول رقمية متكاملة في لمحة'
                : 'Digital Consultation Brochure & Service Flyers'}
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 max-w-2xl">
              {language === 'ar'
                ? 'استشارات رقمية ومنشورات خدمات مصممة لصنّاع القرار في الولايات المتحدة وبريطانيا وألمانيا والإمارات وعُمان وباكستان — اطبع أي منشور مباشرة.'
                : 'Service guides and consultation flyers tailored for decision-makers across the USA, UK, Germany, UAE, Oman & Pakistan. Print or save any flyer as a crisp PDF.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              disabled={flyers.length === 0}
              onClick={handlePrintAll}
              className="btn-secondary-outline px-4 py-2.5 rounded-xl text-xs font-bold inline-flex items-center gap-2 cursor-pointer disabled:opacity-50"
            >
              <Printer className="w-4 h-4" />
              <span>{language === 'ar' ? 'طباعة / حفظ PDF' : 'Print / Save PDF Brochure'}</span>
            </button>
            <button
              type="button"
              onClick={handleConsultClick}
              className="btn-primary-cta px-4 py-2.5 rounded-xl text-xs font-bold inline-flex items-center gap-2 cursor-pointer"
            >
              <Sparkles className="w-4 h-4" />
              <span>{language === 'ar' ? 'احجز استشارة' : 'Book Consultation'}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Loading Skeleton */}
        {loading && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {[0, 1, 2, 3].map((i) => (
              <BrochureCardSkeleton key={i} />
            ))}
          </div>
        )}

        {/* Empty State */}
        {!loading && flyers.length === 0 && (
          <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 p-10 text-center space-y-2 bg-white/60 dark:bg-slate-900/40">
            <p className="text-sm font-bold text-slate-700 dark:text-slate-200">
              {language === 'ar'
                ? 'منشورات الخدمات الجديدة قيد التجهيز — تواصل معنا للحصول على ملف الشركة الكامل.'
                : 'Our latest service brochures are being prepared — reach out for our complete company profile.'}
            </p>
            <button
              type="button"
              onClick={handleConsultClick}
              className="btn-primary-cta px-4 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <span>{language === 'ar' ? 'تواصل معنا مباشرة' : 'Start a Consultation'}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Dynamic DB-Driven AI Flyer Cards */}
        {!loading && flyers.length > 0 && (
          <div className="perspective-stage grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {flyers.map((flyer, idx) => {
              const barGradients = [
                'from-indigo-500 via-blue-500 to-cyan-400',
                'from-emerald-500 via-teal-400 to-cyan-400',
                'from-violet-500 via-fuchsia-500 to-pink-400',
                'from-amber-500 via-orange-500 to-rose-400',
              ];
              const barGrad = barGradients[idx % barGradients.length];
              return (
                <article
                  key={flyer.id}
                  className={`group relative overflow-hidden card-3d animate-reveal-up rounded-2xl bg-gradient-to-br ${flyer.accent} bg-white dark:bg-[#0B1221] border border-slate-200/90 dark:border-white/10 shadow-md hover:shadow-2xl hover:shadow-indigo-500/20 dark:hover:shadow-cyan-500/20 hover:-translate-y-2 transition-all duration-300 flex flex-col justify-between`}
                  style={{ animationDelay: `${idx * 90}ms` }}
                >
                  {/* Luminous Gradient Top Accent Bar */}
                  <div className={`h-1.5 w-full bg-gradient-to-r ${barGrad}`} />

                  {/* Subtle CodesNStack Background Watermark */}
                  <div className="pointer-events-none select-none absolute -bottom-5 -right-4 opacity-[0.06] dark:opacity-[0.09] rotate-[-18deg] font-black text-3xl tracking-tight text-indigo-700 dark:text-cyan-300 transition-transform duration-500 group-hover:scale-110">
                    CodesNStack
                  </div>

                  {/* Ambient Hover Glow */}
                  <div className="pointer-events-none absolute -top-16 -right-16 w-40 h-40 rounded-full bg-cyan-400/10 blur-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-500" />

                  <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                    {/* Top Visual Ribbon */}
                    <div className="space-y-3 relative z-10">
                      <div className="flex items-center justify-between">
                        <div className={`w-11 h-11 rounded-xl bg-gradient-to-br ${barGrad} text-white flex items-center justify-center shadow-lg transition-transform duration-300 group-hover:rotate-6 group-hover:scale-105`}>
                          {renderFlyerIcon(flyer.iconKey)}
                        </div>
                        {/* <img
                          src="/logo.svg"
                          alt="CodesNStack"
                          className="w-20 h-20 rounded-lg object-contain opacity-95 group-hover:opacity-100 transition-opacity"
                        /> */}
                        <p className="text-[10px] font-mono font-bold uppercase tracking-[0.14em] text-indigo-600 dark:text-cyan-400 mb-1">
                          {language === 'ar' ? 'استشارة مجانية • 2026' : 'Free Strategy Call'}
                        </p>
                      </div>

                      <div>
                        <h3 className="text-base font-extrabold text-slate-900 dark:text-white leading-snug group-hover:text-indigo-700 dark:group-hover:text-cyan-200 transition-colors">
                          {flyer.title[language]}
                        </h3>
                        <p className="text-xs text-slate-600 dark:text-slate-300 mt-1.5 leading-relaxed">
                          {flyer.subtitle[language]}
                        </p>
                      </div>

                      <ul className="space-y-2 text-xs text-slate-700 dark:text-slate-200 pt-1">
                        {(flyer.points?.[language] || flyer.points?.en || []).map((pt) => (
                          <li key={pt} className="flex items-start gap-2">
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                            <span>{pt}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    {/* Footer: Clean Print & Consult Actions (No Social Icons in Web Card UI) */}
                    <div className="relative z-10 pt-3 border-t border-slate-200/70 dark:border-white/10 flex items-center justify-between text-[11px] font-mono">
                      <button
                        type="button"
                        onClick={() => handlePrintSingle(flyer.id)}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-100/90 dark:bg-white/5 text-slate-700 dark:text-slate-200 hover:bg-indigo-600 hover:text-white font-semibold transition-all cursor-pointer"
                      >
                        <Printer className="w-3.5 h-3.5" />
                        <span>{language === 'ar' ? 'طباعة' : 'Print Flyer'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={handleConsultClick}
                        className={`px-3 py-1.5 rounded-lg bg-gradient-to-r ${barGrad} text-white font-bold hover:brightness-110 transition-all cursor-pointer shadow-xs`}
                      >
                        {language === 'ar' ? 'استشارة ←' : 'Consult →'}
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {/* Dedicated In-Page Printable Flyer Portal (Zero Blank Pages, 1 Exact A4 Page Per Flyer) */}
      {typeof document !== 'undefined' &&
        createPortal(
          <div id="brochure-print-portal" className="hidden bg-white text-slate-900 font-sans">
            {printableFlyers.map((flyer, idx) => {
              const themes = [
                { grad: 'from-indigo-700 via-blue-600 to-cyan-500', c1: '#4F46E5', c2: '#06B6D4', soft: '#EEF2FF', border: '#6366F1' },
                { grad: 'from-emerald-600 via-teal-600 to-cyan-500', c1: '#059669', c2: '#06B6D4', soft: '#ECFDF5', border: '#10B981' },
                { grad: 'from-violet-700 via-purple-600 to-pink-500', c1: '#7C3AED', c2: '#EC4899', soft: '#F5F3FF', border: '#8B5CF6' },
                { grad: 'from-amber-600 via-orange-500 to-rose-500', c1: '#D97706', c2: '#F43F5E', soft: '#FFFBEB', border: '#F59E0B' },
              ];
              const t = themes[getFlyerThemeIndex(flyer, idx)];
              const meta = getFlyerPrintMeta(flyer, language);
              return (
                <div
                  key={`print-${flyer.id}`}
                  className="flyer-print-page relative overflow-hidden rounded-2xl border border-slate-300 bg-gradient-to-br from-[#060913] via-[#0F172A] to-[#0B1F3A] text-white flex flex-col justify-between"
                  style={{ height: '280mm', maxHeight: '280mm', fontFamily: "'Inter', 'Plus Jakarta Sans', 'Cairo', system-ui, sans-serif" }}
                >
                  {/* Theme-Based Diagonal CodesNStack Watermark across the page body */}
                  <div className="pointer-events-none select-none absolute inset-0 flex items-center justify-center z-0">
                    <span className="text-[82px] font-black tracking-tight text-white/[0.045] -rotate-24">
                      CodesNStack
                    </span>
                  </div>

                  {/* TOP: White Background Header with Large Logo Image */}
                  <div className="relative z-10 px-8 py-3 bg-white text-slate-900 border-b-2 border-slate-200 flex items-center justify-between">
                    <img
                      src="/logo.svg"
                      alt="CodesNStack Logo"
                      className="w-[240px] h-[120px] rounded-2xl shrink-0 object-contain"
                    />
                    <div className="text-right space-y-1">
                      <span className={`inline-block px-3.5 py-1 rounded-full bg-gradient-to-r ${t.grad} text-white text-[10px] font-mono font-bold tracking-wider uppercase`}>
                        {flyer.category ? flyer.category.replace(/-/g, ' ') : 'CONSULTATION'}
                      </span>
                      <p className="text-[10px] font-mono text-slate-600 tracking-wide">
                        USA • UK • Germany • UAE • Oman • Pakistan
                      </p>
                    </div>
                  </div>

                  {/* HERO: Bold Marketing Banner + Crisp Vector Tech Artwork */}
                  <div className={`relative z-10 mx-7 mt-5 rounded-2xl bg-gradient-to-r ${t.grad} text-white px-7 py-6 flex items-center justify-between gap-6 shadow-sm`}>
                    <div className="flex-1 min-w-0">
                      <p className="text-[10px] font-mono font-bold uppercase tracking-[0.2em] text-white/90 mb-2">
                        {meta.eyebrow}
                      </p>
                      <h2 className="text-[28px] font-black leading-[1.12] tracking-tight">
                        {flyer.title[language]}
                      </h2>
                      <p className="text-[13px] text-white/95 mt-2 leading-relaxed max-w-md">
                        {flyer.subtitle[language]}
                      </p>
                    </div>

                    {/* Crisp Print-Ready Isometric Vector Illustration */}
                    <div className="w-40 h-32 shrink-0 rounded-xl bg-white/12 border border-white/25 p-2 flex items-center justify-center">
                      <svg viewBox="0 0 180 130" className="w-full h-full" xmlns="http://www.w3.org/2000/svg">
                        <rect x="10" y="10" width="160" height="110" rx="12" fill="rgba(6,9,19,0.55)" stroke="rgba(255,255,255,0.35)" />
                        <circle cx="24" cy="24" r="3.5" fill="#F87171" />
                        <circle cx="36" cy="24" r="3.5" fill="#FBBF24" />
                        <circle cx="48" cy="24" r="3.5" fill="#34D399" />
                        <rect x="22" y="38" width="60" height="10" rx="4" fill="rgba(255,255,255,0.85)" />
                        <rect x="22" y="54" width="88" height="7" rx="3" fill="rgba(255,255,255,0.45)" />
                        <rect x="22" y="66" width="74" height="7" rx="3" fill="rgba(255,255,255,0.35)" />
                        <rect x="22" y="84" width="42" height="24" rx="6" fill={t.c2} fillOpacity="0.9" />
                        <rect x="70" y="84" width="42" height="24" rx="6" fill="rgba(255,255,255,0.22)" />
                        <rect x="118" y="38" width="40" height="70" rx="8" fill={t.c1} fillOpacity="0.85" stroke="rgba(255,255,255,0.4)" />
                        <path d="M126 88 L134 74 L142 80 L150 62" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" fill="none" />
                        <circle cx="150" cy="62" r="3.5" fill="#34D399" />
                      </svg>
                    </div>
                  </div>

                  {/* MIDDLE: Key Deliverables + Why CodesNStack Two-Column Grid */}
                  <div className="relative z-10 mx-7 mt-5 grid grid-cols-12 gap-4">
                    <div className="col-span-7 rounded-2xl border border-slate-200 p-5" style={{ background: t.soft, borderLeft: `6px solid ${t.border}` }}>
                      <h3 className="text-[11px] font-mono font-extrabold uppercase tracking-[0.16em] text-slate-900 mb-3">
                        {meta.deliverablesHeading}
                      </h3>
                      <ul className="space-y-2.5 text-[13px] text-slate-800">
                        {(flyer.points?.[language] || flyer.points?.en || []).map((pt) => (
                          <li key={pt} className="flex items-start gap-2.5">
                            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                            <span className="font-semibold leading-snug">{pt}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="col-span-5 rounded-2xl bg-slate-900 text-white p-5 flex flex-col justify-between">
                      <div>
                        <h3 className="text-[11px] font-mono font-extrabold uppercase tracking-[0.16em] text-cyan-300 mb-3">
                          {meta.whyHeading}
                        </h3>
                        <ul className="space-y-2 text-[12px] text-slate-200">
                          {meta.highlights.map((h, hIdx) => {
                            const dotColors = ['bg-cyan-400', 'bg-emerald-400', 'bg-indigo-400', 'bg-amber-400'];
                            return (
                              <li key={h} className="flex items-center gap-2">
                                <span className={`w-1.5 h-1.5 rounded-full ${dotColors[hIdx % dotColors.length]}`} />
                                <span>{h}</span>
                              </li>
                            );
                          })}
                        </ul>
                      </div>
                      <div className="mt-4 pt-3 border-t border-white/15 flex items-center justify-between text-[10px] font-mono">
                        <span className="text-slate-400">{language === 'ar' ? 'الاستجابة' : 'RESPONSE'}</span>
                        <span className="text-emerald-300 font-bold">24/7 SUPPORT</span>
                      </div>
                    </div>
                  </div>

                  {/* 3-Step Delivery Roadmap (Dynamic Per Flyer) */}
                  <div className="relative z-10 mx-7 mt-4 grid grid-cols-3 gap-3.5">
                    {meta.roadmap.map((s) => (
                      <div key={s.n} className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                        <span className={`inline-block text-[10px] font-mono font-black px-2 py-0.5 rounded bg-gradient-to-r ${t.grad} text-white mb-1.5`}>{s.n}</span>
                        <div className="text-[12.5px] font-extrabold text-slate-900">{s.t}</div>
                        <div className="text-[10.5px] text-slate-600 mt-0.5 leading-snug">{s.d}</div>
                      </div>
                    ))}
                  </div>

                  {/* Core Technology & Services Matrix Strip (Dynamic Per Flyer) */}
                  <div className="relative z-10 mx-7 mt-4 rounded-xl border border-slate-200 bg-white px-4 py-3">
                    <div className="text-[9.5px] font-mono font-bold uppercase tracking-[0.16em] text-slate-500 mb-2">
                      {language === 'ar' ? 'التقنيات المرتبطة بهذه الخدمة' : 'Key Technologies & Platforms for This Solution'}
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {meta.tags.map((cap) => (
                        <span key={cap} className="text-[9.5px] font-mono font-semibold px-2.5 py-0.5 rounded-md bg-slate-100 text-slate-700 border border-slate-200">
                          {cap}
                        </span>
                      ))}
                    </div>
                    <div className="mt-2 pt-2 border-t border-slate-200/80 flex flex-wrap gap-2 text-[9.5px] font-mono font-bold text-indigo-700">
                      {meta.hashtags.map((tag) => (
                        <span key={tag}>{tag}</span>
                      ))}
                    </div>
                  </div>

                  {/* CTA Strip */}
                  <div className={`relative z-10 mx-7 mt-4 rounded-xl bg-gradient-to-r ${t.grad} px-5 py-3.5 text-white flex items-center justify-between`}>
                    <div>
                      <div className="text-[13px] font-black">
                        {language === 'ar' ? 'جاهز لتحويل فكرتك إلى منتج رقمي ناجح؟' : 'Ready to Turn Your Vision Into a Scalable Product?'}
                      </div>
                      <div className="text-[10.5px] text-white/90">
                        {language === 'ar' ? 'احجز استشارتك التقنية المجانية الآن عبر codesnstack.com' : 'Book your free architecture & strategy session at codesnstack.com'}
                      </div>
                    </div>
                    <div className="px-4 py-2 rounded-lg bg-white text-slate-900 text-[11px] font-black font-mono whitespace-nowrap">
                      codesnstack.com →
                    </div>
                  </div>

                  {/* BOTTOM: White Background Contact, Social Icons & Copyright Footer */}
                  <div className="relative z-10 mt-5 px-7 py-4 bg-white text-slate-900 border-t-2 border-slate-200 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-3 text-[11px]">
                      <div className="flex flex-wrap items-center gap-4">
                        <a href="https://www.facebook.com/CodesNStack" className="inline-flex items-center gap-1.5 font-bold text-slate-800">
                          <span className="w-5 h-5 rounded-full bg-[#1877F2] inline-flex items-center justify-center"><FacebookIcon className="w-3 h-3 text-white" /></span>
                          <span>CodesNStack</span>
                        </a>
                        <a href="https://www.instagram.com/codesnstack.ai/" className="inline-flex items-center gap-1.5 font-bold text-slate-800">
                          <span className="w-5 h-5 rounded-full bg-gradient-to-tr from-[#F58529] via-[#DD2A7B] to-[#8134AF] inline-flex items-center justify-center"><InstagramIcon className="w-3 h-3 text-white" /></span>
                          <span>@codesnstack.ai</span>
                        </a>
                        <a href="https://www.linkedin.com/company/codesnstack" className="inline-flex items-center gap-1.5 font-bold text-slate-800">
                          <span className="w-5 h-5 rounded-full bg-[#0A66C2] inline-flex items-center justify-center"><LinkedInIcon className="w-3 h-3 text-white" /></span>
                          <span>codesnstack</span>
                        </a>
                        <a href="https://wa.me/96874198879" className="inline-flex items-center gap-1.5 font-bold text-slate-800">
                          <span className="w-5 h-5 rounded-full bg-[#25D366] inline-flex items-center justify-center"><WhatsAppIcon className="w-3 h-3 text-white" /></span>
                          <span>+968 7419 8879</span>
                        </a>
                      </div>
                      <span className="font-mono font-bold text-indigo-700">contact@codesnstack.com</span>
                    </div>
                    <div className="pt-2 border-t border-slate-200 flex items-center justify-between text-[10px] font-mono text-slate-600">
                      <strong className="text-slate-900">https://codesnstack.com</strong>
                      <span>© {year} CodesNStack. All rights reserved.</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>,
          document.body
        )}
    </section>
  );
};
