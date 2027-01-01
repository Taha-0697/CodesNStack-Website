import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, BookOpen, Bot, Cloud, Layers, Search, ShieldCheck, ShoppingBag, Smartphone } from 'lucide-react';

export interface BlogArticle {
  slug: string;
  title: string;
  description: string;
  topic?: string;
  topicSlug?: string;
  targetQuery?: string;
  publishedAt?: string;
  wordCount?: number;
  keywords?: string[];
  introduction?: string;
  sections?: Array<{ heading: string; paragraphs: string[] }>;
  conclusion?: string;
  links?: Array<{ label: string; path: string }>;
}

const TOPICS = [
  { slug: 'custom-erp-odoo', name: 'Custom ERP & Odoo', desc: 'Spreadsheets to custom ERPs, Odoo accounting, and multi-branch control.', icon: Layers },
  { slug: 'ai-agents-automation', name: 'AI Agents & Automation', desc: '24/7 AI chatbots, RAG knowledge bases, WhatsApp & n8n workflows.', icon: Bot },
  { slug: 'web-mobile-apps', name: 'Web & Mobile Apps', desc: 'High-performance SaaS portals, mobile apps & bilingual dashboards.', icon: Smartphone },
  { slug: 'cloud-devops', name: 'Cloud & DevOps', desc: 'Zero-downtime migrations, CI/CD, database indexing & reliability.', icon: Cloud },
  { slug: 'ecommerce-growth', name: 'E-Commerce & Growth', desc: 'Shopify & WooCommerce ERP sync, checkout speed & conversion.', icon: ShoppingBag },
  { slug: 'seo-security-qa', name: 'SEO, Security & QA', desc: 'Technical SEO, Core Web Vitals, OWASP hardening & Playwright QA.', icon: ShieldCheck },
];

function inferTopicSlug(a: BlogArticle): string {
  if (a.topicSlug && TOPICS.some((t) => t.slug === a.topicSlug)) return a.topicSlug;
  const hay = `${a.title} ${a.targetQuery || ''}`.toLowerCase();
  if (/ai|chatbot|rag|n8n|automation|whatsapp/.test(hay)) return 'ai-agents-automation';
  if (/web|mobile|dashboard|mvp|stack|vitals/.test(hay)) return 'web-mobile-apps';
  if (/cloud|devops|database|index|backup|legacy|zero-downtime/.test(hay)) return 'cloud-devops';
  if (/shopify|woocommerce|ecommerce|store|conversion/.test(hay)) return 'ecommerce-growth';
  if (/seo|owasp|security|playwright|test/.test(hay)) return 'seo-security-qa';
  return 'custom-erp-odoo';
}

interface BlogPageProps {
  onBack: () => void;
  onOpenQuote: (serviceName?: string) => void;
}

export const BlogPage: React.FC<BlogPageProps> = ({ onBack, onOpenQuote }) => {
  const [articles, setArticles] = useState<BlogArticle[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [activeTopic, setActiveTopic] = useState<string | null>(null);
  const [activeSlug, setActiveSlug] = useState<string | null>(null);

  useEffect(() => {
    const syncSubRoute = () => {
      const p = window.location.pathname.replace(/\/+$/, '');
      if (p.startsWith('/blog/topics/')) {
        setActiveTopic(p.replace('/blog/topics/', '') || null);
        setActiveSlug(null);
      } else if (p.startsWith('/blog/') && p !== '/blog') {
        setActiveSlug(p.replace('/blog/', '') || null);
        setActiveTopic(null);
      } else {
        setActiveTopic(null);
        setActiveSlug(null);
      }
    };
    syncSubRoute();
    window.addEventListener('popstate', syncSubRoute);
    return () => window.removeEventListener('popstate', syncSubRoute);
  }, []);

  useEffect(() => {
    fetch('/blog/index.json')
      .then((r) => (r.ok ? r.json() : []))
      .then((data) => setArticles(Array.isArray(data) ? data : []))
      .catch(() => setArticles([]))
      .finally(() => setLoading(false));
  }, []);

  const openPath = (nextPath: string, topic: string | null, slug: string | null) => {
    history.pushState(null, '', nextPath);
    setActiveTopic(topic);
    setActiveSlug(slug);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const activeArticle = useMemo(
    () => (activeSlug ? articles.find((a) => a.slug === activeSlug) || null : null),
    [articles, activeSlug]
  );

  const visibleArticles = useMemo(() => {
    const q = query.trim().toLowerCase();
    return articles.filter((a) => {
      if (activeTopic && inferTopicSlug(a) !== activeTopic) return false;
      if (!q) return true;
      return `${a.title} ${a.description} ${(a.keywords || []).join(' ')}`.toLowerCase().includes(q);
    });
  }, [articles, activeTopic, query]);

  if (activeArticle) {
    return (
      <section className="max-w-4xl mx-auto px-4 sm:px-6 pt-28 pb-20">
        <button
          onClick={() => openPath('/blog/', null, null)}
          className="inline-flex items-center gap-2 text-sm font-semibold text-brand-500 hover:text-brand-400 mb-6"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Blog Topics
        </button>
        <article className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-10 shadow-sm">
          <div className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-3">
            {(activeArticle.publishedAt || '').slice(0, 10)} · {activeArticle.wordCount || 600} words
          </div>
          <h1 className="text-2xl sm:text-4xl font-extrabold text-slate-900 dark:text-white leading-tight mb-4">
            {activeArticle.title}
          </h1>
          <p className="text-base sm:text-lg text-slate-600 dark:text-slate-300 mb-6">
            {activeArticle.introduction || activeArticle.description}
          </p>
          {(activeArticle.keywords || []).length > 0 && (
            <div className="flex flex-wrap gap-2 mb-8">
              {(activeArticle.keywords || []).map((kw) => (
                <span key={kw} className="px-2.5 py-1 text-xs font-medium rounded-full bg-brand-500/10 text-brand-600 dark:text-brand-300">
                  #{kw}
                </span>
              ))}
            </div>
          )}
          <div className="space-y-6">
            {(activeArticle.sections || []).map((sec) => (
              <div key={sec.heading}>
                <h2 className="text-xl font-bold text-slate-900 dark:text-white mb-2">{sec.heading}</h2>
                {sec.paragraphs.map((p, idx) => (
                  <p key={idx} className="text-slate-700 dark:text-slate-300 leading-relaxed mb-3">{p}</p>
                ))}
              </div>
            ))}
          </div>
          {activeArticle.conclusion && (
            <div className="mt-8 pt-6 border-t border-slate-200 dark:border-slate-800">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white mb-2">Key Takeaway</h2>
              <p className="text-slate-700 dark:text-slate-300 leading-relaxed">{activeArticle.conclusion}</p>
            </div>
          )}
          <div className="mt-8 flex flex-wrap gap-3">
            <button
              onClick={() => onOpenQuote(activeArticle.title)}
              className="px-5 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-500 text-white text-sm font-semibold"
            >
              Discuss This Solution
            </button>
            <button
              onClick={() => openPath('/blog/', null, null)}
              className="px-5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-sm font-semibold"
            >
              Explore More Topics
            </button>
          </div>
        </article>
      </section>
    );
  }

  const activeTopicObj = TOPICS.find((t) => t.slug === activeTopic);

  return (
    <section className="max-w-6xl mx-auto px-4 sm:px-6 pt-28 pb-20">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div>
          <button onClick={onBack} className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-500 mb-3">
            <ArrowLeft className="w-3.5 h-3.5" /> Home
          </button>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white">
            {activeTopicObj ? activeTopicObj.name : 'Tech, AI & Software Blogs'}
          </h1>
          <p className="text-slate-600 dark:text-slate-400 mt-2 max-w-2xl">
            {activeTopicObj
              ? activeTopicObj.desc
              : 'SEO-researched guides published automatically every 8 hours across ERPs, AI automation, web & mobile apps, cloud DevOps, and growth.'}
          </p>
        </div>
        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search blogs or keywords..."
            className="w-full pl-9 pr-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
          />
        </div>
      </div>

      {/* Topic Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-10">
        {TOPICS.map((t) => {
          const Icon = t.icon;
          const count = articles.filter((a) => inferTopicSlug(a) === t.slug).length;
          const selected = activeTopic === t.slug;
          return (
            <button
              key={t.slug}
              onClick={() => openPath(selected ? '/blog/' : `/blog/topics/${t.slug}/`, selected ? null : t.slug, null)}
              className={`text-left p-5 rounded-2xl border transition-all ${
                selected
                  ? 'border-brand-500 bg-brand-500/10'
                  : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-brand-400'
              }`}
            >
              <div className="flex items-center justify-between mb-3">
                <span className="p-2 rounded-xl bg-brand-500/15 text-brand-500">
                  <Icon className="w-5 h-5" />
                </span>
                <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  {count} {count === 1 ? 'post' : 'posts'}
                </span>
              </div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">{t.name}</h2>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">{t.desc}</p>
            </button>
          );
        })}
      </div>

      {activeTopicObj && (
        <button
          onClick={() => openPath('/blog/', null, null)}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-500 mb-6"
        >
          <ArrowLeft className="w-4 h-4" /> Show All Blog Topics
        </button>
      )}

      {/* Articles Grid */}
      {loading ? (
        <div className="text-center py-12 text-slate-500">Loading blogs...</div>
      ) : visibleArticles.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 p-10 text-center">
          <BookOpen className="w-8 h-8 text-brand-500 mx-auto mb-3" />
          <p className="font-semibold text-slate-900 dark:text-white">No articles published for this filter yet.</p>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Automated SEO workflows generate up to 5 new articles every 8 hours under <code>/blog/</code>.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {visibleArticles.map((article) => (
            <button
              key={article.slug}
              onClick={() => openPath(`/blog/${article.slug}/`, null, article.slug)}
              className="text-left p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-brand-400 transition-all flex flex-col justify-between"
            >
              <div>
                <div className="text-xs font-semibold text-brand-500 mb-2">
                  {article.topic || 'Engineering'} · {(article.publishedAt || '').slice(0, 10)}
                </div>
                <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-2">{article.title}</h3>
                <p className="text-sm text-slate-600 dark:text-slate-400">{article.description}</p>
              </div>
              <span className="inline-flex items-center gap-1 text-xs font-bold text-brand-500 mt-4">
                Read article <ArrowRight className="w-3.5 h-3.5" />
              </span>
            </button>
          ))}
        </div>
      )}
    </section>
  );
};
