import React from 'react';
import {
  FileText,
  Printer,
  Layers,
  Smartphone,
  Bot,
  Globe,
  CheckCircle2,
  ArrowRight,
  Sparkles,
} from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';

interface BrochureFlyersSectionProps {
  onOpenConsultation?: () => void;
}

const FLYERS = [
  {
    id: 'erp-saas',
    icon: <Layers className="w-5 h-5" />,
    accent: 'from-blue-600/15 via-indigo-500/10 to-cyan-500/15 border-blue-400/30',
    badge: { en: 'Brochure 01', ar: 'كتيب ٠١' },
    title: { en: 'Custom ERPs & SaaS Platforms', ar: 'أنظمة ERP المخصصة ومنصات SaaS' },
    subtitle: {
      en: 'Tailored workflows that replace rigid subscriptions.',
      ar: 'سير عمل مخصص يغنيك عن الاشتراكات الجامدة.',
    },
    points: {
      en: [
        'Custom .NET Core / MVC, React.js, Next.js & Laravel',
        'Odoo ERP implementations & module customizations',
        'Multi-branch inventory, finance, HR & reporting',
      ],
      ar: [
        'برمجة مخصصة بـ .NET Core و React و Next.js و Laravel',
        'تنفيذ وتخصيص وحدات Odoo ERP بالكامل',
        'إدارة متعددة الفروع للمخزون والمالية والموارد البشرية',
      ],
    },
  },
  {
    id: 'mobile-web',
    icon: <Smartphone className="w-5 h-5" />,
    accent: 'from-emerald-500/15 via-teal-500/10 to-cyan-500/15 border-emerald-400/30',
    badge: { en: 'Flyer 02', ar: 'منشور ٠٢' },
    title: { en: 'Web Apps, Android & iOS Apps', ar: 'تطبيقات الويب و Android و iOS' },
    subtitle: {
      en: 'High-converting digital products across every screen.',
      ar: 'منتجات رقمية عالية الأداء على جميع الأجهزة.',
    },
    points: {
      en: [
        'Native Android (Kotlin), iOS (Swift) & Flutter apps',
        'Modern JavaScript, React.js, Next.js & PHP/Laravel',
        'Clean UX, fast load times & scalable cloud backends',
      ],
      ar: [
        'تطبيقات أصيلة لـ Android و iOS و Flutter',
        'تطوير بـ JavaScript و React و Next.js و PHP/Laravel',
        'تجربة مستخدم أنيقة وأداء سريع وبنية سحابية مرنة',
      ],
    },
  },
  {
    id: 'ai-cloud',
    icon: <Bot className="w-5 h-5" />,
    accent: 'from-violet-500/15 via-purple-500/10 to-indigo-500/15 border-violet-400/30',
    badge: { en: 'Flyer 03', ar: 'منشور ٠٣' },
    title: { en: 'AI Chatbots, LLMs & Cloud Ops', ar: 'مساعدي AI و LLMs وإدارة السحابة' },
    subtitle: {
      en: 'Automate support, leads, and server operations.',
      ar: 'أتمتة خدمة العملاء والمبيعات وإدارة الخوادم.',
    },
    points: {
      en: [
        'Custom AI chatbots, LLM integrations & agent flows',
        '24/7 server management, CI/CD & cloud architecture',
        'n8n automation connecting CRM, email & social channels',
      ],
      ar: [
        'روبوتات محادثة ذكية ودمج نماذج LLM المتقدمة',
        'إدارة السيرفرات والبنية السحابية وخطوط CI/CD',
        'أتمتة n8n لربط المبيعات والبريد والشبكات الاجتماعية',
      ],
    },
  },
  {
    id: 'low-code',
    icon: <Globe className="w-5 h-5" />,
    accent: 'from-amber-500/15 via-orange-500/10 to-rose-500/15 border-amber-400/30',
    badge: { en: 'Flyer 04', ar: 'منشور ٠٤' },
    title: { en: 'WordPress, Shopify & Low-Code', ar: 'WordPress و Shopify وحلول Low-Code' },
    subtitle: {
      en: 'Launch fast with SEO-ready storefronts & CMS.',
      ar: 'انطلاق سريع مع متاجر ومواقع محسّنة لمحركات البحث.',
    },
    points: {
      en: [
        'Custom Shopify storefronts & payment integrations',
        'High-speed WordPress business sites & custom themes',
        'End-to-end software consultation from discovery to launch',
      ],
      ar: [
        'متاجر Shopify مخصصة مع تكامل بوابات الدفع',
        'مواقع WordPress سريعة وآمنة بتصاميم احترافية',
        'استشارات برمجية شاملة من التخطيط وحتى الإطلاق',
      ],
    },
  },
];

export const BrochureFlyersSection: React.FC<BrochureFlyersSectionProps> = ({
  onOpenConsultation,
}) => {
  const { language } = useLanguage();

  return (
    <section
      id="brochure"
      className="py-14 sm:py-20 section-surface-1 border-y border-slate-200/70 dark:border-slate-800/70 transition-colors"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="max-w-2xl space-y-2.5">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-50 dark:bg-sky-500/10 border border-indigo-200 dark:border-sky-500/30 text-[11px] font-mono font-bold text-indigo-700 dark:text-sky-300">
              <FileText className="w-3.5 h-3.5" />
              <span>
                {language === 'ar'
                  ? 'كتيب الشركة ومنشورات الاستشارات'
                  : 'Company Brochure & Consultation Flyers'}
              </span>
            </div>
            <h2 className="text-2xl sm:text-4xl font-black text-slate-900 dark:text-white tracking-tight">
              {language === 'ar'
                ? 'استشارات برمجية وحلول رقمية متكاملة في لمحة'
                : 'Digital Consultation Brochure & Service Flyers'}
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">
              {language === 'ar'
                ? 'نخدم الأسواق في الولايات المتحدة وبريطانيا وألمانيا والإمارات وعُمان وباكستان — اطبع أو احفظ نسخة PDF لمشاركتها مع فريقك.'
                : 'Built for decision-makers across the USA, UK, Germany, UAE, Oman & Pakistan. Save or print as a crisp PDF to share with your team.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 print:hidden">
            <button
              type="button"
              onClick={() => window.print()}
              className="btn-secondary-outline px-4 py-2.5 rounded-xl text-xs font-bold inline-flex items-center gap-2 cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>{language === 'ar' ? 'طباعة / حفظ PDF' : 'Print / Save PDF Brochure'}</span>
            </button>
            <button
              type="button"
              onClick={onOpenConsultation}
              className="btn-primary-cta px-4 py-2.5 rounded-xl text-xs font-bold inline-flex items-center gap-2 cursor-pointer"
            >
              <Sparkles className="w-4 h-4" />
              <span>{language === 'ar' ? 'احجز استشارة' : 'Book Consultation'}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* 4 Animated Consultation Flyer Cards */}
        <div className="perspective-stage grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
          {FLYERS.map((flyer, idx) => (
            <article
              key={flyer.id}
              className={`card-3d animate-reveal-up rounded-2xl p-5 bg-gradient-to-br ${flyer.accent} bg-white dark:bg-dark-900 border shadow-sm dark:shadow-xl flex flex-col justify-between gap-4`}
              style={{ animationDelay: `${idx * 90}ms` }}
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="w-10 h-10 rounded-xl bg-white/90 dark:bg-slate-950/70 border border-slate-200 dark:border-white/10 text-indigo-600 dark:text-cyan-300 flex items-center justify-center shadow-xs">
                    {flyer.icon}
                  </div>
                  <span className="text-[10px] font-mono font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-white/80 dark:bg-white/10 text-slate-700 dark:text-slate-200 border border-slate-200/80 dark:border-white/15">
                    {flyer.badge[language]}
                  </span>
                </div>

                <div>
                  <h3 className="text-base font-extrabold text-slate-900 dark:text-white leading-snug">
                    {flyer.title[language]}
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">
                    {flyer.subtitle[language]}
                  </p>
                </div>

                <ul className="space-y-1.5 text-xs text-slate-700 dark:text-slate-200">
                  {flyer.points[language].map((pt) => (
                    <li key={pt} className="flex items-start gap-2">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                      <span>{pt}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="pt-3 border-t border-slate-200/70 dark:border-white/10 flex items-center justify-between text-[11px] font-mono text-slate-600 dark:text-slate-300">
                <span>codesnstack.com</span>
                <span className="text-indigo-700 dark:text-cyan-300 font-bold">
                  {language === 'ar' ? 'استشارة' : 'Consult →'}
                </span>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
};
