import React, { useState } from 'react';
import { Trash2, ShieldCheck, Mail, CheckCircle2, Clock } from 'lucide-react';

interface DataDeletionPageProps {
  onBack: () => void;
}

/**
 * Hidden route (/data-deletion) for Meta App Review & Publishing compliance.
 * Intentionally unlinked from Navbar, Footer, and sitemap.xml, and marked noindex.
 */
export const DataDeletionPage: React.FC<DataDeletionPageProps> = ({ onBack }) => {
  const [contactValue, setContactValue] = useState('');
  const [details, setDetails] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!contactValue.trim()) return;
    setSubmitted(true);
  };

  return (
    <section className="py-12 sm:py-16 section-surface-1 min-h-screen transition-colors">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="rounded-3xl p-7 sm:p-10 bg-gradient-to-br from-[#060913] via-[#131B36] to-[#0B1F3A] text-white border border-slate-700/60 shadow-xl space-y-3">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-500/15 border border-cyan-400/30 text-[11px] font-mono font-bold text-cyan-300">
            <Trash2 className="w-3.5 h-3.5" />
            <span>USER DATA DELETION INSTRUCTIONS</span>
          </div>
          <h1 className="text-3xl font-black tracking-tight">
            Data Deletion Request — CodesNStack
          </h1>
          <p className="text-sm text-slate-300 leading-relaxed">
            In accordance with Meta Platform Policies (WhatsApp Business, Facebook, and Instagram integrations) and applicable privacy regulations, you may request permanent deletion of your personal data held by CodesNStack (operated by Combined Works Trading Limited Liability Company (LLC), Sultanate of Oman) at any time.
          </p>
        </div>

        <div className="glass-panel rounded-2xl p-6 border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 space-y-4 text-sm text-slate-700 dark:text-slate-300">
          <h2 className="text-lg font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-emerald-500" />
            <span>How to Delete Your Data</span>
          </h2>
          <ol className="list-decimal pl-5 space-y-2 leading-relaxed">
            <li>
              <strong>Option 1 — Email Request (Recommended):</strong> Send an email to{' '}
              <a
                href="mailto:contact@codesnstack.com?subject=User%20Data%20Deletion%20Request"
                className="font-bold text-indigo-600 dark:text-cyan-400 underline"
              >
                contact@codesnstack.com
              </a>{' '}
              with the subject <code>User Data Deletion Request</code> and include the phone number (with country code), email address, or Facebook/Instagram handle associated with your messages.
            </li>
            <li>
              <strong>Option 2 — Remove App Access in Meta:</strong> Open your Facebook/Instagram <strong>Settings → Security and Login → Apps and Websites</strong>, select <strong>CodesNStack</strong>, and click <strong>Remove</strong>.
            </li>
            <li>
              <strong>Option 3 — Submit Online Below:</strong> Use the quick request form below to prepare your deletion request.
            </li>
          </ol>

          <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-indigo-50/70 dark:bg-slate-800/70 border border-indigo-200/80 dark:border-slate-700 text-xs">
            <Clock className="w-4 h-4 text-indigo-600 dark:text-cyan-400 shrink-0 mt-0.5" />
            <span>
              <strong>Processing Time:</strong> Verified requests are permanently removed from our active systems (including chat logs, inquiry records, and messaging metadata) within <strong>15 business days</strong>, except where retention is strictly required by law.
            </span>
          </div>
        </div>

        <div className="glass-panel rounded-2xl p-6 border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 space-y-4">
          <h2 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
            <Mail className="w-4 h-4 text-indigo-600 dark:text-cyan-400" />
            <span>Quick Deletion Request Form</span>
          </h2>

          {submitted ? (
            <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-700/50 text-sm text-emerald-800 dark:text-emerald-200 flex items-start gap-3">
              <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <p className="font-bold">Request Ready — Confirm via Email</p>
                <p className="text-xs">
                  To verify ownership, please click below to send your deletion request directly to{' '}
                  <strong>contact@codesnstack.com</strong>:
                </p>
                <a
                  href={`mailto:contact@codesnstack.com?subject=${encodeURIComponent('User Data Deletion Request')}&body=${encodeURIComponent(`Account/Email/Phone: ${contactValue}\nDetails: ${details || 'Please permanently delete all personal data associated with this identifier.'}`)}`}
                  className="inline-block mt-2 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold"
                >
                  Send Verified Deletion Email
                </a>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Email Address, WhatsApp Number, or Social Handle
                </label>
                <input
                  type="text"
                  required
                  value={contactValue}
                  onChange={(e) => setContactValue(e.target.value)}
                  placeholder="e.g. you@example.com or +96874198879"
                  className="w-full text-sm px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700 focus:outline-none focus:border-indigo-500"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Additional Details (Optional)
                </label>
                <textarea
                  rows={3}
                  value={details}
                  onChange={(e) => setDetails(e.target.value)}
                  placeholder="Specify which channel or records you would like removed..."
                  className="w-full text-sm px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700 focus:outline-none focus:border-indigo-500"
                />
              </div>
              <button
                type="submit"
                className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold cursor-pointer"
              >
                Prepare Deletion Request
              </button>
            </form>
          )}
        </div>

        <div className="text-center text-xs text-slate-500 dark:text-slate-400">
          <button
            type="button"
            onClick={onBack}
            className="text-indigo-600 dark:text-cyan-400 font-semibold hover:underline cursor-pointer"
          >
            Return to codesnstack.com
          </button>
        </div>
      </div>
    </section>
  );
};
