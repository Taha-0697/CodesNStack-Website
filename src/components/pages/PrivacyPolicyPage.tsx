import React from 'react';
import { ShieldCheck, Lock, Mail, ArrowLeft, Globe, Trash2, Database, MessageSquare } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';

interface PrivacyPolicyPageProps {
  onBack: () => void;
}

export const PrivacyPolicyPage: React.FC<PrivacyPolicyPageProps> = ({ onBack }) => {
  const { language } = useLanguage();
  const isAr = language === 'ar';

  return (
    <section className="py-12 sm:py-16 section-surface-1 min-h-screen transition-colors">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 text-xs font-bold text-indigo-600 dark:text-cyan-400 hover:underline cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{isAr ? 'العودة إلى الرئيسية' : 'Back to Home'}</span>
        </button>

        {/* Hero Header */}
        <div className="rounded-3xl p-7 sm:p-10 bg-gradient-to-br from-[#060913] via-[#131B36] to-[#0B1F3A] text-white border border-slate-700/60 shadow-xl space-y-4">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-500/15 border border-cyan-400/30 text-[11px] font-mono font-bold text-cyan-300">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>{isAr ? 'الخصوصية وحماية البيانات' : 'PRIVACY & DATA PROTECTION'}</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-black tracking-tight">
            {isAr ? 'سياسة الخصوصية — CodesNStack' : 'Privacy Policy'}
          </h1>
          <p className="text-sm text-slate-300 max-w-2xl leading-relaxed">
            {isAr
              ? 'توضح هذه السياسة كيف تقوم شركة CodesNStack بجمع واستخدام وحماية المعلومات الشخصية والتجارية عند زيارة موقعنا أو استخدام خدمات تطوير البرمجيات أو التواصل عبر الواتساب والمنصات الاجتماعية.'
              : 'This Privacy Policy explains how CodesNStack collects, uses, stores, and protects personal and business information when you visit codesnstack.com, engage our software engineering services, or communicate with us via live chat, email, WhatsApp Business, Facebook, Instagram, or LinkedIn.'}
          </p>
          <p className="text-xs font-mono text-slate-400">
            {isAr ? 'آخر تحديث: ديسمبر 2026' : 'Last Updated: December 30, 2026'}
          </p>
        </div>

        {/* Policy Body */}
        <div className="space-y-6 text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
          <div className="glass-panel rounded-2xl p-6 border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 space-y-3">
            <h2 className="text-lg font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
              <Database className="w-5 h-5 text-indigo-600 dark:text-cyan-400" />
              <span>1. Information We Collect</span>
            </h2>
            <ul className="list-disc pl-5 space-y-1.5">
              <li><strong>Contact & Inquiry Details:</strong> Name, email address, phone number, company name, country, and project requirements submitted via forms, live chat, or email.</li>
              <li><strong>Messaging & Social Channels:</strong> Messages, display names, phone numbers, and delivery metadata received through WhatsApp Business Cloud API, Facebook Messenger, Instagram DMs, or comments when you interact with CodesNStack.</li>
              <li><strong>Technical & Usage Data:</strong> Browser type, language preference, theme preference, device metadata, and privacy-respecting analytics used to improve site speed, security, and user experience.</li>
              <li><strong>Client Project Data:</strong> Specifications, credentials, staging databases, or assets shared strictly under a signed Statement of Work (SOW) or Non-Disclosure Agreement (NDA).</li>
            </ul>
          </div>

          <div className="glass-panel rounded-2xl p-6 border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 space-y-3">
            <h2 className="text-lg font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
              <Globe className="w-5 h-5 text-indigo-600 dark:text-cyan-400" />
              <span>2. How We Use Your Information</span>
            </h2>
            <ul className="list-disc pl-5 space-y-1.5">
              <li>To respond to project inquiries, prepare architecture proposals, cost estimates, and consultations.</li>
              <li>To deliver, maintain, and support custom software, ERPs (including Odoo & .NET Core), web apps, mobile apps, WordPress/Shopify storefronts, AI integrations, and cloud infrastructure.</li>
              <li>To send requested follow-ups, transcripts, invoices, or service notifications via email (`contact@codesnstack.com`) or WhatsApp Business.</li>
              <li>To prevent abuse, protect against security threats, and comply with applicable legal obligations across our operating markets (USA, UK, Germany, UAE, Oman, and Pakistan).</li>
            </ul>
          </div>

          <div className="glass-panel rounded-2xl p-6 border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 space-y-3">
            <h2 className="text-lg font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
              <MessageSquare className="w-5 h-5 text-indigo-600 dark:text-cyan-400" />
              <span>3. Meta, WhatsApp Business & Third-Party Processors</span>
            </h2>
            <p>
              We do <strong>not</strong> sell, rent, or trade your personal information. We only share data with trusted infrastructure providers required to operate our services (such as cloud hosting, PostgreSQL databases, email delivery, and Meta Platforms APIs for WhatsApp Business, Facebook, and Instagram messaging). All integrations follow least-privilege access controls and encrypted HTTPS/TLS transport.
            </p>
          </div>

          <div className="glass-panel rounded-2xl p-6 border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 space-y-3">
            <h2 className="text-lg font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
              <Lock className="w-5 h-5 text-indigo-600 dark:text-cyan-400" />
              <span>4. Security, Confidentiality & Data Retention</span>
            </h2>
            <p>
              We apply defense-in-depth engineering controls including encrypted transport (TLS/HSTS), role-based access control (RBAC), parameterized database queries, webhook signature verification, and regular backups. We retain inquiry and chat data only for as long as needed to fulfill your request, maintain client records, or satisfy legal obligations.
            </p>
          </div>

          <div className="glass-panel rounded-2xl p-6 border border-indigo-200 dark:border-cyan-500/30 bg-indigo-50/50 dark:bg-slate-900/90 space-y-3">
            <h2 className="text-lg font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
              <Trash2 className="w-5 h-5 text-indigo-600 dark:text-cyan-400" />
              <span>5. Your Rights & Data Deletion Requests</span>
            </h2>
            <p>
              Depending on your jurisdiction (including GDPR in the EU/UK and GCC data protection laws), you may request access to, correction of, or permanent deletion of your personal data—including any data collected through our website, live chat, or Meta/WhatsApp integrations.
            </p>
            <p>
              To submit a <strong>data deletion request</strong>, email{' '}
              <a href="mailto:contact@codesnstack.com?subject=Data%20Deletion%20Request" className="font-bold text-indigo-600 dark:text-cyan-400 underline">
                contact@codesnstack.com
              </a>{' '}
              with the subject <code>Data Deletion Request</code> and your email address or phone number. Verified requests are processed within <strong>15 business days</strong>.
            </p>
          </div>

          <div className="glass-panel rounded-2xl p-6 border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 space-y-2">
            <h2 className="text-lg font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
              <Mail className="w-5 h-5 text-indigo-600 dark:text-cyan-400" />
              <span>6. Contact Our Privacy Team</span>
            </h2>
            <p>
              <strong>CodesNStack</strong> — Operated by{' '}
              <strong>Combined Works Trading Limited Liability Company (LLC)</strong>
              <br />
              Registered Address: Oman Avenues Mall, 1st Floor, Sultan Qaboos Street, Al Ghubrah St, 132, Muscat, Oman
              <br />
              Registered Jurisdiction: Sultanate of Oman — Headquarters (Serving Oman, Pakistan, UAE, UK, USA, Germany &amp; Malaysia)
              <br />
              Email:{' '}
              <a href="mailto:contact@codesnstack.com" className="text-indigo-600 dark:text-cyan-400 font-semibold hover:underline">
                contact@codesnstack.com
              </a>
              <br />
              WhatsApp / Helpline:{' '}
              <a href="https://wa.me/96874198879" target="_blank" rel="noopener noreferrer" className="text-emerald-600 dark:text-emerald-400 font-semibold hover:underline">
                +968 7419 8879
              </a>
              <br />
              Website: <a href="https://codesnstack.com" className="text-indigo-600 dark:text-cyan-400 font-semibold hover:underline">https://codesnstack.com</a>
            </p>
          </div>
        </div>
      </div>
    </section>
  );
};
