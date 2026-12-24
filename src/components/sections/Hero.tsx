import React from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { useData } from '../../context/DataContext';
import {
  ShieldCheck,
  ArrowRight,
  Layers,
  Star,
  Calendar,
  Sparkles,
  Rocket,
  Shield
} from 'lucide-react';

interface HeroProps {
  onOpenQuote: () => void;
  onBookDemo?: () => void;
  onOpenConsultation?: () => void;
}

export const Hero: React.FC<HeroProps> = ({ onOpenQuote, onBookDemo, onOpenConsultation }) => {
  const { language } = useLanguage();
  const { googleSettings } = useData();

  const scrollTo = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <section className="relative overflow-hidden pt-6 pb-12 sm:pt-10 sm:pb-16 lg:pt-8 lg:pb-24 bg-slate-50 section-surface-1 transition-colors">
      {/* Background Ambient Aura + Subtle Short Looping Tech Video */}
      <div className="absolute inset-0 pointer-events-none -z-10 overflow-hidden">
        <video
          autoPlay
          loop
          muted
          playsInline
          preload="none"
          aria-hidden="true"
          className="absolute inset-0 w-full h-full object-cover opacity-[0.06] dark:opacity-[0.14] mix-blend-luminosity"
        >
          <source
            src="https://assets.mixkit.co/videos/preview/mixkit-software-developer-working-on-code-42994-large.mp4"
            type="video/mp4"
          />
        </video>
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-indigo-500/10 dark:bg-sky-500/10 rounded-full blur-[130px] animate-float-slow transition-colors" />
        <div className="absolute top-1/3 right-10 w-[420px] h-[420px] bg-blue-500/10 dark:bg-indigo-600/10 rounded-full blur-[110px] transition-colors" />
        <div className="absolute inset-0 opacity-[0.025] dark:opacity-[0.035] bg-grid-ambient" />
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">

        {/* Top Floating Badge */}
        <div className="flex justify-center mb-4 sm:mb-8">
          <div className="inline-flex items-center gap-2 px-3 sm:px-4 py-1.5 sm:py-2 rounded-full bg-white/90 dark:bg-slate-900/90 border border-indigo-200 dark:border-indigo-500/30 text-xs font-semibold text-indigo-700 dark:text-sky-300 shadow-xs dark:shadow-md backdrop-blur-md">
            <span className="flex h-2 w-2 relative">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-indigo-500 dark:bg-sky-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-indigo-600 dark:bg-sky-500"></span>
            </span>
            <ShieldCheck className="w-3.5 h-3.5 text-indigo-600 dark:text-sky-400" />
            <span>
              {language === 'ar'
                ? 'استوديو هندسة رقمية عالمي • أنظمة ERP ومواقع وتطبيقات iOS و Android • حلول WordPress و Shopify و Odoo'
                : 'Global Engineering Partner • USA • UK • Germany • UAE • Oman • Pakistan'}
            </span>
          </div>
        </div>

        {/* Main Headline */}
        <div className="text-center max-w-4xl mx-auto">
          <h1 className="text-3xl sm:text-6xl lg:text-7xl font-black tracking-tight text-slate-900 dark:text-white leading-[1.12] mb-4 sm:mb-6">
            <span>{language === 'ar' ? 'نطوّر ' : 'We Engineer '}</span>
            <span className="text-gradient-cyan">
              {language === 'ar' ? 'الأنظمة المخصصة ومنصات Low-Code' : 'Custom Code & Low-Code'}
            </span>
            <br className="hidden sm:inline" />
            <span>{language === 'ar' ? ' لنمو أعمالك عالمياً' : ' Products That Scale'}</span>
          </h1>

          <p className="text-sm sm:text-lg text-slate-600 dark:text-slate-300 max-w-3xl mx-auto mb-6 sm:mb-9 leading-relaxed font-normal">
            {language === 'ar'
              ? 'شريكك التقني في الولايات المتحدة وبريطانيا وألمانيا والإمارات وعُمان وباكستان. نبني أنظمة ERP المخصصة والمواقع وتطبيقات الويب وتطبيقات الجوال لنظامي Android و iOS بأكواد احترافية، إضافة إلى منصات Low-Code السريعة عبر WordPress و Shopify و Odoo.'
              : 'Your digital engineering partner across the USA, UK, Germany, UAE, Oman, and Pakistan. We design and ship custom-coded ERPs, websites, web apps, and Android & iOS mobile apps—alongside high-converting low-code platforms built on WordPress, Shopify, and Odoo.'}
          </p>

          {/* Primary CTA Row — 2 prominent buttons */}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 sm:gap-4 mb-5 sm:mb-7">
            <button
              onClick={onBookDemo || onOpenQuote}
              className="w-full sm:w-auto px-7 sm:px-8 py-3.5 sm:py-4 rounded-xl bg-gradient-to-r from-indigo-600 via-blue-600 to-sky-500 hover:from-indigo-500 hover:via-blue-500 hover:to-sky-400 text-white font-extrabold text-sm sm:text-base tracking-wide shadow-md shadow-indigo-600/25 hover:shadow-indigo-600/40 hover:scale-[1.01] active:scale-[0.98] transition-all flex items-center justify-center gap-2.5 group cursor-pointer"
            >
              <Calendar className="w-4 h-4 text-white shrink-0" />
              <span>{language === 'ar' ? 'احجز عرضاً حياً مجانياً' : 'Book Free Live Demo'}</span>
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse shrink-0" />
              <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform shrink-0" />
            </button>

            <button
              onClick={() => {
                if (onOpenConsultation) {
                  onOpenConsultation();
                } else {
                  scrollTo('contact');
                }
              }}
              className="w-full sm:w-auto px-7 sm:px-8 py-3.5 sm:py-4 rounded-xl bg-white dark:bg-slate-900/90 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-100 font-extrabold text-sm sm:text-base tracking-wide border-2 border-slate-300 dark:border-slate-600 hover:border-indigo-400 dark:hover:border-sky-500/70 backdrop-blur-md transition-all flex items-center justify-center gap-2.5 shadow-xs cursor-pointer"
            >
              <Sparkles className="w-4 h-4 text-amber-500 shrink-0" />
              <span>{language === 'ar' ? 'استشارة هندسية مجانية' : 'Free Engineering Consultation'}</span>
            </button>
          </div>

          {/* Social Proof Uplift Badge Row (Phase 2) */}
          <div className="flex items-center justify-center mb-5 sm:mb-8">
            <div className="inline-flex flex-wrap items-center justify-center gap-2 px-3 sm:px-4 py-1.5 sm:py-2 rounded-full bg-slate-100/90 dark:bg-slate-900/80 border border-slate-200/90 dark:border-slate-800 shadow-xs text-xs sm:text-sm">
              <span className="text-amber-500 font-extrabold flex items-center gap-1 font-mono">
                <span>★ {googleSettings.overallRating}/5 Rating</span>
                <span className="text-slate-500 dark:text-slate-400 font-medium font-sans">({googleSettings.totalReviewsCount} Reviews)</span>
              </span>
              <span className="text-slate-300 dark:text-slate-700 hidden sm:inline">•</span>
              <span className="text-slate-600 dark:text-slate-300 font-medium">
                {language === 'ar'
                  ? 'موثوق من قادة الأعمال في أمريكا وبريطانيا وألمانيا والإمارات وعُمان وباكستان'
                  : 'Trusted across USA, UK, Germany, UAE, Oman & Pakistan'}
              </span>
            </div>
          </div>

        </div>

        {/* 4 Core Engineering Metrics Cards */}
        <div className="perspective-stage grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-6 max-w-6xl mx-auto">

          {/* Metric 1: MVP Rollout */}
          <div className="glass-panel p-3.5 sm:p-6 rounded-xl sm:rounded-2xl border border-slate-200/90 dark:border-slate-800/80 hover:border-indigo-400 dark:hover:border-sky-500/40 transition-all group bg-white dark:bg-slate-900/70 shadow-xs">
            <div className="flex items-center justify-between mb-2 sm:mb-3">
              <span className="text-[10px] sm:text-xs font-mono uppercase tracking-wider text-slate-500 dark:text-slate-400 font-semibold truncate">
                {language === 'ar' ? 'إطلاق المرحلة الأولى' : 'MVP Rollout'}
              </span>
              <Rocket className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-indigo-600 dark:text-sky-400 shrink-0" />
            </div>
            <div className="text-2xl sm:text-4xl font-extrabold font-mono text-slate-900 dark:text-white tracking-tight mb-1 group-hover:text-indigo-600 dark:group-hover:text-sky-400 transition-colors">
              <span dir="ltr">4–8 Wks</span>
            </div>
            <p className="text-[10px] sm:text-xs text-slate-500 dark:text-slate-400 truncate">
              {language === 'ar' ? 'إطلاق النسخة التشغيلية الأولى' : 'First Production Release'}
            </p>
          </div>

          {/* Metric 2: Production Systems */}
          <div className="glass-panel p-3.5 sm:p-6 rounded-xl sm:rounded-2xl border border-slate-200/90 dark:border-slate-800/80 hover:border-indigo-400 dark:hover:border-sky-500/40 transition-all group bg-white dark:bg-slate-900/70 shadow-xs">
            <div className="flex items-center justify-between mb-2 sm:mb-3">
              <span className="text-[10px] sm:text-xs font-mono uppercase tracking-wider text-slate-500 dark:text-slate-400 font-semibold truncate">
                {language === 'ar' ? 'الأنظمة المنفذة' : 'Systems Shipped'}
              </span>
              <Layers className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-indigo-600 dark:text-sky-400 shrink-0" />
            </div>
            <div className="text-2xl sm:text-4xl font-extrabold font-mono text-slate-900 dark:text-white tracking-tight mb-1 group-hover:text-indigo-600 dark:group-hover:text-sky-400 transition-colors">
              150+
            </div>
            <p className="text-[10px] sm:text-xs text-slate-500 dark:text-slate-400 truncate">
              {language === 'ar' ? 'أنظمة ERP وبوابات وتطبيقات' : 'Custom ERPs, Portals & Apps'}
            </p>
          </div>

          {/* Metric 3: Client Rating */}
          <div className="glass-panel p-3.5 sm:p-6 rounded-xl sm:rounded-2xl border border-slate-200/90 dark:border-slate-800/80 hover:border-amber-400/60 transition-all group bg-white dark:bg-slate-900/70 shadow-xs">
            <div className="flex items-center justify-between mb-2 sm:mb-3">
              <span className="text-[10px] sm:text-xs font-mono uppercase tracking-wider text-slate-500 dark:text-slate-400 font-semibold truncate">
                {language === 'ar' ? 'تقييم العملاء' : 'Client Rating'}
              </span>
              <div className="flex text-amber-500">
                <Star className="w-3.5 h-3.5 sm:w-4 sm:h-4 fill-amber-500 text-amber-500" />
              </div>
            </div>
            <div className="text-2xl sm:text-4xl font-extrabold font-mono text-slate-900 dark:text-white tracking-tight mb-1 group-hover:text-amber-500 transition-colors flex items-baseline gap-1">
              <span>{googleSettings.overallRating}</span>
              <span className="text-xs sm:text-sm font-semibold text-slate-400">/ 5.0</span>
            </div>
            <p className="text-[10px] sm:text-xs text-slate-500 dark:text-slate-400 truncate">
              {googleSettings.totalReviewsCount} {language === 'ar' ? 'تقييم موثق' : 'Verified Reviews'}
            </p>
          </div>

          {/* Metric 4: Code & IP Ownership */}
          <div className="glass-panel p-3.5 sm:p-6 rounded-xl sm:rounded-2xl border border-slate-200/90 dark:border-slate-800/80 hover:border-indigo-400 dark:hover:border-sky-500/40 transition-all group bg-white dark:bg-slate-900/70 shadow-xs">
            <div className="flex items-center justify-between mb-2 sm:mb-3">
              <span className="text-[10px] sm:text-xs font-mono uppercase tracking-wider text-slate-500 dark:text-slate-400 font-semibold truncate">
                {language === 'ar' ? 'ملكية الكود' : 'Code & IP Rights'}
              </span>
              <Shield className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-indigo-600 dark:text-sky-400 shrink-0" />
            </div>
            <div className="text-2xl sm:text-4xl font-extrabold font-mono text-slate-900 dark:text-white tracking-tight mb-1 group-hover:text-indigo-600 dark:group-hover:text-sky-400 transition-colors">
              100%
            </div>
            <p className="text-[10px] sm:text-xs text-slate-500 dark:text-slate-400 truncate">
              {language === 'ar' ? 'ملكية كاملة للكود والبيانات' : 'Full Source & Data Ownership'}
            </p>
          </div>

        </div>

      </div>
    </section>
  );
};