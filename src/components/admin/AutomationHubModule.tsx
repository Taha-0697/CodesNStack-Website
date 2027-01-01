import React, { useMemo, useState } from 'react';
import {
  Zap,
  Mail,
  Megaphone,
  Search,
  Download,
  Copy,
  Check,
  ExternalLink,
  CheckCircle2,
  Clock,
  Globe,
  Phone,
  Workflow,
  AlertCircle
} from 'lucide-react';
import type { AdCampaign, Inquiry } from '../../types';

interface AutomationHubModuleProps {
  inquiries: Inquiry[];
  adCampaigns: AdCampaign[];
}

interface AutomationRule {
  id: string;
  channel: 'leads' | 'email' | 'marketing' | 'seo';
  name: string;
  trigger: string;
  action: string;
  enabled: boolean;
}

const DEFAULT_RULES: AutomationRule[] = [
  {
    id: 'rule-lead-webhook',
    channel: 'leads',
    name: 'Instant Lead Router',
    trigger: 'inquiry.created',
    action: 'POST to n8n webhook + log CRM status "new"',
    enabled: true,
  },
  {
    id: 'rule-lead-status',
    channel: 'leads',
    name: 'Pipeline Stage Alert',
    trigger: 'inquiry.status_updated',
    action: 'Notify sales owner & queue follow-up task',
    enabled: true,
  },
  {
    id: 'rule-email-confirm',
    channel: 'email',
    name: 'Lead Auto-Acknowledgement',
    trigger: 'Contact / Quote form submitted',
    action: 'Send branded confirmation email via EmailJS',
    enabled: true,
  },
  {
    id: 'rule-email-admin',
    channel: 'email',
    name: 'Internal Sales Notification',
    trigger: 'inquiry.created',
    action: 'Send structured lead brief to admin inbox',
    enabled: true,
  },
  {
    id: 'rule-email-followup',
    channel: 'email',
    name: '48h Follow-Up Sequence',
    trigger: 'lead.followup_due (status = new)',
    action: 'Trigger n8n reminder email draft for sales team',
    enabled: false,
  },
  {
    id: 'rule-mkt-publish',
    channel: 'marketing',
    name: 'Omnichannel Post Fan-Out',
    trigger: 'marketing.post_published',
    action: 'Broadcast approved post to LinkedIn, Meta & X via n8n',
    enabled: true,
  },
  {
    id: 'rule-seo-meta',
    channel: 'seo',
    name: 'Dynamic Route Meta & Canonical Sync',
    trigger: 'SPA route or language switch',
    action: 'Update title, description, OG tags, canonical & robots',
    enabled: true,
  },
  {
    id: 'rule-seo-audit',
    channel: 'seo',
    name: 'Automated SEO & Sitemap Check',
    trigger: 'CI / npm run seo:audit',
    action: 'Validate JSON-LD, phone (+96874198879), sitemap & robots.txt',
    enabled: true,
  },
  {
    id: 'rule-ai-multillm-router',
    channel: 'marketing',
    name: 'Multi-LLM Expert Copywriter & Auto-Failover',
    trigger: 'Scheduled every 8h / manual dispatch',
    action: 'Route through OpenCode AI, NVIDIA, Groq, OpenRouter Free Pool, Gemini, Mistral, DeepSeek & OpenAI; switch instantly on errors/quotas and log failover audit',
    enabled: true,
  },
  {
    id: 'rule-ai-trend-research',
    channel: 'marketing',
    name: 'Live Website & World Trend Intelligence',
    trigger: 'Before every campaign draft',
    action: 'Analyze recent published history, live codesnstack.com metadata, and global tech/AI headlines to write distinct, non-repetitive B2B posts',
    enabled: true,
  },
  {
    id: 'rule-ai-video-reel',
    channel: 'marketing',
    name: '3D Story MP4 & Social Video Publishing',
    trigger: 'On every social campaign run',
    action: 'Generate a narrated portrait MP4 with local Blender, eSpeak NG and FFmpeg; attempt Facebook video, Instagram Reel and LinkedIn video publication with per-platform status reporting',
    enabled: true,
  },
  {
    id: 'rule-social-native-media',
    channel: 'marketing',
    name: 'Native Photo Upload & Hashtag Pack',
    trigger: 'After assets commit to GitHub',
    action: 'Publish image/text content to Facebook, Instagram and LinkedIn after assets are committed; attempt native video/Reel publishing independently on each platform',
    enabled: true,
  },
  {
    id: 'rule-gbp-marketing-posts',
    channel: 'marketing',
    name: 'Google Business Profile Marketing Updates',
    trigger: 'Scheduled every 8h (google-posts-daily.yml)',
    action: 'Rotate across all 9 service pages, generate SEO-rich GBP copy + branded PNG, and auto-publish when GBP credentials are set',
    enabled: true,
  },
  {
    id: 'rule-social-eod-email',
    channel: 'email',
    name: 'End-of-Day Report & Pending (>15m) Alert',
    trigger: 'Post-publish status check',
    action: 'Email per-run post, video and provider status with links to workflow artifacts and AI model failover details',
    enabled: true,
  },
  {
    id: 'rule-seo-prerender',
    channel: 'seo',
    name: 'Static Per-Route Canonical Pre-Rendering',
    trigger: 'On every production build (vercel-build)',
    action: 'Emit dedicated HTML files per route (16 paths) with exact <link rel="canonical">, meta tags & robots directives',
    enabled: true,
  },
  {
    id: 'rule-seo-indexing-ping',
    channel: 'seo',
    name: '8-Hour Indexing Health & Search Console Report',
    trigger: 'Scheduled every 8h (seo-daily.yml)',
    action: 'Verify sitemap URLs and canonicals, submit healthy URLs to IndexNow, and report Search Console query/page performance when configured',
    enabled: true,
  },
  {
    id: 'rule-seo-content-writer',
    channel: 'seo',
    name: 'AI SEO Articles & Technical Guidance',
    trigger: 'Scheduled every 8h (seo-daily.yml)',
    action: 'Use measured Search Console queries to draft one grounded article per run, validate its structure, publish static HTML and update the sitemap; skip when Search Console has no eligible opportunity',
    enabled: true,
  },
  {
    id: 'rule-reviews-sync',
    channel: 'leads',
    name: '8-Hour Google & Social Reviews Auto-Sync',
    trigger: 'Scheduled every 8h (reviews-sync-8h.yml)',
    action: 'Pull verified reviews & feedback from Google Places, Facebook & Instagram into database while hiding unapproved/client names',
    enabled: true,
  },
];

const GBP_CHECKLIST = [
  'Sign in to business.google.com and click "Manage now"',
  'Business name: CodesNStack | Category: Software company',
  'Primary phone: +968 7419 8879 (matches website JSON-LD & Contact)',
  'Website: https://codesnstack.com | HQ: New Work Business Center, Oman Avenues Mall, Muscat (remote worldwide: PK, UAE, UK, USA, DE, MY)',
  'Complete Google verification (SMS/call/video) to unlock public listing',
  'Paste your verified Google Review link into Admin → System Settings',
];

function exportLeadsCsv(inquiries: Inquiry[]): void {
  const headers = ['ID', 'Name', 'Email', 'Phone', 'Company', 'Service', 'Budget', 'Status', 'Created'];
  const escape = (val: unknown) => `"${String(val ?? '').replace(/"/g, '""')}"`;
  const rows = inquiries.map((i) => [
    i.id,
    i.name,
    i.email,
    i.phone ?? '',
    i.company ?? '',
    i.serviceType ?? '',
    i.budget ?? '',
    i.status ?? 'new',
    i.createdAt ?? '',
  ]);
  const csv = [headers, ...rows].map((r) => r.map(escape).join(',')).join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `codesnstack-leads-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

export const AutomationHubModule: React.FC<AutomationHubModuleProps> = ({
  inquiries,
  adCampaigns,
}) => {
  const [rules, setRules] = useState<AutomationRule[]>(DEFAULT_RULES);
  const [filter, setFilter] = useState<'all' | AutomationRule['channel']>('all');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const emailReady = Boolean(
    import.meta.env.VITE_EMAILJS_SERVICE_ID && import.meta.env.VITE_EMAILJS_PUBLIC_KEY
  );

  const stats = useMemo(() => {
    const newLeads = inquiries.filter((i) => (i.status || 'new') === 'new').length;
    const activeCampaigns = adCampaigns.filter((c) => c.status === 'active').length;
    const enabledRules = rules.filter((r) => r.enabled).length;
    return { newLeads, activeCampaigns, enabledRules };
  }, [inquiries, adCampaigns, rules]);

  const visibleRules = useMemo(
    () => (filter === 'all' ? rules : rules.filter((r) => r.channel === filter)),
    [rules, filter]
  );

  const toggleRule = (id: string) => {
    setRules((prev) => prev.map((r) => (r.id === id ? { ...r, enabled: !r.enabled } : r)));
  };

  const copyText = (key: string, text: string) => {
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1800);
  };

  const sampleWebhookPayload = JSON.stringify(
    {
      event: 'inquiry.created',
      source: 'codesnstack-website',
      data: {
        fullName: 'Sample Client',
        email: 'client@company.com',
        phone: '+968 7419 8879',
        serviceInterest: 'Custom ERP',
        status: 'new',
      },
    },
    null,
    2
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Zap className="w-5 h-5 text-cyan-500" />
            <span>Automation Center — Marketing, Email, Leads & SEO</span>
          </h2>
          <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
            Unified orchestration powered by EmailJS, n8n webhook templates, dynamic SEO meta sync, and Google Business Profile readiness.
          </p>
        </div>
        <button
          type="button"
          onClick={() => exportLeadsCsv(inquiries)}
          className="btn-secondary-outline px-3.5 py-2 rounded-xl text-xs inline-flex items-center gap-2 self-start sm:self-auto"
        >
          <Download className="w-3.5 h-3.5" />
          <span>Export Leads CSV ({inquiries.length})</span>
        </button>
      </div>

      {/* KPI Bento Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="surface-bento accent-hairline rounded-2xl p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
            <Workflow className="w-3.5 h-3.5 text-cyan-500" />
            Active Automations
          </div>
          <div className="text-2xl font-bold mt-1 admin-metric-value-blue">
            {stats.enabledRules} / {rules.length}
          </div>
        </div>
        <div className="surface-bento rounded-2xl p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5 text-amber-500" />
            New Leads Awaiting Follow-Up
          </div>
          <div className="text-2xl font-bold mt-1 admin-metric-value-amber">
            {stats.newLeads}
          </div>
        </div>
        <div className="surface-bento rounded-2xl p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
            <Megaphone className="w-3.5 h-3.5 text-emerald-500" />
            Active Ad Campaigns
          </div>
          <div className="text-2xl font-bold mt-1 admin-metric-value-green">
            {stats.activeCampaigns}
          </div>
        </div>
        <div className="surface-bento rounded-2xl p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
            <Mail className="w-3.5 h-3.5 text-indigo-500" />
            EmailJS Status
          </div>
          <div className="mt-2">
            {emailReady ? (
              <span className="status-pill-active px-2.5 py-1 rounded-full text-xs font-semibold inline-flex items-center gap-1">
                <CheckCircle2 className="w-3 h-3" /> Configured
              </span>
            ) : (
              <span className="status-pill-paused px-2.5 py-1 rounded-full text-xs font-semibold inline-flex items-center gap-1">
                <AlertCircle className="w-3 h-3" /> Env Keys Needed
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Filter Pills + Rules Grid */}
      <div className="surface-bento rounded-2xl overflow-hidden">
        <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">Automation Rules Matrix</h3>
          <div className="flex flex-wrap gap-1.5">
            {(['all', 'leads', 'email', 'marketing', 'seo'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setFilter(tab)}
                className={`px-3 py-1 rounded-lg text-xs font-semibold capitalize transition-colors ${
                  filter === tab
                    ? 'bg-indigo-600 text-white'
                    : 'bg-slate-100 dark:bg-slate-800/80 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="admin-data-table w-full text-left text-xs">
            <thead>
              <tr className="text-slate-600 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
                <th className="px-4 py-3 font-semibold">Rule</th>
                <th className="px-4 py-3 font-semibold">Channel</th>
                <th className="px-4 py-3 font-semibold">Trigger</th>
                <th className="px-4 py-3 font-semibold">Automated Action</th>
                <th className="px-4 py-3 font-semibold text-right">Preview State</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/70 dark:divide-slate-800/70">
              {visibleRules.map((rule) => (
                <tr key={rule.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                  <td className="px-4 py-3 font-semibold text-slate-900 dark:text-white">{rule.name}</td>
                  <td className="px-4 py-3">
                    <span className="status-pill-ready px-2 py-0.5 rounded-full uppercase text-[10px] font-bold">
                      {rule.channel}
                    </span>
                  </td>
                  <td className="px-4 py-3 font-mono text-slate-600 dark:text-slate-300">{rule.trigger}</td>
                  <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{rule.action}</td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => toggleRule(rule.id)}
                      className={`px-2.5 py-1 rounded-full text-[11px] font-bold cursor-pointer ${
                        rule.enabled ? 'status-pill-active' : 'status-pill-paused'
                      }`}
                    >
                      {rule.enabled ? 'Enabled' : 'Paused'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Bottom Two-Column: n8n Payload + Google Business Profile Checklist */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="surface-bento rounded-2xl p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Search className="w-4 h-4 text-cyan-500" />
              <span>n8n Webhook Test Payload</span>
            </h3>
            <button
              type="button"
              onClick={() => copyText('payload', sampleWebhookPayload)}
              className="btn-secondary-outline px-2.5 py-1 rounded-lg text-[11px] inline-flex items-center gap-1"
            >
              {copiedKey === 'payload' ? <Check className="w-3 h-3 text-emerald-500" /> : <Copy className="w-3 h-3" />}
              <span>{copiedKey === 'payload' ? 'Copied' : 'Copy JSON'}</span>
            </button>
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-400">
            Import <code className="font-mono">n8n/codesnstack-marketing-email-seo-automation.json</code> into n8n and set <code className="font-mono">N8N_WEBHOOK_URL</code> in Vercel env.
          </p>
          <pre className="rounded-xl bg-slate-950 text-slate-200 p-3 text-[11px] font-mono overflow-x-auto border border-slate-800">
            {sampleWebhookPayload}
          </pre>
        </div>

        <div className="surface-bento rounded-2xl p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Globe className="w-4 h-4 text-emerald-500" />
              <span>Google Business Profile Launch Checklist</span>
            </h3>
            <a
              href="https://business.google.com"
              target="_blank"
              rel="noreferrer"
              className="btn-secondary-outline px-2.5 py-1 rounded-lg text-[11px] inline-flex items-center gap-1"
            >
              <span>Open Google</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>
          <div className="flex items-center gap-2 text-xs font-mono text-emerald-700 dark:text-emerald-400">
            <Phone className="w-3.5 h-3.5" />
            <span>Schema phone synced: +968 7419 8879</span>
          </div>
          <ul className="space-y-1.5 text-xs text-slate-700 dark:text-slate-300">
            {GBP_CHECKLIST.map((item) => (
              <li key={item} className="flex items-start gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-cyan-500 shrink-0 mt-0.5" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
};
