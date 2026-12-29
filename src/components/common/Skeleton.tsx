import React from 'react';

export const SkeletonLine: React.FC<{ className?: string }> = ({ className = 'h-3 w-full' }) => (
  <div className={`rounded-md bg-slate-200/80 dark:bg-slate-800/80 animate-pulse ${className}`} />
);

export const BrochureCardSkeleton: React.FC = () => (
  <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#0B1221] overflow-hidden shadow-xs">
    <div className="h-1.5 w-full bg-slate-200 dark:bg-slate-800 animate-pulse" />
    <div className="p-5 space-y-4">
      <div className="flex items-center justify-between">
        <div className="w-11 h-11 rounded-xl bg-slate-200 dark:bg-slate-800 animate-pulse" />
        <div className="w-9 h-9 rounded-lg bg-slate-200 dark:bg-slate-800 animate-pulse" />
      </div>
      <div className="space-y-2">
        <SkeletonLine className="h-2.5 w-24" />
        <SkeletonLine className="h-4 w-4/5" />
        <SkeletonLine className="h-3 w-full" />
      </div>
      <div className="space-y-2 pt-1">
        <SkeletonLine className="h-3 w-11/12" />
        <SkeletonLine className="h-3 w-10/12" />
        <SkeletonLine className="h-3 w-9/12" />
      </div>
      <div className="pt-3 border-t border-slate-200/70 dark:border-white/10 flex justify-between">
        <SkeletonLine className="h-7 w-24 rounded-lg" />
        <SkeletonLine className="h-7 w-20 rounded-lg" />
      </div>
    </div>
  </div>
);

export const ProjectCardSkeleton: React.FC = () => (
  <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900/80 overflow-hidden shadow-xs">
    <div className="h-44 sm:h-52 w-full bg-slate-200 dark:bg-slate-800 animate-pulse" />
    <div className="p-5 space-y-3">
      <SkeletonLine className="h-5 w-3/4" />
      <SkeletonLine className="h-3 w-full" />
      <SkeletonLine className="h-3 w-5/6" />
      <div className="flex gap-2 pt-2">
        <SkeletonLine className="h-5 w-16 rounded-full" />
        <SkeletonLine className="h-5 w-16 rounded-full" />
        <SkeletonLine className="h-5 w-14 rounded-full" />
      </div>
      <div className="pt-3 border-t border-slate-200/70 dark:border-slate-800 flex justify-between">
        <SkeletonLine className="h-8 w-28 rounded-lg" />
        <SkeletonLine className="h-8 w-24 rounded-lg" />
      </div>
    </div>
  </div>
);

export const LeadershipCardSkeleton: React.FC = () => (
  <div className="p-6 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900/80 shadow-xs space-y-4">
    <div className="w-24 h-24 sm:w-28 sm:h-28 mx-auto rounded-2xl bg-slate-200 dark:bg-slate-800 animate-pulse" />
    <div className="space-y-2 flex flex-col items-center">
      <SkeletonLine className="h-4 w-32" />
      <SkeletonLine className="h-3 w-40" />
    </div>
    <div className="space-y-1.5">
      <SkeletonLine className="h-3 w-full" />
      <SkeletonLine className="h-3 w-5/6 mx-auto" />
    </div>
    <div className="flex justify-center gap-2 pt-2">
      <SkeletonLine className="h-7 w-7 rounded-lg" />
      <SkeletonLine className="h-7 w-7 rounded-lg" />
    </div>
  </div>
);

export const ReviewsGridSkeleton: React.FC = () => (
  <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8">
    <div className="lg:col-span-5 rounded-3xl p-6 sm:p-7 border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-dark-900 space-y-4">
      <SkeletonLine className="h-6 w-36 rounded-full" />
      <div className="flex items-center gap-3">
        <div className="w-12 h-12 rounded-full bg-slate-200 dark:bg-slate-800 animate-pulse" />
        <div className="space-y-2 flex-1">
          <SkeletonLine className="h-4 w-1/2" />
          <SkeletonLine className="h-3 w-2/3" />
        </div>
      </div>
      <SkeletonLine className="h-24 w-full rounded-xl" />
      <SkeletonLine className="h-4 w-4/5" />
    </div>
    <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
      {[0, 1, 2, 3].map((i) => (
        <div
          key={i}
          className="rounded-2xl p-5 border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-dark-900 space-y-3"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-slate-200 dark:bg-slate-800 animate-pulse" />
            <div className="space-y-1.5 flex-1">
              <SkeletonLine className="h-3.5 w-2/3" />
              <SkeletonLine className="h-2.5 w-1/2" />
            </div>
          </div>
          <SkeletonLine className="h-3 w-full" />
          <SkeletonLine className="h-3 w-11/12" />
          <SkeletonLine className="h-3 w-3/4" />
        </div>
      ))}
    </div>
  </div>
);

export const StorySlideListSkeleton: React.FC = () => (
  <>
    {[0, 1, 2, 3].map((i) => (
      <div key={i} className="surface-bento rounded-2xl p-4 space-y-2.5">
        <SkeletonLine className="h-3 w-28" />
        <SkeletonLine className="h-4 w-3/4" />
        <SkeletonLine className="h-3 w-full" />
        <SkeletonLine className="h-3 w-2/3" />
      </div>
    ))}
  </>
);
