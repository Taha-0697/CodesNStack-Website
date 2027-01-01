import React from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { CodesNStackLogo } from '../common/CodesNStackLogo';
import { FacebookIcon, InstagramIcon, LinkedInIcon, WhatsAppIcon } from '../common/SocialIcons';
import { SHOW_COST_ESTIMATOR } from '../../config/features';
import { ShieldCheck } from 'lucide-react';
import type { AppView } from './Navbar';

interface FooterProps {
  onOpenAdmin?: () => void;
  onNavigate?: (view: AppView, targetSection?: string) => void;
}

export const Footer: React.FC<FooterProps> = ({ onNavigate }) => {
  const { language, t } = useLanguage();

  const handleLinkClick = (sectionId: string) => {
    if (onNavigate) {
      onNavigate('website', sectionId);
    } else {
      document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const handleSubpageClick = (view: AppView) => {
    if (onNavigate) {
      onNavigate(view);
    }
  };

  return (
    <footer className="bg-slate-100 dark:bg-[#060913] border-t border-slate-200 dark:border-slate-800/80 pt-16 pb-12 text-slate-600 dark:text-slate-400 text-xs transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-10 pb-12 border-b border-slate-200 dark:border-slate-800/80">

          {/* Brand Info (2 cols) */}
          <div className="lg:col-span-2 space-y-4">
            <div onClick={() => handleSubpageClick('website')} className="cursor-pointer">
              <CodesNStackLogo size="md" />
            </div>
            <p className="text-slate-600 dark:text-slate-400 text-xs leading-relaxed max-w-sm">
              {t('footer.tagline')}
            </p>
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <a
                href="https://www.facebook.com/CodesNStack"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="CodesNStack on Facebook"
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-blue-600/10 border border-blue-500/30 text-blue-700 dark:text-blue-400 hover:bg-blue-600 hover:text-white text-[11px] font-semibold transition-all hover:-translate-y-0.5"
              >
                <FacebookIcon className="w-3.5 h-3.5" />
                <span>Facebook</span>
              </a>
              <a
                href="https://www.instagram.com/codesnstack.ai/?utm_source=ig_web_button_share_sheet"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="CodesNStack on Instagram"
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-pink-600/10 border border-pink-500/30 text-pink-700 dark:text-pink-400 hover:bg-pink-600 hover:text-white text-[11px] font-semibold transition-all hover:-translate-y-0.5"
              >
                <InstagramIcon className="w-3.5 h-3.5" />
                <span>Instagram</span>
              </a>
              <a
                href="https://www.linkedin.com/company/codesnstack"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="CodesNStack on LinkedIn"
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-sky-600/10 border border-sky-500/30 text-sky-700 dark:text-sky-400 hover:bg-sky-600 hover:text-white text-[11px] font-semibold transition-all hover:-translate-y-0.5"
              >
                <LinkedInIcon className="w-3.5 h-3.5" />
                <span>LinkedIn</span>
              </a>
              <a
                href="https://wa.me/96874198879"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="CodesNStack on WhatsApp"
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-emerald-600/10 border border-emerald-500/30 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-600 hover:text-white text-[11px] font-semibold transition-all hover:-translate-y-0.5"
              >
                <WhatsAppIcon className="w-3.5 h-3.5" />
                <span>WhatsApp</span>
              </a>
            </div>
          </div>

          {/* Quick Links */}
          <div className="space-y-3">
            <h4 className="font-bold text-slate-900 dark:text-white uppercase tracking-wider text-[11px] font-heading">
              {language === 'ar' ? 'روابط سريعة' : 'Navigation'}
            </h4>
            <ul className="space-y-2">
              <li>
                <button onClick={() => handleSubpageClick('case-studies')} className="hover:text-indigo-600 dark:hover:text-sky-400 transition-colors cursor-pointer font-bold text-slate-800 dark:text-slate-200">
                  {language === 'ar' ? 'دراسات الحالة' : 'Case Studies'}
                </button>
              </li>
              <li>
                <a href="/blog/" className="hover:text-indigo-600 dark:hover:text-sky-400 transition-colors cursor-pointer font-bold text-slate-800 dark:text-slate-200">
                  {language === 'ar' ? 'المدونة التقنية' : 'Blogs'}
                </a>
              </li>
              <li>
                <button onClick={() => handleLinkClick('portfolio')} className="hover:text-indigo-600 dark:hover:text-sky-400 transition-colors cursor-pointer">
                  {t('nav.portfolio')}
                </button>
              </li>
              {SHOW_COST_ESTIMATOR && (
                <li>
                  <button onClick={() => handleLinkClick('estimator')} className="hover:text-indigo-600 dark:hover:text-sky-400 transition-colors cursor-pointer">
                    {t('nav.estimator')}
                  </button>
                </li>
              )}
              <li>
                <button onClick={() => handleLinkClick('tech-stack')} className="hover:text-indigo-600 dark:hover:text-sky-400 transition-colors cursor-pointer">
                  {t('nav.techStack')}
                </button>
              </li>
              <li>
                <button onClick={() => handleLinkClick('why-us')} className="hover:text-indigo-600 dark:hover:text-sky-400 transition-colors cursor-pointer">
                  {language === 'ar' ? 'لماذا CodesNStack؟' : 'Why CodesNStack'}
                </button>
              </li>
              <li>
                <button onClick={() => handleLinkClick('reviews')} className="hover:text-indigo-600 dark:hover:text-sky-400 transition-colors cursor-pointer">
                  {t('nav.reviews')}
                </button>
              </li>
            </ul>
          </div>

          {/* Core Digital Engineering Services */}
          <div className="space-y-3">
            <h4 className="font-bold text-slate-900 dark:text-white uppercase tracking-wider text-[11px] font-heading">
              {language === 'ar' ? 'الخدمات الهندسية الأساسية' : 'Flagship Services'}
            </h4>
            <ul className="space-y-2 text-slate-600 dark:text-slate-400">
              <li>
                <button
                  onClick={() => handleSubpageClick('service-custom-dotnet-erp')}
                  className="hover:text-indigo-600 dark:hover:text-sky-400 transition-colors text-left font-medium"
                >
                  Custom Web ERP (.NET Core)
                </button>
              </li>
              <li>
                <button
                  onClick={() => handleSubpageClick('service-odoo-enterprise')}
                  className="hover:text-purple-600 dark:hover:text-purple-400 transition-colors text-left font-medium"
                >
                  Odoo Enterprise & Python Bridges
                </button>
              </li>
              <li>
                <button
                  onClick={() => handleSubpageClick('service-web-apps')}
                  className="hover:text-blue-600 dark:hover:text-sky-400 transition-colors text-left font-medium"
                >
                  Custom Web Apps & REST APIs
                </button>
              </li>
              <li>
                <button
                  onClick={() => handleSubpageClick('service-mobile-apps')}
                  className="hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors text-left font-medium"
                >
                  Custom Mobile Apps (iOS, Android & Flutter)
                </button>
              </li>
              <li>
                <button
                  onClick={() => handleSubpageClick('service-ai-and-agents')}
                  className="hover:text-cyan-600 dark:hover:text-cyan-400 transition-colors text-left font-medium"
                >
                  AI Integrations & Agentic Automation
                </button>
              </li>
              <li>
                <button
                  onClick={() => handleSubpageClick('service-cloud-devops')}
                  className="hover:text-sky-600 dark:hover:text-sky-400 transition-colors text-left font-medium"
                >
                  24/7 Server Management & Cloud DevOps
                </button>
              </li>
              <li>
                <button
                  onClick={() => handleSubpageClick('service-erp-modernization')}
                  className="hover:text-amber-600 dark:hover:text-amber-400 transition-colors text-left font-medium"
                >
                  ERP Modernization & System Integration
                </button>
              </li>
              <li>
                <button
                  onClick={() => handleSubpageClick('service-shopify-wordpress')}
                  className="hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors text-left font-medium"
                >
                  Shopify, WordPress & WooCommerce
                </button>
              </li>
              <li>
                <button
                  onClick={() => handleSubpageClick('service-ui-ux-design')}
                  className="hover:text-indigo-600 dark:hover:text-cyan-400 transition-colors text-left font-medium"
                >
                  UI/UX Design & Figma Systems
                </button>
              </li>
              <li>
                <button
                  onClick={() => handleSubpageClick('service-seo-performance')}
                  className="hover:text-cyan-600 dark:hover:text-cyan-400 transition-colors text-left font-medium"
                >
                  Technical SEO & Core Web Vitals
                </button>
              </li>
              <li>
                <button
                  onClick={() => handleSubpageClick('service-qa-security')}
                  className="hover:text-amber-600 dark:hover:text-amber-400 transition-colors text-left font-medium"
                >
                  Playwright QA & OWASP Security
                </button>
              </li>
            </ul>
          </div>

          {/* Enterprise Governance & Compliance */}
          <div className="space-y-3">
            <h4 className="font-bold text-slate-900 dark:text-white uppercase tracking-wider text-[11px] font-heading">
              {language === 'ar' ? 'الأمان والحوكمة' : 'Enterprise Assurance'}
            </h4>
            <ul className="space-y-2 text-slate-600 dark:text-slate-400">
              <li className="flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
                <span>100% Client Code & IP Ownership</span>
              </li>
              <li className="flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
                <span>Zero Per-Seat SaaS Licensing Lock-in</span>
              </li>
              <li className="flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
                <span>ZATCA Phase-2 Tax Compliant</span>
              </li>
              <li className="flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
                <span>NDA & Direct Senior Architect SLA</span>
              </li>
              <li className="flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
                <span>SOC2 & ISO 27001 Security Best Practices</span>
              </li>
            </ul>
          </div>

        </div>

        {/* Bottom Credits & Copyright */}
        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-[11px] text-slate-500 dark:text-slate-500">
          <div>
            © {new Date().getFullYear()} CodesNStack.{' '}
            {language === 'ar'
              ? 'مُشغَّل بواسطة Combined Works Trading LLC (شركة ذات مسؤولية محدودة). جميع الحقوق محفوظة.'
              : 'Operated by Combined Works Trading Limited Liability Company (LLC). All rights reserved.'}
          </div>
          <div className="flex flex-wrap items-center justify-center gap-4 sm:gap-6">
            <button
              type="button"
              onClick={() => handleSubpageClick('privacy-policy')}
              className="hover:text-indigo-600 dark:hover:text-cyan-400 transition-colors cursor-pointer font-semibold"
            >
              {language === 'ar' ? 'سياسة الخصوصية' : 'Privacy Policy'}
            </button>
            <button
              type="button"
              onClick={() => handleSubpageClick('terms')}
              className="hover:text-indigo-600 dark:hover:text-cyan-400 transition-colors cursor-pointer font-semibold"
            >
              {language === 'ar' ? 'الشروط والأحكام' : 'Terms & Conditions'}
            </button>
            <span className="w-1 h-1 rounded-full bg-slate-300 dark:bg-slate-700" />
            <span>Oman (HQ) • Pakistan • UAE • UK • USA • Germany • Malaysia</span>
          </div>
        </div>

      </div>
    </footer>
  );
};
