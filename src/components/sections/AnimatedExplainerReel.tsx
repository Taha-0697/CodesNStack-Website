import React, { useEffect, useState } from 'react';
import {
  Globe,
  Smartphone,
  Share2,
  TrendingUp,
  Play,
  Pause,
  ChevronLeft,
  ChevronRight,
  ArrowRight,
  Sparkles,
} from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';

interface StorySlide {
  id: string;
  iconKey?: string;
  accent: string;
  badge: { en: string; ar: string };
  title: { en: string; ar: string };
  summary: { en: string; ar: string };
  steps: Array<{
    step: string;
    label: { en: string; ar: string };
    detail: { en: string; ar: string };
  }>;
  impact: { en: string; ar: string };
}

const SLIDE_DURATION_MS = 6500;

function getBadgeTag(badge: string): string {
  return badge.replace(/^[0-9٠-٩]+\s*•\s*/, '').trim();
}

function renderSlideIcon(iconKey?: string): React.ReactNode {
  switch (iconKey) {
    case 'smartphone':
      return <Smartphone className="w-4 h-4" />;
    case 'share2':
      return <Share2 className="w-4 h-4" />;
    case 'trending-up':
      return <TrendingUp className="w-4 h-4" />;
    default:
      return <Globe className="w-4 h-4" />;
  }
}

export const AnimatedExplainerReel: React.FC = () => {
  const { language } = useLanguage();
  const [slides, setSlides] = useState<StorySlide[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    let cancelled = false;
    fetch('/api/b2b/story-slides')
      .then((res) => (res.ok ? res.json() : []))
      .then((data) => {
        if (!cancelled && Array.isArray(data)) {
          setSlides(data);
        }
      })
      .catch(() => {
        if (!cancelled) setSlides([]);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!isPlaying || slides.length <= 1) return;
    const tickMs = 100;
    const step = (tickMs / SLIDE_DURATION_MS) * 100;
    const timer = window.setInterval(() => {
      setProgress((prev) => {
        if (prev + step >= 100) {
          setActiveIndex((idx) => (idx + 1) % slides.length);
          return 0;
        }
        return prev + step;
      });
    }, tickMs);
    return () => window.clearInterval(timer);
  }, [isPlaying, slides.length]);

  if (loading) {
    return (
      <div className="mt-10 sm:mt-14 max-w-5xl mx-auto rounded-2xl sm:rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 p-8 animate-pulse">
        <div className="h-4 w-40 rounded bg-slate-200 dark:bg-slate-800 mb-4" />
        <div className="h-8 w-2/3 rounded bg-slate-200 dark:bg-slate-800 mb-3" />
        <div className="h-24 w-full rounded-xl bg-slate-100 dark:bg-slate-900" />
      </div>
    );
  }

  if (slides.length === 0) return null;

  const safeIndex = activeIndex % slides.length;
  const slide = slides[safeIndex];
  const activeBadgeTag = getBadgeTag(slide.badge[language]).toLowerCase();
  const seenBadgeTags = new Set<string>();
  const uniqueBadgeSlides = slides.filter((candidate) => {
    const tag = getBadgeTag(candidate.badge[language]).toLowerCase();
    if (seenBadgeTags.has(tag)) return false;
    seenBadgeTags.add(tag);
    return true;
  });

  const selectSlide = (index: number) => {
    setActiveIndex(index);
    setProgress(0);
  };

  const goPrev = () => selectSlide((safeIndex - 1 + slides.length) % slides.length);
  const goNext = () => selectSlide((safeIndex + 1) % slides.length);

  return (
    <div
      className="mt-10 sm:mt-14 max-w-5xl mx-auto animate-reveal-up"
      aria-label={language === 'ar' ? 'فيديو تعريفي متحرك عن خدماتنا' : 'Animated Explainer Reel'}
    >
      <div className="relative rounded-2xl sm:rounded-3xl overflow-hidden border border-slate-200 dark:border-sky-500/25 bg-white dark:bg-slate-950 shadow-xl dark:shadow-2xl transition-colors">
        {/* Animated Aurora Backdrop (Theme-aware) */}
        <div className={`absolute inset-0 bg-gradient-to-br ${slide.accent} opacity-45 dark:opacity-100 transition-all duration-700 pointer-events-none`} />
        <div className="absolute inset-0 opacity-10 dark:opacity-15 bg-grid-ambient text-indigo-600 dark:text-cyan-300 pointer-events-none" />

        {/* Story Progress Bars (Video Reel Style) */}
        <div
          className="relative z-10 grid gap-1.5 px-4 sm:px-6 pt-4"
          style={{ gridTemplateColumns: `repeat(${slides.length}, minmax(0, 1fr))` }}
        >
          {slides.map((s, idx) => {
            const width = idx < safeIndex ? '100%' : idx === safeIndex ? `${progress}%` : '0%';
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => selectSlide(idx)}
                aria-label={s.title[language]}
                className="h-1.5 rounded-full bg-slate-200 dark:bg-white/15 overflow-hidden cursor-pointer"
              >
                <div
                  className="h-full rounded-full bg-gradient-to-r from-indigo-600 via-blue-500 to-cyan-500 dark:from-cyan-400 dark:to-emerald-400 transition-[width] duration-100 ease-linear"
                  style={{ width }}
                />
              </button>
            );
          })}
        </div>

        {/* Main Animated Frame */}
        <div key={slide.id} className="relative z-10 p-5 sm:p-8 space-y-6 animate-reveal-up">
          {/* Header Row + Controls */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-50/90 dark:bg-white/10 border border-indigo-200 dark:border-white/20 text-[11px] font-mono font-bold text-indigo-700 dark:text-cyan-200">
              {renderSlideIcon(slide.iconKey)}
              <span>{slide.badge[language]}</span>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={goPrev}
                aria-label="Previous video slide"
                className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-white/10 dark:hover:bg-white/20 text-slate-800 dark:text-white transition-colors cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setIsPlaying((p) => !p)}
                aria-label={isPlaying ? 'Pause animation' : 'Play animation'}
                className="px-2.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 dark:bg-white/15 dark:hover:bg-white/25 text-white text-[11px] font-bold inline-flex items-center gap-1 transition-colors cursor-pointer"
              >
                {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                <span>{isPlaying ? (language === 'ar' ? 'إيقاف' : 'Pause') : (language === 'ar' ? 'تشغيل' : 'Play')}</span>
              </button>
              <button
                type="button"
                onClick={goNext}
                aria-label="Next video slide"
                className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-white/10 dark:hover:bg-white/20 text-slate-800 dark:text-white transition-colors cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Title & Description */}
          <div className="max-w-3xl space-y-2 text-start">
            <h2 className="text-xl sm:text-3xl font-black text-slate-900 dark:text-white leading-tight">
              {slide.title[language]}
            </h2>
            <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-200/90 leading-relaxed">
              {slide.summary[language]}
            </p>
          </div>

          {/* Animated 4-Step Pipeline (Theme-Aware 3D Cards) */}
          <div className="perspective-stage grid grid-cols-2 lg:grid-cols-4 gap-3">
            {slide.steps.map((item, idx) => (
              <div
                key={item.step}
                className="card-3d relative rounded-xl border border-slate-200/90 dark:border-white/15 bg-white/90 dark:bg-slate-900/65 backdrop-blur-md p-3.5 text-start shadow-sm dark:shadow-none animate-reveal-up"
                style={{ animationDelay: `${idx * 90}ms` }}
              >
                <div className="flex items-center justify-between mb-1.5">
                  <span className="w-6 h-6 rounded-lg bg-indigo-100 dark:bg-cyan-500/20 border border-indigo-200 dark:border-cyan-400/40 text-indigo-700 dark:text-cyan-200 font-mono text-[11px] font-bold flex items-center justify-center">
                    {item.step}
                  </span>
                  {idx < slide.steps.length - 1 && (
                    <ArrowRight className="w-3.5 h-3.5 text-slate-400 dark:text-white/35 hidden lg:block" />
                  )}
                </div>
                <div className="text-xs font-bold text-slate-900 dark:text-white">{item.label[language]}</div>
                <div className="text-[11px] text-slate-600 dark:text-slate-300/85 mt-0.5">{item.detail[language]}</div>
              </div>
            ))}
          </div>

          {/* Outcome Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-200 dark:border-white/10">
            <div className="inline-flex items-center gap-2 text-xs text-emerald-700 dark:text-emerald-300 font-semibold">
              <Sparkles className="w-3.5 h-3.5 shrink-0" />
              <span>{slide.impact[language]}</span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {uniqueBadgeSlides.map((s) => {
                const idx = slides.indexOf(s);
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => selectSlide(idx)}
                    className={`px-2.5 py-1 rounded-full text-[10px] font-bold transition-colors cursor-pointer ${
                      getBadgeTag(s.badge[language]).toLowerCase() === activeBadgeTag
                        ? 'bg-indigo-600 text-white dark:bg-cyan-500 dark:text-slate-950'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-white/10 dark:text-slate-200 dark:hover:bg-white/20'
                    }`}
                  >
                    {getBadgeTag(s.badge[language])}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
