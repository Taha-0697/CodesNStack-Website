import React, { Suspense, useState, useEffect, useCallback } from 'react';
import { ThemeProvider } from './context/ThemeContext';
import { LanguageProvider, useLanguage } from './context/LanguageContext';
import { DataProvider } from './context/DataContext';
import { Navbar, type AppView } from './components/layout/Navbar';
import { Hero } from './components/sections/Hero';
import { Estimator } from './components/sections/Estimator';
import { Portfolio } from './components/sections/Portfolio';
import { TechStack } from './components/sections/TechStack';
import { WhyChooseUs } from './components/sections/WhyChooseUs';
import { GoogleReviewsSection } from './components/sections/GoogleReviewsSection';
import { Contact } from './components/sections/Contact';
import { Footer } from './components/layout/Footer';
import { QuickQuoteModal } from './components/modals/QuickQuoteModal';
// Lazy-loaded pages — each splits into its own chunk for faster initial load
const AdminPortal = React.lazy(() => import('./components/admin/AdminPortal').then(m => ({ default: m.AdminPortal })));
const CustomDotNetErpPage = React.lazy(() => import('./components/pages/CustomDotNetErpPage').then(m => ({ default: m.CustomDotNetErpPage })));
const OdooEnterprisePage = React.lazy(() => import('./components/pages/OdooEnterprisePage').then(m => ({ default: m.OdooEnterprisePage })));
const CustomWebAppsPage = React.lazy(() => import('./components/pages/CustomWebAppsPage').then(m => ({ default: m.CustomWebAppsPage })));
const CustomMobileAppsPage = React.lazy(() => import('./components/pages/CustomMobileAppsPage').then(m => ({ default: m.CustomMobileAppsPage })));
const AiAndAgentsPage = React.lazy(() => import('./components/pages/AiAndAgentsPage').then(m => ({ default: m.AiAndAgentsPage })));
const CloudDevOpsPage = React.lazy(() => import('./components/pages/CloudDevOpsPage').then(m => ({ default: m.CloudDevOpsPage })));
const ErpModernizationPage = React.lazy(() => import('./components/pages/ErpModernizationPage').then(m => ({ default: m.ErpModernizationPage })));
const ServiceLandingPage = React.lazy(() => import('./components/pages/ServiceLandingPage').then(m => ({ default: m.ServiceLandingPage })));
const PrivacyPolicyPage = React.lazy(() => import('./components/pages/PrivacyPolicyPage').then(m => ({ default: m.PrivacyPolicyPage })));
const TermsPage = React.lazy(() => import('./components/pages/TermsPage').then(m => ({ default: m.TermsPage })));
const DataDeletionPage = React.lazy(() => import('./components/pages/DataDeletionPage').then(m => ({ default: m.DataDeletionPage })));
const BlogPage = React.lazy(() => import('./components/pages/BlogPage').then(m => ({ default: m.BlogPage })));
const CaseStudiesPage = React.lazy(() => import('./components/pages/CaseStudiesPage').then(m => ({ default: m.CaseStudiesPage })));
const ProjectCaseStudyPage = React.lazy(() => import('./components/pages/ProjectCaseStudyPage').then(m => ({ default: m.ProjectCaseStudyPage })));
import { TrustedByMarquee } from './components/sections/TrustedByMarquee';
import { BrochureFlyersSection } from './components/sections/BrochureFlyersSection';
import { ErrorBoundary } from './components/common/ErrorBoundary';
import { Analytics } from '@vercel/analytics/react';
import { SHOW_COST_ESTIMATOR } from './config/features';
import { applyRouteSeo } from './utils/seoManager';
import { initChatwoot } from './utils/chatwoot';
import { ChatWidget } from './components/chat/ChatWidget';

const PageLoader = () => (
  <div className="min-h-screen flex items-center justify-center">
    <div className="w-8 h-8 border-2 border-brand-500 border-t-transparent rounded-full animate-spin" />
  </div>
);

const MainApp: React.FC = () => {
  const { language } = useLanguage();
  const [currentView, setCurrentView] = useState<AppView>('website');
  const [activeCaseStudyProjectId, setActiveCaseStudyProjectId] = useState<string | null>(null);

  useEffect(() => {
    applyRouteSeo(currentView, language);
    initChatwoot(language);
  }, [currentView, language]);

  // Modal State
  const [isQuoteModalOpen, setIsQuoteModalOpen] = useState(false);
  const [quotePrefill, setQuotePrefill] = useState<any>(null);

  // Synchronize route with URL pathname & hash
  useEffect(() => {
    const syncRouteFromUrl = () => {
      const path = window.location.pathname.toLowerCase().replace(/\/$/, '');
      const hash = window.location.hash.toLowerCase();

      if (
        path === '/admin' ||
        path === '/adminportal' ||
        hash === '#admin' ||
        hash === '#adminportal'
      ) {
        setCurrentView('admin');
      } else if (
        path === '/case-studies' ||
        hash === '#case-studies'
      ) {
        setCurrentView('case-studies');
      } else if (
        path.startsWith('/projects/') ||
        hash.startsWith('#projects/')
      ) {
        const rawId = path.startsWith('/projects/')
          ? path.replace('/projects/', '')
          : hash.replace('#projects/', '');
        setActiveCaseStudyProjectId(rawId || null);
        setCurrentView('project-case-study');
      } else if (
        path === '/services/custom-web-erp' ||
        path === '/services/custom-dotnet-erp' ||
        hash === '#services/custom-web-erp' ||
        hash === '#services/custom-dotnet-erp'
      ) {
        setCurrentView('service-custom-dotnet-erp');
      } else if (
        path === '/services/odoo-enterprise' ||
        hash === '#services/odoo-enterprise'
      ) {
        setCurrentView('service-odoo-enterprise');
      } else if (
        path === '/services/custom-web-apps' ||
        path === '/services/web-apps' ||
        hash === '#services/custom-web-apps' ||
        hash === '#services/web-apps'
      ) {
        setCurrentView('service-web-apps');
      } else if (
        path === '/services/mobile-apps' ||
        path === '/services/custom-mobile-apps' ||
        hash === '#services/mobile-apps' ||
        hash === '#services/custom-mobile-apps'
      ) {
        setCurrentView('service-mobile-apps');
      } else if (
        path === '/services/ai-integrations' ||
        path === '/services/ai-and-agents' ||
        path === '/services/ai-and-cloud' ||
        hash === '#services/ai-integrations' ||
        hash === '#services/ai-and-agents' ||
        hash === '#services/ai-and-cloud'
      ) {
        setCurrentView('service-ai-and-agents');
      } else if (
        path === '/services/cloud-devops' ||
        hash === '#services/cloud-devops'
      ) {
        setCurrentView('service-cloud-devops');
      } else if (
        path === '/services/erp-modernization' ||
        hash === '#services/erp-modernization'
      ) {
        setCurrentView('service-erp-modernization');
      } else if (
        path === '/services/shopify-wordpress-ecommerce' ||
        path === '/services/ecommerce' ||
        hash === '#services/shopify-wordpress-ecommerce'
      ) {
        setCurrentView('service-shopify-wordpress');
      } else if (
        path === '/services/ui-ux-design' ||
        hash === '#services/ui-ux-design'
      ) {
        setCurrentView('service-ui-ux-design');
      } else if (
        path === '/services/seo-performance' ||
        hash === '#services/seo-performance'
      ) {
        setCurrentView('service-seo-performance');
      } else if (
        path === '/services/qa-security-audits' ||
        path === '/services/qa-security' ||
        hash === '#services/qa-security-audits'
      ) {
        setCurrentView('service-qa-security');
      } else if (
        path === '/privacy-policy' ||
        path === '/privacy' ||
        hash === '#privacy-policy'
      ) {
        setCurrentView('privacy-policy');
      } else if (
        path === '/terms-and-conditions' ||
        path === '/terms' ||
        hash === '#terms-and-conditions'
      ) {
        setCurrentView('terms');
      } else if (
        path === '/data-deletion' ||
        path === '/user-data-deletion' ||
        hash === '#data-deletion'
      ) {
        setCurrentView('data-deletion');
      } else if (
        path === '/blog' ||
        path.startsWith('/blog/') ||
        hash === '#blog'
      ) {
        setCurrentView('blog');
      } else {
        setCurrentView('website');
      }
    };

    syncRouteFromUrl();
    window.addEventListener('popstate', syncRouteFromUrl);
    window.addEventListener('hashchange', syncRouteFromUrl);

    return () => {
      window.removeEventListener('popstate', syncRouteFromUrl);
      window.removeEventListener('hashchange', syncRouteFromUrl);
    };
  }, []);

  const handleNavigate = useCallback((view: AppView, targetSection?: string) => {
    setCurrentView(view);

    if (view === 'website') {
      if (targetSection) {
        try {
          history.pushState(null, '', `/#${targetSection}`);
        } catch {
          window.location.hash = `#${targetSection}`;
        }
        setTimeout(() => {
          const el = document.getElementById(targetSection);
          el?.scrollIntoView({ behavior: 'smooth' });
        }, 120);
      } else {
        try {
          history.pushState(null, '', '/');
        } catch {
          window.location.hash = '';
        }
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    } else if (view === 'case-studies') {
      try {
        history.pushState(null, '', '/case-studies');
      } catch {
        window.location.hash = '#case-studies';
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else if (view === 'service-custom-dotnet-erp') {
      try {
        history.pushState(null, '', '/services/custom-web-erp');
      } catch {
        window.location.hash = '#services/custom-web-erp';
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else if (view === 'service-odoo-enterprise') {
      try {
        history.pushState(null, '', '/services/odoo-enterprise');
      } catch {
        window.location.hash = '#services/odoo-enterprise';
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else if (view === 'service-web-apps') {
      try {
        history.pushState(null, '', '/services/custom-web-apps');
      } catch {
        window.location.hash = '#services/custom-web-apps';
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else if (view === 'service-mobile-apps') {
      try {
        history.pushState(null, '', '/services/mobile-apps');
      } catch {
        window.location.hash = '#services/mobile-apps';
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else if (view === 'service-ai-and-agents') {
      try {
        history.pushState(null, '', '/services/ai-integrations');
      } catch {
        window.location.hash = '#services/ai-integrations';
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else if (view === 'service-cloud-devops') {
      try {
        history.pushState(null, '', '/services/cloud-devops');
      } catch {
        window.location.hash = '#services/cloud-devops';
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else if (view === 'service-erp-modernization') {
      try {
        history.pushState(null, '', '/services/erp-modernization');
      } catch {
        window.location.hash = '#services/erp-modernization';
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else if (view === 'service-shopify-wordpress') {
      try {
        history.pushState(null, '', '/services/shopify-wordpress-ecommerce');
      } catch {
        window.location.hash = '#services/shopify-wordpress-ecommerce';
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else if (view === 'service-ui-ux-design') {
      try {
        history.pushState(null, '', '/services/ui-ux-design');
      } catch {
        window.location.hash = '#services/ui-ux-design';
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else if (view === 'service-seo-performance') {
      try {
        history.pushState(null, '', '/services/seo-performance');
      } catch {
        window.location.hash = '#services/seo-performance';
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else if (view === 'service-qa-security') {
      try {
        history.pushState(null, '', '/services/qa-security-audits');
      } catch {
        window.location.hash = '#services/qa-security-audits';
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else if (view === 'privacy-policy') {
      try {
        history.pushState(null, '', '/privacy-policy');
      } catch {
        window.location.hash = '#privacy-policy';
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else if (view === 'terms') {
      try {
        history.pushState(null, '', '/terms-and-conditions');
      } catch {
        window.location.hash = '#terms-and-conditions';
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else if (view === 'data-deletion') {
      try {
        history.pushState(null, '', '/data-deletion');
      } catch {
        window.location.hash = '#data-deletion';
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else if (view === 'admin') {
      try {
        history.pushState(null, '', '/admin');
      } catch {
        window.location.hash = '#admin';
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  const handleReturnToWebsite = useCallback(() => {
    handleNavigate('website');
  }, [handleNavigate]);

  const handleOpenQuoteWithScope = useCallback((scopeDetails: any) => {
    setQuotePrefill(scopeDetails);
    setIsQuoteModalOpen(true);
  }, []);

  const handleNavigateToEstimator = useCallback(() => {
    handleNavigate('website', SHOW_COST_ESTIMATOR ? 'estimator' : 'contact');
  }, [handleNavigate]);

  const handleOpenDemoModal = useCallback((project?: any) => {
    const projName = project
      ? (typeof project.title === 'object'
        ? (project.title[language] || project.title.en)
        : (project.title || project.titleEn || project.name))
      : 'CodesNStack Flow™ Enterprise ERP Suite';

    setQuotePrefill({
      isLiveDemo: true,
      productName: projName,
      category: 'Proprietary Suite',
      serviceName: 'Proprietary Suite'
    });
    setIsQuoteModalOpen(true);
  }, [language]);

  useEffect(() => {
    const handleDemoEvent = (e: any) => {
      handleOpenDemoModal(e.detail?.project);
    };
    const handleOpenCaseStudyEvent = (e: any) => {
      const id = e.detail?.projectId;
      if (!id) return;
      setActiveCaseStudyProjectId(id);
      setCurrentView('project-case-study');
      try {
        history.pushState(null, '', `/projects/${id}`);
      } catch {
        window.location.hash = `#projects/${id}`;
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    };
    window.addEventListener('codesnstack_book_demo', handleDemoEvent);
    window.addEventListener('codesnstack_open_case_study', handleOpenCaseStudyEvent);
    return () => {
      window.removeEventListener('codesnstack_book_demo', handleDemoEvent);
      window.removeEventListener('codesnstack_open_case_study', handleOpenCaseStudyEvent);
    };
  }, [handleOpenDemoModal]);

  return (
    <div
      className={`min-h-screen bg-[#F8FAFC] dark:bg-[#060913] text-slate-800 dark:text-slate-100 font-sans selection:bg-indigo-500/20 selection:text-indigo-600 dark:selection:bg-sky-500/30 dark:selection:text-sky-200 transition-colors duration-300 ${language === 'ar' ? 'font-arabic' : ''
        }`}
    >
      {currentView === 'admin' ? (
        <Suspense fallback={<PageLoader />}>
          <ErrorBoundary fallbackTitle="Admin Command Center Error" fallbackMessage="An issue occurred within the Command Center module. You can return to the main site or retry.">
            <AdminPortal onBackToWebsite={handleReturnToWebsite} />
          </ErrorBoundary>
        </Suspense>
      ) : (
        <>
          <Navbar
            currentView={currentView}
            setCurrentView={setCurrentView}
            onNavigate={handleNavigate}
            onOpenQuote={() => {
              setQuotePrefill(null);
              setIsQuoteModalOpen(true);
            }}
            onBookDemo={() => handleOpenDemoModal()}
          />

          <ErrorBoundary fallbackTitle="Page Content Error" fallbackMessage="An issue occurred rendering this view.">
            <main>
              {currentView === 'privacy-policy' && (
                <Suspense fallback={<PageLoader />}>
                  <PrivacyPolicyPage onBack={() => handleNavigate('website')} />
                </Suspense>
              )}

              {currentView === 'terms' && (
                <Suspense fallback={<PageLoader />}>
                  <TermsPage onBack={() => handleNavigate('website')} />
                </Suspense>
              )}

              {currentView === 'data-deletion' && (
                <Suspense fallback={<PageLoader />}>
                  <DataDeletionPage onBack={() => handleNavigate('website')} />
                </Suspense>
              )}

              {currentView === 'blog' && (
                <Suspense fallback={<PageLoader />}>
                  <BlogPage
                    onBack={() => handleNavigate('website')}
                    onOpenQuote={(serviceName) => {
                      setQuotePrefill({ serviceName: serviceName || 'Blog Consultation Inquiry' });
                      setIsQuoteModalOpen(true);
                    }}
                  />
                </Suspense>
              )}

              {currentView === 'website' && (
                <>
                  <Hero
                    onOpenQuote={() => setIsQuoteModalOpen(true)}
                    onBookDemo={() => handleOpenDemoModal()}
                    onOpenConsultation={() => {
                      const el = document.getElementById('contact');
                      el?.scrollIntoView({ behavior: 'smooth' });
                    }}
                  />
                  <TrustedByMarquee />
                  <ErrorBoundary fallbackTitle="Portfolio Section Error">
                    <Portfolio onBookDemo={handleOpenDemoModal} />
                    {SHOW_COST_ESTIMATOR && (
                      <Estimator onRequestProposalWithScope={handleOpenQuoteWithScope} />
                    )}
                  </ErrorBoundary>
                  <TechStack />
                  <BrochureFlyersSection
                    onOpenConsultation={() => {
                      const el = document.getElementById('contact');
                      el?.scrollIntoView({ behavior: 'smooth' });
                    }}
                  />
                  <WhyChooseUs />
                  <GoogleReviewsSection />
                  <Contact />
                </>
              )}

              {currentView === 'case-studies' && (
                <Suspense fallback={<PageLoader />}>
                  <CaseStudiesPage
                    onOpenQuote={() => {
                      setQuotePrefill({ serviceName: 'Enterprise Case Studies Inquiry' });
                      setIsQuoteModalOpen(true);
                    }}
                    onNavigateToEstimator={handleNavigateToEstimator}
                  />
                </Suspense>
              )}

              {currentView === 'project-case-study' && (
                <Suspense fallback={<PageLoader />}>
                  <ProjectCaseStudyPage
                    projectId={activeCaseStudyProjectId}
                    onBack={() => handleNavigate('website', 'portfolio')}
                    onOpenQuote={(serviceName) => {
                      setQuotePrefill({ serviceName: serviceName || 'Project Case Study Inquiry' });
                      setIsQuoteModalOpen(true);
                    }}
                    onNavigateToEstimator={handleNavigateToEstimator}
                  />
                </Suspense>
              )}

              {currentView === 'service-custom-dotnet-erp' && (
                <Suspense fallback={<PageLoader />}>
                  <CustomDotNetErpPage
                    onOpenQuote={() => {
                      setQuotePrefill({ serviceName: 'Custom .NET Web ERP' });
                      setIsQuoteModalOpen(true);
                    }}
                    onNavigateToEstimator={handleNavigateToEstimator}
                  />
                </Suspense>
              )}

              {currentView === 'service-odoo-enterprise' && (
                <Suspense fallback={<PageLoader />}>
                  <OdooEnterprisePage
                    onOpenQuote={() => {
                      setQuotePrefill({ serviceName: 'Odoo Enterprise & Python Bridges' });
                      setIsQuoteModalOpen(true);
                    }}
                    onNavigateToEstimator={handleNavigateToEstimator}
                  />
                </Suspense>
              )}

              {currentView === 'service-web-apps' && (
                <Suspense fallback={<PageLoader />}>
                  <CustomWebAppsPage
                    onOpenQuote={() => {
                      setQuotePrefill({ serviceName: 'Custom Web Apps & REST APIs' });
                      setIsQuoteModalOpen(true);
                    }}
                    onNavigateToEstimator={handleNavigateToEstimator}
                  />
                </Suspense>
              )}

              {currentView === 'service-mobile-apps' && (
                <Suspense fallback={<PageLoader />}>
                  <CustomMobileAppsPage
                    onOpenQuote={() => {
                      setQuotePrefill({ serviceName: 'Custom Mobile Apps (iOS, Android, Flutter)' });
                      setIsQuoteModalOpen(true);
                    }}
                    onNavigateToEstimator={handleNavigateToEstimator}
                  />
                </Suspense>
              )}

              {(currentView === 'service-shopify-wordpress' ||
                currentView === 'service-ui-ux-design' ||
                currentView === 'service-seo-performance' ||
                currentView === 'service-qa-security') && (
                <Suspense fallback={<PageLoader />}>
                  <ServiceLandingPage
                    slug={
                      currentView === 'service-shopify-wordpress'
                        ? 'shopify-wordpress'
                        : currentView === 'service-ui-ux-design'
                          ? 'ui-ux-design'
                          : currentView === 'service-seo-performance'
                            ? 'seo-performance'
                            : 'qa-security'
                    }
                    onOpenQuote={(serviceName) => {
                      setQuotePrefill({ serviceName });
                      setIsQuoteModalOpen(true);
                    }}
                    onNavigateToEstimator={handleNavigateToEstimator}
                  />
                </Suspense>
              )}

              {currentView === 'service-ai-and-agents' && (
                <Suspense fallback={<PageLoader />}>
                  <AiAndAgentsPage
                    onOpenQuote={() => {
                      setQuotePrefill({ serviceName: 'AI Integrations & Agentic Automation' });
                      setIsQuoteModalOpen(true);
                    }}
                    onNavigateToEstimator={handleNavigateToEstimator}
                  />
                </Suspense>
              )}

              {currentView === 'service-cloud-devops' && (
                <Suspense fallback={<PageLoader />}>
                  <CloudDevOpsPage
                    onOpenQuote={() => {
                      setQuotePrefill({ serviceName: '24/7 Server Management & Cloud DevOps' });
                      setIsQuoteModalOpen(true);
                    }}
                    onNavigateToEstimator={handleNavigateToEstimator}
                  />
                </Suspense>
              )}

              {currentView === 'service-erp-modernization' && (
                <Suspense fallback={<PageLoader />}>
                  <ErpModernizationPage
                    onOpenQuote={() => {
                      setQuotePrefill({ serviceName: 'ERP Modernization & System Integration' });
                      setIsQuoteModalOpen(true);
                    }}
                    onNavigateToEstimator={handleNavigateToEstimator}
                  />
                </Suspense>
              )}
            </main>
          </ErrorBoundary>

          <Footer onNavigate={handleNavigate} />

          <ErrorBoundary fallbackTitle="Modal Error">
            <QuickQuoteModal
              isOpen={isQuoteModalOpen}
              onClose={() => setIsQuoteModalOpen(false)}
              prefillScope={quotePrefill}
            />
          </ErrorBoundary>

          <ChatWidget />
        </>
      )}
    </div>
  );
};

export const App: React.FC = () => {
  return (
    <ThemeProvider>
      <LanguageProvider>
        <DataProvider>
          <MainApp />
          <Analytics />
        </DataProvider>
      </LanguageProvider>
    </ThemeProvider>
  );
};

export default App;
