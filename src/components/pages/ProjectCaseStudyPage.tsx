import React, { useState, useMemo, useEffect } from 'react';
import {
  ArrowLeft,
  Building,
  Globe2,
  Calendar,
  ExternalLink,
  Layers,
  CheckCircle2,
  Sparkles,
} from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import {
  getCaseStudies,
  getCaseStudyByIdOrSlug,
  extractCaseStudyWebsiteUrl,
  getDefaultTechStackForService,
  B2B_SECTIONS_EVENT,
  type CaseStudy,
} from '../../services/b2bSectionsService';

interface ProjectCaseStudyPageProps {
  projectId: string | null;
  onBack: () => void;
  onOpenQuote: (serviceName?: string) => void;
  onNavigateToEstimator: () => void;
}

export const ProjectCaseStudyPage: React.FC<ProjectCaseStudyPageProps> = ({
  projectId,
  onBack,
  onOpenQuote,
  onNavigateToEstimator,
}) => {
  const { language } = useLanguage();
  const isAr = language === 'ar';
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [caseStudiesVersion, setCaseStudiesVersion] = useState(0);

  useEffect(() => {
    const sync = () => setCaseStudiesVersion(v => v + 1);
    window.addEventListener(B2B_SECTIONS_EVENT, sync);
    return () => window.removeEventListener(B2B_SECTIONS_EVENT, sync);
  }, []);

  const study: CaseStudy | null = useMemo(() => {
    void caseStudiesVersion;
    return getCaseStudyByIdOrSlug(projectId) || (!projectId ? getCaseStudies()[0] : null) || null;
  }, [projectId, caseStudiesVersion]);

  if (!study) {
    return (
      <div className="min-h-screen pt-32 pb-20 px-4 max-w-4xl mx-auto text-center">
        <p className="text-slate-600 dark:text-slate-400 mb-6">
          {isAr ? 'لم يتم العثور على دراسة الحالة.' : 'Case study not found.'}
        </p>
        <button
          onClick={onBack}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 text-white font-semibold text-sm hover:bg-indigo-500 transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{isAr ? 'العودة إلى المشاريع' : 'Back to Portfolio'}</span>
        </button>
      </div>
    );
  }

  const title = study.title;
  const categoryLabel = study.serviceField || study.categoryTag;
  const clientName = study.client || 'Enterprise Partner';
  const regionLabel = study.industry || 'Enterprise';
  const shortDesc = study.summary;
  const longDesc = study.solution || study.challenge || study.summary;
  const outcomeHighlight = study.outcomeHighlight;

  const gallery: string[] = study.imageUrl ? [study.imageUrl] : [];
  const activeImage = gallery[activeImageIndex] || gallery[0] || study.imageUrl;

  const techTags: string[] =
    Array.isArray(study.techStack) && study.techStack.length > 0
      ? study.techStack
      : getDefaultTechStackForService(study.serviceField);

  const rawLiveUrl = extractCaseStudyWebsiteUrl(study);
  const liveUrl = rawLiveUrl && /^https?:\/\//i.test(rawLiveUrl) ? rawLiveUrl : undefined;

  const paragraphs = String(longDesc || '')
    .split(/\n+/)
    .map((p) => p.trim())
    .filter(Boolean);

  return (
    <div
      dir={isAr ? 'rtl' : 'ltr'}
      className="min-h-screen pt-28 pb-24 px-4 sm:px-6 lg:px-8 max-w-5xl mx-auto"
    >
      {/* Back Navigation */}
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 dark:text-slate-400 hover:text-indigo-600 dark:hover:text-sky-400 transition-colors mb-8 cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>{isAr ? 'العودة إلى المشاريع' : 'Back to Portfolio'}</span>
      </button>

      {/* Header */}
      <div className="mb-8">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-50 dark:bg-sky-500/10 border border-indigo-200 dark:border-sky-500/20 text-indigo-700 dark:text-sky-300 text-xs font-bold uppercase tracking-wider mb-4">
          <Sparkles className="w-3.5 h-3.5" />
          <span>{categoryLabel} Case Study</span>
        </div>

        <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold font-heading text-slate-900 dark:text-white tracking-tight mb-5">
          {title}
        </h1>

        <div className="flex flex-wrap items-center gap-5 text-sm text-slate-600 dark:text-slate-300 pb-6 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <Building className="w-4 h-4 text-indigo-600 dark:text-sky-400" />
            <span className="font-semibold">
              {clientName}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <Globe2 className="w-4 h-4 text-indigo-600 dark:text-sky-400" />
            <span className="font-semibold">
              {regionLabel}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-indigo-600 dark:text-sky-400" />
            <span className="font-semibold">
              2026
            </span>
          </div>
        </div>
      </div>

      {/* Hero Visual & Gallery */}
      {activeImage && (
        <div className="mb-10">
          <div className="rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-900 shadow-xl">
            <img
              src={activeImage}
              alt={title}
              className="w-full max-h-[520px] object-cover"
            />
          </div>
          {gallery.length > 1 && (
            <div className="flex gap-3 mt-4 overflow-x-auto pb-2">
              {gallery.map((imgUrl, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setActiveImageIndex(idx)}
                  className={`shrink-0 w-28 h-16 rounded-xl overflow-hidden border-2 transition-all cursor-pointer ${
                    idx === activeImageIndex
                      ? 'border-indigo-600 dark:border-sky-400 scale-[1.02]'
                      : 'border-slate-200 dark:border-slate-800 opacity-70 hover:opacity-100'
                  }`}
                >
                  <img
                    src={imgUrl}
                    alt={`${title} view ${idx + 1}`}
                    className="w-full h-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Executive Summary (Short Description) */}
      {shortDesc && (
        <div className="p-6 rounded-2xl bg-indigo-50/70 dark:bg-sky-500/5 border border-indigo-200/80 dark:border-sky-500/20 mb-10">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-indigo-700 dark:text-sky-400 mb-2">
            <CheckCircle2 className="w-4 h-4" />
            <span>{isAr ? 'ملخص تنفيذي' : 'Executive Summary'}</span>
          </div>
          <p className="text-slate-800 dark:text-slate-200 text-base sm:text-lg leading-relaxed font-medium">
            {shortDesc}
          </p>
        </div>
      )}

      {/* Full Case Study (Long Description) */}
      <div className="mb-12">
        <h2 className="text-xl sm:text-2xl font-bold font-heading text-slate-900 dark:text-white mb-4 flex items-center gap-2.5">
          <Layers className="w-5 h-5 text-indigo-600 dark:text-sky-400" />
          <span>
            {isAr
              ? 'دراسة الحالة والهندسة المعمارية الكاملة'
              : 'Full Case Study & Engineering Architecture'}
          </span>
        </h2>
        <div className="space-y-4 text-slate-700 dark:text-slate-300 text-base leading-relaxed">
          {paragraphs.map((para, idx) => (
            <p key={idx}>{para}</p>
          ))}
        </div>

        {outcomeHighlight && (
          <div className="mt-6 p-5 rounded-2xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/40 flex items-start gap-3">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
            <div>
              <div className="text-xs font-mono font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400 mb-1">
                {isAr ? 'النتيجة التشغيلية المقاسة' : 'Verified Operational Impact'}
              </div>
              <p className="text-sm sm:text-base font-semibold text-slate-900 dark:text-white">
                {outcomeHighlight}
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Deployed Tech Stack */}
      {techTags.length > 0 && (
        <div className="mb-12">
          <h3 className="text-sm font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-3">
            {isAr ? 'التقنيات المستخدمة' : 'Deployed Tech Stack'}
          </h3>
          <div className="flex flex-wrap gap-2">
            {techTags.map((tag, idx) => (
              <span
                key={idx}
                className="px-3.5 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-900 border border-indigo-200 dark:border-sky-500/30 text-xs font-mono text-indigo-700 dark:text-sky-300 font-semibold"
              >
                {tag}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Bottom Actions */}
      <div className="flex flex-wrap items-center justify-between gap-4 pt-8 border-t border-slate-200 dark:border-slate-800">
        <div className="flex flex-wrap items-center gap-3">
          {liveUrl && (
            <a
              href={liveUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="px-5 py-3 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 font-bold text-sm inline-flex items-center gap-2 shadow-md hover:opacity-90 transition-opacity"
            >
              <ExternalLink className="w-4 h-4" />
              <span>
                {isAr ? 'فتح الموقع' : 'Open Website'}
              </span>
            </a>
          )}
          <button
            type="button"
            onClick={() => onOpenQuote(title)}
            className="px-5 py-3 rounded-xl bg-gradient-to-r from-indigo-600 via-blue-600 to-sky-500 text-white font-bold text-sm shadow-md hover:opacity-95 transition-opacity cursor-pointer"
          >
            {isAr ? 'اطلب حلاً مشابهاً' : 'Request Similar Architecture'}
          </button>
        </div>

        <button
          type="button"
          onClick={onNavigateToEstimator}
          className="text-sm font-semibold text-indigo-600 dark:text-sky-400 hover:underline cursor-pointer"
        >
          {isAr ? 'اطلب جلسة تحديد النطاق ←' : 'Request a Scoping Call →'}
        </button>
      </div>
    </div>
  );
};

