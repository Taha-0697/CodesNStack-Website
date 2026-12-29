import React, { useEffect, useState } from 'react';
import { StorySlideListSkeleton } from '../common/Skeleton';
import { Film, Plus, Save, Trash2, RefreshCw, Edit3, X } from 'lucide-react';

interface StoryStep {
  step: string;
  label: { en: string; ar: string };
  detail: { en: string; ar: string };
}

interface StorySlideItem {
  id: string;
  iconKey: string;
  accent: string;
  badge: { en: string; ar: string };
  title: { en: string; ar: string };
  summary: { en: string; ar: string };
  impact: { en: string; ar: string };
  steps: StoryStep[];
  displayOrder: number;
  isActive?: boolean;
}

const DEFAULT_ACCENTS = [
  { label: 'Cyan / Blue', value: 'from-cyan-500/25 via-blue-500/15 to-indigo-500/25 border-cyan-400/35' },
  { label: 'Emerald / Teal', value: 'from-emerald-500/25 via-teal-500/15 to-cyan-500/25 border-emerald-400/35' },
  { label: 'Pink / Purple', value: 'from-pink-500/25 via-purple-500/15 to-indigo-500/25 border-pink-400/35' },
  { label: 'Amber / Rose', value: 'from-amber-500/25 via-orange-500/15 to-rose-500/25 border-amber-400/35' },
];

function createEmptySlide(order: number): StorySlideItem {
  return {
    id: `slide-${Date.now()}`,
    iconKey: 'globe',
    accent: DEFAULT_ACCENTS[0].value,
    badge: { en: `0${order} • New Chapter`, ar: `٠${order} • فصل جديد` },
    title: { en: '', ar: '' },
    summary: { en: '', ar: '' },
    impact: { en: '', ar: '' },
    steps: [
      { step: '1', label: { en: '', ar: '' }, detail: { en: '', ar: '' } },
      { step: '2', label: { en: '', ar: '' }, detail: { en: '', ar: '' } },
      { step: '3', label: { en: '', ar: '' }, detail: { en: '', ar: '' } },
      { step: '4', label: { en: '', ar: '' }, detail: { en: '', ar: '' } },
    ],
    displayOrder: order,
    isActive: true,
  };
}

export const StorySlidesManager: React.FC = () => {
  const [slides, setSlides] = useState<StorySlideItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<StorySlideItem | null>(null);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const loadSlides = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/b2b/story-slides');
      if (res.ok) {
        const data = await res.json();
        setSlides(Array.isArray(data) ? data : []);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let cancelled = false;
    fetch('/api/b2b/story-slides')
      .then((res) => (res.ok ? res.json() : []))
      .then((data) => {
        if (!cancelled) setSlides(Array.isArray(data) ? data : []);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing || !editing.id.trim() || !editing.title.en.trim()) {
      setMessage('Slide ID and English Title are required.');
      return;
    }
    setSaving(true);
    setMessage(null);
    try {
      const res = await fetch(`/api/b2b/story-slides/${encodeURIComponent(editing.id.trim())}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(editing),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        setMessage(err.error || 'Failed to save slide. Make sure you are signed in.');
        return;
      }
      setMessage(`Saved slide "${editing.id}" to Neon DB.`);
      setEditing(null);
      await loadSlides();
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    const res = await fetch(`/api/b2b/story-slides/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      credentials: 'include',
    });
    if (res.ok) {
      setMessage(`Deleted slide "${id}".`);
      if (editing?.id === id) setEditing(null);
      await loadSlides();
    } else {
      setMessage('Failed to delete slide.');
    }
  };

  const updateStep = (idx: number, field: 'label' | 'detail', lang: 'en' | 'ar', val: string) => {
    if (!editing) return;
    const nextSteps = editing.steps.map((s, i) =>
      i === idx ? { ...s, [field]: { ...s[field], [lang]: val } } : s
    );
    setEditing({ ...editing, steps: nextSteps });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Film className="w-5 h-5 text-cyan-500" />
            <span>Hero Story Slides Manager (Neon DB)</span>
          </h2>
          <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
            Edit the animated explainer reel chapters shown on the homepage. Changes sync live from PostgreSQL.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void loadSlides()}
            className="btn-secondary-outline px-3 py-2 rounded-xl text-xs inline-flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Refresh</span>
          </button>
          <button
            type="button"
            onClick={() => setEditing(createEmptySlide(slides.length + 1))}
            className="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>New Chapter</span>
          </button>
        </div>
      </div>

      {message && (
        <div className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-indigo-50 dark:bg-indigo-950/50 text-indigo-800 dark:text-indigo-200 border border-indigo-200 dark:border-indigo-800">
          {message}
        </div>
      )}

      {/* List */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {loading ? (
          <StorySlideListSkeleton />
        ) : slides.length === 0 ? (
          <div className="text-xs text-slate-500">No story slides found in database.</div>
        ) : (
          slides.map((s) => (
            <div key={s.id} className="surface-bento rounded-2xl p-4 space-y-2">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="text-[10px] font-mono font-bold text-indigo-600 dark:text-cyan-400">
                    #{s.displayOrder} • {s.id}
                  </span>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">{s.title.en}</h3>
                  <p className="text-[11px] text-slate-600 dark:text-slate-400 line-clamp-2">{s.summary.en}</p>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => setEditing(s)}
                    aria-label={`Edit ${s.id}`}
                    className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-indigo-100 dark:hover:bg-indigo-900/50 text-slate-700 dark:text-slate-200 cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleDelete(s.id)}
                    aria-label={`Delete ${s.id}`}
                    className="p-1.5 rounded-lg bg-red-50 dark:bg-red-950/50 hover:bg-red-100 text-red-600 dark:text-red-400 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
              <div className="text-[11px] text-emerald-700 dark:text-emerald-400 font-medium">
                {s.steps?.length || 0} steps • {s.badge.en}
              </div>
            </div>
          ))
        )}
      </div>

      {/* Editor Form */}
      {editing && (
        <form onSubmit={handleSave} className="surface-bento rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Edit Chapter: <code className="font-mono">{editing.id}</code>
            </h3>
            <button
              type="button"
              onClick={() => setEditing(null)}
              aria-label="Close editor"
              className="p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-3 text-xs">
            <input
              type="text"
              value={editing.id}
              onChange={(e) => setEditing({ ...editing, id: e.target.value })}
              placeholder="ID (e.g. website)"
              aria-label="Slide ID"
              className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-dark-950 border border-slate-200 dark:border-slate-700"
            />
            <select
              value={editing.iconKey}
              onChange={(e) => setEditing({ ...editing, iconKey: e.target.value })}
              aria-label="Slide Icon"
              className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-dark-950 border border-slate-200 dark:border-slate-700"
            >
              <option value="globe">Globe (Website)</option>
              <option value="smartphone">Smartphone (App)</option>
              <option value="share2">Share (Social)</option>
              <option value="trending-up">Trending (Tech)</option>
            </select>
            <select
              value={editing.accent}
              onChange={(e) => setEditing({ ...editing, accent: e.target.value })}
              aria-label="Slide Accent"
              className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-dark-950 border border-slate-200 dark:border-slate-700"
            >
              {DEFAULT_ACCENTS.map((a) => (
                <option key={a.label} value={a.value}>{a.label}</option>
              ))}
            </select>
            <input
              type="number"
              value={editing.displayOrder}
              onChange={(e) => setEditing({ ...editing, displayOrder: Number(e.target.value) })}
              placeholder="Order"
              aria-label="Display Order"
              className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-dark-950 border border-slate-200 dark:border-slate-700"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
            <input
              type="text"
              value={editing.badge.en}
              onChange={(e) => setEditing({ ...editing, badge: { ...editing.badge, en: e.target.value } })}
              placeholder="Badge (EN)"
              className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-dark-950 border border-slate-200 dark:border-slate-700"
            />
            <input
              type="text"
              value={editing.badge.ar}
              onChange={(e) => setEditing({ ...editing, badge: { ...editing.badge, ar: e.target.value } })}
              placeholder="Badge (AR)"
              className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-dark-950 border border-slate-200 dark:border-slate-700"
            />
            <input
              type="text"
              required
              value={editing.title.en}
              onChange={(e) => setEditing({ ...editing, title: { ...editing.title, en: e.target.value } })}
              placeholder="Title (EN)"
              aria-label="Slide Title EN"
              className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-dark-950 border border-slate-200 dark:border-slate-700"
            />
            <input
              type="text"
              value={editing.title.ar}
              onChange={(e) => setEditing({ ...editing, title: { ...editing.title, ar: e.target.value } })}
              placeholder="Title (AR)"
              className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-dark-950 border border-slate-200 dark:border-slate-700"
            />
            <textarea
              rows={2}
              value={editing.summary.en}
              onChange={(e) => setEditing({ ...editing, summary: { ...editing.summary, en: e.target.value } })}
              placeholder="Summary (EN)"
              className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-dark-950 border border-slate-200 dark:border-slate-700"
            />
            <textarea
              rows={2}
              value={editing.summary.ar}
              onChange={(e) => setEditing({ ...editing, summary: { ...editing.summary, ar: e.target.value } })}
              placeholder="Summary (AR)"
              className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-dark-950 border border-slate-200 dark:border-slate-700"
            />
            <input
              type="text"
              value={editing.impact.en}
              onChange={(e) => setEditing({ ...editing, impact: { ...editing.impact, en: e.target.value } })}
              placeholder="Impact Outcome (EN)"
              className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-dark-950 border border-slate-200 dark:border-slate-700"
            />
            <input
              type="text"
              value={editing.impact.ar}
              onChange={(e) => setEditing({ ...editing, impact: { ...editing.impact, ar: e.target.value } })}
              placeholder="Impact Outcome (AR)"
              className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-dark-950 border border-slate-200 dark:border-slate-700"
            />
          </div>

          <div className="space-y-2">
            <div className="text-xs font-bold text-slate-900 dark:text-white">4 Animated Steps</div>
            {editing.steps.map((st, idx) => (
              <div key={st.step} className="grid grid-cols-1 md:grid-cols-4 gap-2 text-xs">
                <input
                  type="text"
                  value={st.label.en}
                  onChange={(e) => updateStep(idx, 'label', 'en', e.target.value)}
                  placeholder={`Step ${idx + 1} Label (EN)`}
                  className="px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-dark-950 border border-slate-200 dark:border-slate-700"
                />
                <input
                  type="text"
                  value={st.detail.en}
                  onChange={(e) => updateStep(idx, 'detail', 'en', e.target.value)}
                  placeholder={`Step ${idx + 1} Detail (EN)`}
                  className="px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-dark-950 border border-slate-200 dark:border-slate-700"
                />
                <input
                  type="text"
                  value={st.label.ar}
                  onChange={(e) => updateStep(idx, 'label', 'ar', e.target.value)}
                  placeholder={`Step ${idx + 1} Label (AR)`}
                  className="px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-dark-950 border border-slate-200 dark:border-slate-700"
                />
                <input
                  type="text"
                  value={st.detail.ar}
                  onChange={(e) => updateStep(idx, 'detail', 'ar', e.target.value)}
                  placeholder={`Step ${idx + 1} Detail (AR)`}
                  className="px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-dark-950 border border-slate-200 dark:border-slate-700"
                />
              </div>
            ))}
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="btn-secondary-outline px-4 py-2 rounded-xl text-xs cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{saving ? 'Saving...' : 'Save Chapter to DB'}</span>
            </button>
          </div>
        </form>
      )}
    </div>
  );
};
