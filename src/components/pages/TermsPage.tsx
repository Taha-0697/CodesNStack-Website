import React from 'react';
import { FileText, ArrowLeft, CheckCircle2, ShieldAlert, Scale, Mail, Code2, CreditCard } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';

interface TermsPageProps {
  onBack: () => void;
}

export const TermsPage: React.FC<TermsPageProps> = ({ onBack }) => {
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
        <div className="rounded-3xl p-7 sm:p-10 bg-gradient-to-br from-[#060913] via-[#1E1B4B] to-[#0E1526] text-white border border-slate-700/60 shadow-xl space-y-4">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/20 border border-indigo-400/35 text-[11px] font-mono font-bold text-indigo-200">
            <FileText className="w-3.5 h-3.5" />
            <span>{isAr ? 'الشروط والأحكام' : 'TERMS & CONDITIONS'}</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-black tracking-tight">
            {isAr ? 'الشروط والأحكام — CodesNStack' : 'Terms & Conditions'}
          </h1>
          <p className="text-sm text-slate-300 max-w-2xl leading-relaxed">
            {isAr
              ? 'تحكم هذه الشروط استخدام موقع CodesNStack وجميع خدمات تطوير البرمجيات المخصصة، أنظمة ERP و Odoo، تطبيقات الويب والجوال، وحلول السحابة والذكاء الاصطناعي.'
              : 'These Terms & Conditions govern your use of codesnstack.com and all software engineering, consulting, custom ERP, Odoo, web/mobile application, e-commerce, AI integration, and cloud management services delivered by CodesNStack.'}
          </p>
          <p className="text-xs font-mono text-slate-400">
            {isAr ? 'آخر تحديث: ديسمبر 2026' : 'Last Updated: December 30, 2026'}
          </p>
        </div>

        {/* Terms Body */}
        <div className="space-y-6 text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
          <div className="glass-panel rounded-2xl p-6 border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 space-y-3">
            <h2 className="text-lg font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 text-emerald-500" />
              <span>1. Scope of Services & Engagement</span>
            </h2>
            <p>
              CodesNStack provides custom software development, enterprise ERP and Odoo customization, SaaS platforms, websites, web applications, native/cross-platform mobile apps (Android/iOS/Flutter), WordPress/Shopify builds, AI chatbot/LLM integrations, workflow automation, cloud DevOps, and technical consulting. Specific deliverables, timelines, pricing, and support windows are defined in each mutually approved Proposal or Statement of Work (SOW).
            </p>
          </div>

          <div className="glass-panel rounded-2xl p-6 border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 space-y-3">
            <h2 className="text-lg font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
              <Code2 className="w-5 h-5 text-indigo-600 dark:text-cyan-400" />
              <span>2. Intellectual Property & Code Ownership</span>
            </h2>
            <ul className="list-disc pl-5 space-y-1.5">
              <li><strong>Client Ownership:</strong> Upon receipt of full payment for the agreed project milestones, the client receives <strong>100% ownership</strong> of all custom-authored source code, designs, and deliverables built specifically for the project.</li>
              <li><strong>Pre-Existing & Open-Source Assets:</strong> CodesNStack retains rights to pre-existing libraries, reusable boilerplates, and methodologies; third-party open-source frameworks remain governed by their respective licenses (e.g., MIT, Apache-2.0, LGPL).</li>
              <li><strong>Website Content:</strong> All branding, logos, text, and graphics on <code>codesnstack.com</code> remain the property of CodesNStack unless otherwise stated.</li>
            </ul>
          </div>

          <div className="glass-panel rounded-2xl p-6 border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 space-y-3">
            <h2 className="text-lg font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
              <CreditCard className="w-5 h-5 text-indigo-600 dark:text-cyan-400" />
              <span>3. Proposals, Payments & Change Requests</span>
            </h2>
            <ul className="list-disc pl-5 space-y-1.5">
              <li>Estimates shared in chat, email, or brochures are indicative only; binding pricing is confirmed exclusively in a formal written proposal or SOW.</li>
              <li>Milestone billing, payment schedules, and accepted currencies are specified per contract. Work on subsequent milestones may pause if undisputed invoices remain overdue.</li>
              <li>Features or integrations requested outside the agreed SOW are treated as Change Requests and scoped separately with updated timelines and fees.</li>
            </ul>
          </div>

          <div className="glass-panel rounded-2xl p-6 border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 space-y-3">
            <h2 className="text-lg font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
              <ShieldAlert className="w-5 h-5 text-amber-500" />
              <span>4. Confidentiality, Third-Party APIs & Acceptable Use</span>
            </h2>
            <ul className="list-disc pl-5 space-y-1.5">
              <li>Both parties agree to protect confidential business, technical, and financial information shared during discovery and delivery. Formal NDAs are available on request.</li>
              <li>Projects integrating third-party platforms (such as Meta/WhatsApp Cloud API, Google APIs, OpenAI, Stripe, AWS, Vercel, Odoo, Shopify, or WordPress) remain subject to those providers&apos; uptime, pricing, policies, and terms.</li>
              <li>You agree not to use our website, live chat, or webhooks for unlawful activity, spam, unauthorized security probing, or abusive automated traffic.</li>
            </ul>
          </div>

          <div className="glass-panel rounded-2xl p-6 border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 space-y-3">
            <h2 className="text-lg font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
              <Scale className="w-5 h-5 text-indigo-600 dark:text-cyan-400" />
              <span>5. Warranties, Liability & Governing Law</span>
            </h2>
            <p>
              We deliver software professionally using industry-standard engineering, testing, and security practices. Except as expressly stated in a signed SOW or SLA, services and website content are provided &ldquo;as is&rdquo;. To the maximum extent permitted by law, CodesNStack&apos;s aggregate liability for any claim arising out of a specific engagement shall not exceed the total fees actually paid by the client for that engagement in the preceding three (3) months.
            </p>
            <p>
              These terms are governed by the applicable laws of the Sultanate of Oman unless a different jurisdiction is explicitly agreed in the client&apos;s signed SOW.
            </p>
          </div>

          <div className="glass-panel rounded-2xl p-6 border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 space-y-2">
            <h2 className="text-lg font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
              <Mail className="w-5 h-5 text-indigo-600 dark:text-cyan-400" />
              <span>6. Contact Information</span>
            </h2>
            <p>
              <strong>CodesNStack</strong> — Operated by{' '}
              <strong>Combined Works Trading Limited Liability Company (LLC)</strong>
              <br />
              Registered Address: Oman Avenues Mall, 1st Floor, Sultan Qaboos Street, Al Ghubrah St, 132, Muscat, Oman
              <br />
              Registered Jurisdiction: Sultanate of Oman
              <br />
              Questions about these Terms &amp; Conditions may be sent to:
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
