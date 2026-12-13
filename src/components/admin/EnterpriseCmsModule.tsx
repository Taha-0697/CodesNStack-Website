import React, { useState, useEffect, useCallback, useRef } from 'react';
import DOMPurify from 'dompurify';
import {
  Plus,
  Trash2,
  Edit,
  RotateCcw,
  Sparkles,
  Layout,
  Play,
  Pause,
  ArrowRightLeft,
  Layers,
  CheckCircle2,
  Upload,
  AlertCircle,
  X,
  Calendar,
  Globe,
  Loader2,
  Camera,
  Settings,
  ChevronDown,
  Check
} from 'lucide-react';
import { useData } from '../../context/DataContext';
import {
  uploadImageAsset,
  fetchWebsiteCoverPreview,
  normalizeWebsiteUrl,
  isValidHttpUrl,
  DEFAULT_CASE_STUDY_COVER
} from '../../utils/mediaHelpers';
import {
  getClientLogos,
  addClientLogo,
  updateClientLogo,
  deleteClientLogo,
  toggleLogoActive,
  getMarqueeSettings,
  saveMarqueeSettings,
  getCaseStudies,
  addCaseStudy,
  updateCaseStudy,
  deleteCaseStudy,
  assignHeroCaseStudy,
  assignStackedCaseStudy,
  resetB2BSectionsToDefault,
  parseServicesField,
  serializeServicesField,
  OTHERS_SERVICE_PREFIX,
  B2B_SECTIONS_EVENT,
  SERVICE_FIELDS,
  type ClientLogo,
  type MarqueeSettings,
  type CaseStudy,
  type ServiceField
} from '../../services/b2bSectionsService';

function safeSvg(raw: string): string {
  return DOMPurify.sanitize(raw, {
    USE_PROFILES: { svg: true, svgFilters: true },
    FORBID_TAGS: ['script', 'foreignObject', 'iframe', 'object', 'embed'],
  });
}

function isValidUrl(url: string): boolean {
  if (!url) return true; // empty is fine
  return (
    /^https?:\/\//.test(url) ||
    url.startsWith('/') ||
    url.startsWith('#') ||
    url.startsWith('data:image/')
  );
}

interface EnterpriseCmsModuleProps {
  mode?: 'marquee' | 'casestudies';
}

export const EnterpriseCmsModule: React.FC<EnterpriseCmsModuleProps> = ({ mode = 'marquee' }) => {
  const { projects } = useData();
  const [showMarqueeSettings, setShowMarqueeSettings] = useState(false);

  // Data State
  const [logos, setLogos] = useState<ClientLogo[]>([]);
  const [marqueeSettings, setMarqueeSettings] = useState<MarqueeSettings>({
    direction: 'ltr',
    speed: 32,
    isPaused: false,
    pauseOnHover: true,
    headingText: 'Trusted by engineering and operations leaders worldwide'
  });
  const [caseStudies, setCaseStudies] = useState<CaseStudy[]>([]);

  // Logo Form Modal State
  const [editingLogo, setEditingLogo] = useState<ClientLogo | null>(null);
  const [isAddingLogo, setIsAddingLogo] = useState(false);
  const [logoForm, setLogoForm] = useState<{
    name: string;
    tagline: string;
    category: string;
    logoSvg: string;
    imageUrl: string;
    linkType: 'none' | 'website' | 'case_study';
    websiteUrl: string;
    caseStudySlug: string;
    caseStudyId: string;
    active: boolean;
  }>({
    name: '',
    tagline: '',
    category: 'Enterprise',
    logoSvg: '',
    imageUrl: '',
    linkType: 'none',
    websiteUrl: '',
    caseStudySlug: '',
    caseStudyId: '',
    active: true
  });

  const [logoUploadError, setLogoUploadError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Case Study Form Modal State
  const [editingCaseStudy, setEditingCaseStudy] = useState<CaseStudy | null>(null);
  const [isAddingCaseStudy, setIsAddingCaseStudy] = useState(false);
  const [clientWebsiteUrl, setClientWebsiteUrl] = useState('');
  const [isFetchingCover, setIsFetchingCover] = useState(false);
  const [coverFetchError, setCoverFetchError] = useState<string | null>(null);
  const [coverFetchSuccess, setCoverFetchSuccess] = useState<string | null>(null);
  const [showManualCoverInput, setShowManualCoverInput] = useState(false);
  const coverFileInputRef = useRef<HTMLInputElement>(null);
  const coverAutoFetchTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [isServicesDropdownOpen, setIsServicesDropdownOpen] = useState(false);
  const servicesDropdownRef = useRef<HTMLDivElement>(null);
  const [caseStudyForm, setCaseStudyForm] = useState<{
    title: string;
    categoryTag: string;
    selectedServices: string[];
    customOtherService: string;
    summary: string;
    solution: string;
    outcomeHighlight: string;
    techStackText: string;
    linkedProjectId: string;
    imageUrl: string;
    storyUrl: string;
    client: string;
    industry: string;
    isProprietary?: boolean;
    demoProductName?: string;
    bookDemoUrl?: string;
  }>({
    title: '',
    categoryTag: 'CUSTOM WEB ERP · ENTERPRISE',
    selectedServices: ['Custom Web ERP (.NET Core)'],
    customOtherService: '',
    summary: '',
    solution: '',
    outcomeHighlight: '',
    techStackText: '',
    linkedProjectId: '',
    imageUrl: DEFAULT_CASE_STUDY_COVER,
    storyUrl: '#contact',
    client: '',
    industry: 'Enterprise Software',
    isProprietary: false,
    demoProductName: '',
    bookDemoUrl: '#demo'
  });

  useEffect(() => {
    if (!isServicesDropdownOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (servicesDropdownRef.current && !servicesDropdownRef.current.contains(e.target as Node)) {
        setIsServicesDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isServicesDropdownOpen]);

  // Direct Logo File Upload Handler (with Validation & Preview)
  const handleLogoFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    setLogoUploadError(null);
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate size (max 2MB)
    const MAX_SIZE_BYTES = 2 * 1024 * 1024;
    if (file.size > MAX_SIZE_BYTES) {
      setLogoUploadError(`File size (${(file.size / 1024 / 1024).toFixed(1)}MB) exceeds 2MB limit.`);
      return;
    }

    // Validate type (PNG, JPG, SVG, WebP)
    const allowedTypes = ['image/png', 'image/jpeg', 'image/jpg', 'image/svg+xml', 'image/webp'];
    const isSvg = file.type === 'image/svg+xml' || file.name.toLowerCase().endsWith('.svg');
    if (!allowedTypes.includes(file.type) && !isSvg) {
      setLogoUploadError('Please select a valid PNG, JPG, WebP, or SVG logo image file.');
      return;
    }

    const reader = new FileReader();
    if (isSvg) {
      reader.onload = (event) => {
        const text = event.target?.result as string;
        if (text && text.includes('<svg')) {
          setLogoForm(prev => ({
            ...prev,
            logoSvg: text,
            imageUrl: '',
            name: prev.name || file.name.replace(/\.[^/.]+$/, '')
          }));
        } else {
          setLogoUploadError('Selected SVG file does not contain valid XML markup.');
        }
      };
      reader.readAsText(file);
    } else {
      reader.onload = (event) => {
        const dataUrl = event.target?.result as string;
        setLogoForm(prev => ({
          ...prev,
          imageUrl: dataUrl,
          logoSvg: '',
          name: prev.name || file.name.replace(/\.[^/.]+$/, '')
        }));
      };
      reader.readAsDataURL(file);
    }
  };

  const handleClearLogoMedia = () => {
    setLogoForm(prev => ({ ...prev, imageUrl: '', logoSvg: '' }));
    setLogoUploadError(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const [feedbackNotice, setFeedbackNotice] = useState<string | null>(null);

  const loadData = useCallback(() => {
    setLogos(getClientLogos());
    setMarqueeSettings(getMarqueeSettings());
    setCaseStudies(getCaseStudies());
  }, []);

  useEffect(() => {
    loadData();
    const handleUpdate = () => {
      loadData();
    };
    window.addEventListener(B2B_SECTIONS_EVENT, handleUpdate);
    return () => {
      window.removeEventListener(B2B_SECTIONS_EVENT, handleUpdate);
    };
  }, [loadData]);

  const showToast = (msg: string) => {
    setFeedbackNotice(msg);
    setTimeout(() => {
      setFeedbackNotice(null);
    }, 3200);
  };

  // ----------------------------------------------------------------------
  // Logo Marquee Handlers
  // ----------------------------------------------------------------------
  const handleOpenAddLogo = () => {
    setLogoForm({
      name: '',
      tagline: '',
      category: 'Enterprise',
      logoSvg: '',
      imageUrl: '',
      linkType: 'none',
      websiteUrl: '',
      caseStudySlug: '',
      caseStudyId: '',
      active: true
    });
    setLogoUploadError(null);
    setEditingLogo(null);
    setIsAddingLogo(true);
  };

  const handleOpenEditLogo = (logo: ClientLogo) => {
    const inferredType: 'none' | 'website' | 'case_study' =
      logo.linkType ||
      (logo.websiteUrl ? 'website' : logo.caseStudySlug || logo.caseStudyId ? 'case_study' : 'none');

    setEditingLogo(logo);
    setLogoForm({
      name: logo.name,
      tagline: logo.tagline || '',
      category: logo.category || 'Enterprise',
      logoSvg: logo.logoSvg || '',
      imageUrl: logo.imageUrl || '',
      linkType: inferredType,
      websiteUrl: logo.websiteUrl || '',
      caseStudySlug: logo.caseStudySlug || '',
      caseStudyId: logo.caseStudyId || '',
      active: logo.active
    });
    setLogoUploadError(null);
    setIsAddingLogo(true);
  };

  const handleSaveLogo = (e: React.FormEvent) => {
    e.preventDefault();
    if (!logoForm.name.trim()) return;

    // Enforce single mutually exclusive link option
    let websiteUrl: string | undefined = undefined;
    let caseStudySlug: string | undefined = undefined;
    let caseStudyId: string | undefined = undefined;
    let linkType: 'none' | 'website' | 'case_study' = logoForm.linkType;

    if (linkType === 'website') {
      let url = logoForm.websiteUrl.trim();
      if (url && !/^https?:\/\//i.test(url) && !url.startsWith('/') && !url.startsWith('#')) {
        url = `https://${url}`;
      }
      websiteUrl = url || undefined;
      if (!websiteUrl) linkType = 'none';
    } else if (linkType === 'case_study') {
      caseStudySlug = logoForm.caseStudySlug.trim() || undefined;
      caseStudyId = logoForm.caseStudyId.trim() || undefined;
      if (!caseStudySlug && !caseStudyId) linkType = 'none';
    }

    const payload = {
      name: logoForm.name.trim(),
      tagline: logoForm.tagline.trim(),
      category: logoForm.category.trim(),
      logoSvg: logoForm.logoSvg,
      imageUrl: logoForm.imageUrl,
      linkType,
      websiteUrl,
      caseStudySlug,
      caseStudyId,
      active: logoForm.active,
    };

    if (editingLogo) {
      updateClientLogo(editingLogo.id, payload);
      showToast(`Updated logo for "${logoForm.name}".`);
    } else {
      addClientLogo(payload);
      showToast(`Added "${logoForm.name}" to marquee.`);
    }
    setIsAddingLogo(false);
    setEditingLogo(null);
  };

  const handleDeleteLogo = (id: string, name: string) => {
    if (window.confirm(`Delete "${name}" from client marquee?`)) {
      deleteClientLogo(id);
      showToast(`Removed "${name}" from marquee.`);
    }
  };

  const handleToggleLogoActive = (id: string) => {
    toggleLogoActive(id);
  };

  const handleToggleMarqueePlay = () => {
    const updated = { ...marqueeSettings, isPaused: !marqueeSettings.isPaused };
    setMarqueeSettings(updated);
    saveMarqueeSettings(updated);
    showToast(updated.isPaused ? 'Marquee animation paused.' : 'Marquee animation resumed.');
  };

  const handleToggleMarqueeDirection = () => {
    const nextDir: 'ltr' | 'rtl' = marqueeSettings.direction === 'ltr' ? 'rtl' : 'ltr';
    const updated = { ...marqueeSettings, direction: nextDir };
    setMarqueeSettings(updated);
    saveMarqueeSettings(updated);
    showToast(`Marquee direction set to ${nextDir.toUpperCase()}.`);
  };

  const handleChangeSpeed = (speed: number) => {
    const updated = { ...marqueeSettings, speed };
    setMarqueeSettings(updated);
    saveMarqueeSettings(updated);
  };

  // ----------------------------------------------------------------------
  // Case Study Handlers
  // ----------------------------------------------------------------------
  const handleFetchCaseStudyCover = useCallback(async (rawUrl?: string) => {
    const target = normalizeWebsiteUrl(rawUrl ?? clientWebsiteUrl);
    if (!target || !isValidHttpUrl(target)) {
      setCoverFetchError('Please enter a valid Client Website URL (e.g. https://client.com).');
      return;
    }

    setIsFetchingCover(true);
    setCoverFetchError(null);
    setCoverFetchSuccess(null);

    try {
      const preview = await fetchWebsiteCoverPreview(target);
      setCaseStudyForm(prev => ({
        ...prev,
        imageUrl: preview.coverImage,
      }));
      const host = (() => {
        try {
          return new URL(preview.url).hostname;
        } catch {
          return target;
        }
      })();
      setCoverFetchSuccess(`Extracted cover image from ${host}.`);
    } catch (err: any) {
      setCoverFetchError(
        err?.message || 'Unable to extract cover image. You can upload or paste an image URL manually.'
      );
      setShowManualCoverInput(true);
    } finally {
      setIsFetchingCover(false);
    }
  }, [clientWebsiteUrl]);

  const handleClientWebsiteUrlChange = (value: string) => {
    setClientWebsiteUrl(value);
    setCoverFetchError(null);
    setCoverFetchSuccess(null);

    if (coverAutoFetchTimerRef.current) {
      clearTimeout(coverAutoFetchTimerRef.current);
    }

    const normalized = normalizeWebsiteUrl(value);
    if (normalized && isValidHttpUrl(normalized)) {
      coverAutoFetchTimerRef.current = setTimeout(() => {
        handleFetchCaseStudyCover(normalized);
      }, 750);
    }
  };

  const handleCaseStudyCoverUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setCoverFetchError(null);
    setCoverFetchSuccess(null);
    setIsFetchingCover(true);
    try {
      const uploadedUrl = await uploadImageAsset(file, 'case-studies');
      setCaseStudyForm(prev => ({ ...prev, imageUrl: uploadedUrl }));
      setCoverFetchSuccess('Uploaded custom cover image.');
    } catch (err: any) {
      setCoverFetchError(err?.message || 'Failed to upload cover image.');
    } finally {
      setIsFetchingCover(false);
      if (coverFileInputRef.current) {
        coverFileInputRef.current.value = '';
      }
    }
  };

  const handleLinkProjectChange = (projectId: string) => {
    const matched = projects.find(p => p.id === projectId);
    if (!matched) {
      setCaseStudyForm(prev => ({ ...prev, linkedProjectId: projectId }));
      return;
    }

    const projTitle =
      typeof matched.title === 'object'
        ? matched.title.en
        : (matched as any).titleEn || '';
    const projClient = matched.client || (matched as any).clientName || '';
    const projImage =
      (Array.isArray(matched.images) && matched.images[0]) ||
      matched.image ||
      (matched as any).imageUrl ||
      '';
    const projWeb =
      matched.websiteUrl || matched.liveDemoUrl || (matched as any).projectUrl || '';
    const projTags = Array.isArray(matched.tags)
      ? matched.tags.join(', ')
      : Array.isArray((matched as any).techStack)
        ? (matched as any).techStack.join(', ')
        : '';

    setCaseStudyForm(prev => ({
      ...prev,
      linkedProjectId: projectId,
      title: prev.title.trim() ? prev.title : projTitle,
      client: prev.client.trim() ? prev.client : projClient,
      techStackText: prev.techStackText.trim() ? prev.techStackText : projTags,
      imageUrl:
        prev.imageUrl && prev.imageUrl !== DEFAULT_CASE_STUDY_COVER
          ? prev.imageUrl
          : projImage || prev.imageUrl,
    }));

    if (projWeb && !clientWebsiteUrl.trim()) {
      setClientWebsiteUrl(projWeb);
    }
  };

  const handleToggleServiceOption = (option: string) => {
    setCaseStudyForm(prev => {
      const exists = prev.selectedServices.includes(option);
      const next = exists
        ? prev.selectedServices.filter(s => s !== option)
        : [...prev.selectedServices, option];
      return {
        ...prev,
        selectedServices: next,
        customOtherService: option === 'Others' && exists ? '' : prev.customOtherService,
      };
    });
  };

  const handleOpenAddCaseStudy = () => {
    if (coverAutoFetchTimerRef.current) clearTimeout(coverAutoFetchTimerRef.current);
    setClientWebsiteUrl('');
    setIsFetchingCover(false);
    setCoverFetchError(null);
    setCoverFetchSuccess(null);
    setShowManualCoverInput(false);
    setIsServicesDropdownOpen(false);
    setCaseStudyForm({
      title: '',
      categoryTag: 'CUSTOM WEB ERP · ENTERPRISE',
      selectedServices: ['Custom Web ERP (.NET Core)'],
      customOtherService: '',
      summary: '',
      solution: '',
      outcomeHighlight: '',
      techStackText: '',
      linkedProjectId: '',
      imageUrl: DEFAULT_CASE_STUDY_COVER,
      storyUrl: '#contact',
      client: '',
      industry: 'Enterprise Software',
      isProprietary: false,
      demoProductName: '',
      bookDemoUrl: '#demo'
    });
    setEditingCaseStudy(null);
    setIsAddingCaseStudy(true);
  };

  const handleOpenEditCaseStudy = (cs: CaseStudy) => {
    if (coverAutoFetchTimerRef.current) clearTimeout(coverAutoFetchTimerRef.current);
    const existingWeb = cs.websiteUrl || (cs.storyUrl && /^https?:\/\//i.test(cs.storyUrl) ? cs.storyUrl : '');
    setClientWebsiteUrl(existingWeb);
    setIsFetchingCover(false);
    setCoverFetchError(null);
    setCoverFetchSuccess(null);
    setShowManualCoverInput(false);
    setIsServicesDropdownOpen(false);
    setEditingCaseStudy(cs);

    const parsed = parseServicesField(cs.serviceField);
    const otherEntry = parsed.find(
      s => s === 'Others' || s.startsWith(OTHERS_SERVICE_PREFIX)
    );
    const customOtherText = otherEntry?.startsWith(OTHERS_SERVICE_PREFIX)
      ? otherEntry.slice(OTHERS_SERVICE_PREFIX.length)
      : '';
    const normalizedSelected = parsed.map(s =>
      s.startsWith(OTHERS_SERVICE_PREFIX) ? 'Others' : s
    );

    setCaseStudyForm({
      title: cs.title,
      categoryTag: cs.categoryTag,
      selectedServices: normalizedSelected.length > 0 ? normalizedSelected : ['Custom Web ERP (.NET Core)'],
      customOtherService: customOtherText,
      summary: cs.summary,
      solution: cs.solution || '',
      outcomeHighlight: cs.outcomeHighlight,
      techStackText: Array.isArray(cs.techStack) ? cs.techStack.join(', ') : '',
      linkedProjectId: cs.linkedProjectId || '',
      imageUrl: cs.imageUrl,
      storyUrl: cs.storyUrl || '#contact',
      client: cs.client || '',
      industry: cs.industry || '',
      isProprietary: Boolean(cs.isProprietary || normalizedSelected.includes('Proprietary Suite')),
      demoProductName: cs.demoProductName || '',
      bookDemoUrl: cs.bookDemoUrl || '#demo'
    });
    setIsAddingCaseStudy(true);
  };

  const handleSaveCaseStudy = (e: React.FormEvent) => {
    e.preventDefault();
    if (!caseStudyForm.title.trim()) return;
    if (caseStudyForm.selectedServices.length === 0) {
      showToast('Please select at least one service.');
      return;
    }

    if (!isValidUrl(caseStudyForm.storyUrl || '')) {
      showToast('Invalid CTA URL: must start with https://, /, or #');
      return;
    }
    if (!isValidUrl(caseStudyForm.imageUrl || '')) {
      showToast('Invalid Image URL: must start with https://, /, or #');
      return;
    }

    const normalizedWeb = clientWebsiteUrl.trim()
      ? normalizeWebsiteUrl(clientWebsiteUrl)
      : undefined;
    if (normalizedWeb && !isValidHttpUrl(normalizedWeb)) {
      showToast('Invalid Client Website URL: must be a valid http(s):// domain.');
      return;
    }

    const parsedTechStack = caseStudyForm.techStackText
      .split(',')
      .map(s => s.trim())
      .filter(Boolean);

    const serializedServices = serializeServicesField(
      caseStudyForm.selectedServices,
      caseStudyForm.customOtherService
    );

    const payload = {
      title: caseStudyForm.title,
      categoryTag: caseStudyForm.categoryTag,
      serviceField: serializedServices as ServiceField,
      summary: caseStudyForm.summary,
      solution: caseStudyForm.solution.trim() || undefined,
      outcomeHighlight: caseStudyForm.outcomeHighlight,
      techStack: parsedTechStack,
      linkedProjectId: caseStudyForm.linkedProjectId.trim() || undefined,
      imageUrl: caseStudyForm.imageUrl.trim() || DEFAULT_CASE_STUDY_COVER,
      websiteUrl: normalizedWeb,
      storyUrl: normalizedWeb || caseStudyForm.storyUrl || '#contact',
      client: caseStudyForm.client,
      industry: caseStudyForm.industry,
      isProprietary: caseStudyForm.isProprietary,
      demoProductName: caseStudyForm.demoProductName,
      bookDemoUrl: caseStudyForm.bookDemoUrl,
    };

    if (editingCaseStudy) {
      updateCaseStudy(editingCaseStudy.id, payload);
      showToast(`Updated case study "${caseStudyForm.title}". Synced across site & service pages.`);
    } else {
      addCaseStudy(payload);
      showToast(`Published new case study. Automatically synced to /case-studies and selected services.`);
    }
    setIsAddingCaseStudy(false);
    setEditingCaseStudy(null);
  };

  const handleDeleteCaseStudy = (id: string, title: string) => {
    if (window.confirm(`Delete case study "${title}"?`)) {
      deleteCaseStudy(id);
      showToast(`Deleted case study.`);
    }
  };

  const handleAssignHero = (id: string) => {
    assignHeroCaseStudy(id);
    showToast('Promoted case study to Left Featured Hero Card (~60%).');
  };

  const handleAssignStacked = (id: string, position: 1 | 2) => {
    assignStackedCaseStudy(id, position);
    showToast(`Assigned case study to Right Stacked Slot ${position}.`);
  };

  const handleResetDefaults = () => {
    if (window.confirm('Reset Logo Marquee and Case Studies to default CodesNStack enterprise data? This will restore original client logos and 7 service case studies.')) {
      resetB2BSectionsToDefault();
      showToast('Reset all B2B section data to defaults.');
    }
  };

  return (
    <div className="space-y-6">
      {/* Module Header Banner */}
      <div className="p-6 rounded-2xl glass-panel bg-white dark:bg-[#0E1526] border border-slate-200 dark:border-slate-800 shadow-xs relative overflow-hidden">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 relative z-10">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-50 dark:bg-indigo-950/70 border border-indigo-200 dark:border-indigo-500/30 text-indigo-700 dark:text-sky-300 text-xs font-mono font-bold mb-2">
              {mode === 'casestudies' ? <Layers className="w-3.5 h-3.5" /> : <Layout className="w-3.5 h-3.5" />}
              <span>
                {mode === 'casestudies'
                  ? 'Case Studies CMS • Single Source of Truth'
                  : 'Logo Marquee • Live Trust Strip'}
              </span>
            </div>
            <h2 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white font-heading">
              {mode === 'casestudies'
                ? 'Enterprise Case Studies Management'
                : 'Client Logos & Marquee'}
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 max-w-2xl leading-relaxed">
              {mode === 'casestudies' ? (
                <>
                  Publish and manage verified case studies in one place. Syncs automatically with{' '}
                  <strong className="text-indigo-600 dark:text-sky-300">/case-studies</strong>, service sub-pages, and optionally linked Portfolio projects.
                </>
              ) : (
                'Manage the infinite client trust strip, logo destinations, and live loop playback settings.'
              )}
            </p>
          </div>

          {mode === 'marquee' && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowMarqueeSettings(prev => !prev)}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition-colors flex items-center gap-1.5 cursor-pointer ${
                  showMarqueeSettings
                    ? 'bg-indigo-600 text-white border-indigo-600 shadow-md shadow-indigo-600/20'
                    : 'bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700'
                }`}
              >
                <Settings className="w-3.5 h-3.5" />
                <span>Settings</span>
              </button>

              <button
                type="button"
                onClick={handleResetDefaults}
                className="px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-rose-50 dark:hover:bg-rose-950/50 text-slate-700 dark:text-slate-300 hover:text-rose-600 dark:hover:text-rose-400 text-xs font-bold border border-slate-200 dark:border-slate-700 transition-colors flex items-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Restore Defaults</span>
              </button>
            </div>
          )}
        </div>

        {/* Toast Feedback Notice */}
        {feedbackNotice && (
          <div className="mt-4 p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/70 border border-emerald-300 dark:border-emerald-500/40 text-emerald-800 dark:text-emerald-300 text-xs flex items-center gap-2 animate-in fade-in duration-200">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <span className="font-medium">{feedbackNotice}</span>
          </div>
        )}
      </div>

      {/* ========================================================= */}
      {/* LOGO MARQUEE VIEW + INLINE SETTINGS PANEL                 */}
      {/* ========================================================= */}
      {mode === 'marquee' && (
        <div className="space-y-6">
          {showMarqueeSettings && (
            <div className="p-6 rounded-2xl glass-panel bg-white dark:bg-[#0E1526] border border-indigo-500/30 space-y-6 shadow-lg animate-in fade-in duration-150">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">
                    Marquee Playback &amp; Settings
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Configure horizontal marquee scrolling speed, pause-on-hover behavior, and header title text.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowMarqueeSettings(false)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
                  title="Close Settings"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[11px] font-mono uppercase font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Marquee Section Heading
                  </label>
                  <input
                    type="text"
                    value={marqueeSettings.headingText}
                    onChange={e => {
                      const updated = { ...marqueeSettings, headingText: e.target.value };
                      setMarqueeSettings(updated);
                      saveMarqueeSettings(updated);
                    }}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-mono uppercase font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Full Loop Speed ({marqueeSettings.speed} seconds)
                  </label>
                  <div className="flex items-center gap-3">
                    <input
                      type="range"
                      min={12}
                      max={60}
                      value={marqueeSettings.speed}
                      onChange={e => handleChangeSpeed(Number(e.target.value))}
                      className="w-full accent-indigo-600 cursor-pointer"
                    />
                    <span className="font-mono text-xs font-bold text-indigo-600 dark:text-sky-300 min-w-[50px]">
                      {marqueeSettings.speed}s
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-6 pt-3 border-t border-slate-100 dark:border-slate-800">
                <label className="flex items-center gap-2 cursor-pointer text-xs font-medium text-slate-700 dark:text-slate-300">
                  <input
                    type="checkbox"
                    checked={marqueeSettings.pauseOnHover}
                    onChange={e => {
                      const updated = { ...marqueeSettings, pauseOnHover: e.target.checked };
                      setMarqueeSettings(updated);
                      saveMarqueeSettings(updated);
                      showToast(e.target.checked ? 'Enabled pause-on-hover.' : 'Disabled pause-on-hover.');
                    }}
                    className="rounded text-indigo-600 focus:ring-indigo-500"
                  />
                  <span>Pause animation smoothly when hovering over logos</span>
                </label>

                <label className="flex items-center gap-2 cursor-pointer text-xs font-medium text-slate-700 dark:text-slate-300">
                  <input
                    type="checkbox"
                    checked={marqueeSettings.direction === 'rtl'}
                    onChange={e => {
                      const dir: 'ltr' | 'rtl' = e.target.checked ? 'rtl' : 'ltr';
                      const updated = { ...marqueeSettings, direction: dir };
                      setMarqueeSettings(updated);
                      saveMarqueeSettings(updated);
                      showToast(`Marquee direction set to ${dir.toUpperCase()}.`);
                    }}
                    className="rounded text-indigo-600 focus:ring-indigo-500"
                  />
                  <span>Right-to-Left (RTL) scroll direction</span>
                </label>
              </div>
            </div>
          )}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Client Logos in Live Marquee Strip
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Logos scroll automatically on the landing page trust strip. Toggle visibility or edit metadata.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleToggleMarqueePlay}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 border transition-colors cursor-pointer ${
                  marqueeSettings.isPaused
                    ? 'bg-amber-100 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 border-amber-300 dark:border-amber-700'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                }`}
              >
                {marqueeSettings.isPaused ? <Play className="w-3.5 h-3.5 text-amber-600" /> : <Pause className="w-3.5 h-3.5" />}
                <span>{marqueeSettings.isPaused ? 'Resume Loop' : 'Pause Loop'}</span>
              </button>

              <button
                type="button"
                onClick={handleToggleMarqueeDirection}
                className="px-3 py-1.5 rounded-xl text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-slate-200 dark:hover:bg-slate-700 flex items-center gap-1.5 cursor-pointer"
              >
                <ArrowRightLeft className="w-3.5 h-3.5" />
                <span>Direction ({marqueeSettings.direction.toUpperCase()})</span>
              </button>

              <button
                type="button"
                onClick={handleOpenAddLogo}
                className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs flex items-center gap-1.5 shadow-md shadow-indigo-600/20 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Add Client Logo</span>
              </button>
            </div>
          </div>

          {/* Add/Edit Logo Inline Drawer / Modal */}
          {isAddingLogo && (
            <form
              onSubmit={handleSaveLogo}
              className="p-5 rounded-2xl glass-panel bg-white dark:bg-[#0E1526] border border-indigo-500/40 space-y-4 shadow-lg animate-in fade-in duration-150"
            >
              <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
                <h4 className="font-bold text-sm text-indigo-600 dark:text-sky-300 flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4" />
                  <span>{editingLogo ? 'Edit Client Logo' : 'Add New Client Logo'}</span>
                </h4>
                <button
                  type="button"
                  onClick={() => {
                    setIsAddingLogo(false);
                    setEditingLogo(null);
                  }}
                  className="text-xs text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 cursor-pointer"
                >
                  Cancel
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] font-mono uppercase font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Company Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={logoForm.name}
                    onChange={e => setLogoForm({ ...logoForm, name: e.target.value })}
                    placeholder="e.g. Meridian Capital Assets"
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-mono uppercase font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Tagline / Specialty
                  </label>
                  <input
                    type="text"
                    value={logoForm.tagline}
                    onChange={e => setLogoForm({ ...logoForm, tagline: e.target.value })}
                    placeholder="e.g. Private Equity & Treasury"
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-mono uppercase font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Industry Category
                  </label>
                  <input
                    type="text"
                    value={logoForm.category}
                    onChange={e => setLogoForm({ ...logoForm, category: e.target.value })}
                    placeholder="e.g. Healthcare, Fintech, Energy"
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              {/* Direct File Upload & Media Preview */}
              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
                <div className="flex items-center justify-between">
                  <label className="block text-[11px] font-mono uppercase font-semibold text-slate-700 dark:text-slate-300">
                    Upload Logo Image (PNG, SVG, JPG, WebP • Max 2MB)
                  </label>
                  {(logoForm.imageUrl || logoForm.logoSvg) && (
                    <button
                      type="button"
                      onClick={handleClearLogoMedia}
                      className="text-[11px] text-rose-600 dark:text-rose-400 hover:underline flex items-center gap-1 cursor-pointer"
                    >
                      <X className="w-3 h-3" />
                      <span>Clear Image</span>
                    </button>
                  )}
                </div>

                <div className="flex flex-col sm:flex-row items-center gap-3">
                  <label className="flex-1 w-full flex items-center justify-center gap-2 px-4 py-3 rounded-xl border border-dashed border-indigo-400 dark:border-indigo-500/50 bg-white dark:bg-slate-950 hover:bg-indigo-50/50 dark:hover:bg-indigo-950/30 text-indigo-700 dark:text-sky-300 text-xs font-semibold cursor-pointer transition-colors">
                    <Upload className="w-4 h-4" />
                    <span>Choose Logo File or Drag & Drop</span>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept=".png,.jpg,.jpeg,.svg,.webp,image/*"
                      onChange={handleLogoFileUpload}
                      className="hidden"
                    />
                  </label>

                  {/* Live Preview Box */}
                  {(logoForm.imageUrl || logoForm.logoSvg) ? (
                    <div className="h-14 min-w-[120px] max-w-[180px] px-3 py-1.5 rounded-xl bg-white dark:bg-[#060913] border border-slate-200 dark:border-slate-700 flex items-center justify-center shadow-xs">
                      {logoForm.logoSvg ? (
                        <div
                          className="max-h-10 flex items-center justify-center"
                          dangerouslySetInnerHTML={{ __html: safeSvg(logoForm.logoSvg) }}
                        />
                      ) : (
                        <img
                          src={logoForm.imageUrl}
                          alt="Preview"
                          className="max-h-10 max-w-full object-contain"
                        />
                      )}
                    </div>
                  ) : (
                    <div className="h-14 min-w-[120px] px-3 py-1.5 rounded-xl border border-dashed border-slate-300 dark:border-slate-800 text-[10px] text-slate-400 flex items-center justify-center">
                      No Media Selected
                    </div>
                  )}
                </div>

                {logoUploadError && (
                  <div className="p-2.5 rounded-lg bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-500/40 text-rose-700 dark:text-rose-300 text-xs flex items-center gap-2">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    <span>{logoUploadError}</span>
                  </div>
                )}
              </div>

              <div>
                <label className="block text-[11px] font-mono uppercase font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Manual Logo SVG Markup or Image URL (Optional Fallback)
                </label>
                <textarea
                  rows={2}
                  value={logoForm.logoSvg || logoForm.imageUrl}
                  onChange={e => {
                    const val = e.target.value;
                    if (val.trim().startsWith('<svg')) {
                      setLogoForm({ ...logoForm, logoSvg: val, imageUrl: '' });
                    } else {
                      setLogoForm({ ...logoForm, imageUrl: val, logoSvg: '' });
                    }
                  }}
                  placeholder='Paste <svg>...</svg> or https://example.com/logo.png'
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-mono text-slate-900 dark:text-white resize-none"
                />
              </div>

              {/* Single Destination Link Option (Website URL OR Case Study Link) */}
              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <label className="block text-[11px] font-mono uppercase font-semibold text-slate-700 dark:text-slate-300">
                    Destination Link (Optional • Single Choice)
                  </label>
                  <div className="inline-flex rounded-lg bg-slate-200/70 dark:bg-slate-800 p-0.5 gap-0.5">
                    {(
                      [
                        { id: 'none', label: 'None' },
                        { id: 'website', label: 'Website URL (New Tab)' },
                        { id: 'case_study', label: 'Case Study Link' },
                      ] as const
                    ).map(opt => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => {
                          setLogoForm(prev => ({
                            ...prev,
                            linkType: opt.id,
                            websiteUrl: opt.id === 'website' ? prev.websiteUrl : '',
                            caseStudySlug: opt.id === 'case_study' ? prev.caseStudySlug : '',
                            caseStudyId: opt.id === 'case_study' ? prev.caseStudyId : '',
                          }));
                        }}
                        className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-all cursor-pointer ${
                          logoForm.linkType === opt.id
                            ? 'bg-indigo-600 text-white shadow-xs'
                            : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                {logoForm.linkType === 'website' && (
                  <div>
                    <input
                      type="text"
                      value={logoForm.websiteUrl}
                      onChange={e => setLogoForm({ ...logoForm, websiteUrl: e.target.value })}
                      placeholder="https://client-company.com"
                      className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white font-mono"
                    />
                    <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-1">
                      Opens in a new browser tab when clicked in the live marquee.
                    </p>
                  </div>
                )}

                {logoForm.linkType === 'case_study' && (
                  <div className="space-y-2">
                    <select
                      value={logoForm.caseStudyId || logoForm.caseStudySlug}
                      onChange={e => {
                        const val = e.target.value;
                        const matched = caseStudies.find(cs => cs.id === val);
                        if (matched) {
                          const slug = matched.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
                          setLogoForm({
                            ...logoForm,
                            caseStudyId: matched.id,
                            caseStudySlug: slug,
                          });
                        } else {
                          setLogoForm({
                            ...logoForm,
                            caseStudyId: '',
                            caseStudySlug: val,
                          });
                        }
                      }}
                      className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white"
                    >
                      <option value="">Select a Case Study…</option>
                      {caseStudies.map(cs => (
                        <option key={cs.id} value={cs.id}>
                          {cs.title} ({cs.client})
                        </option>
                      ))}
                    </select>
                    <input
                      type="text"
                      value={logoForm.caseStudySlug}
                      onChange={e => setLogoForm({ ...logoForm, caseStudySlug: e.target.value })}
                      placeholder="Case study slug (e.g. medpulse-clinical-erp)"
                      className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white font-mono"
                    />
                  </div>
                )}
              </div>

              <div className="flex items-center justify-between pt-2">
                <label className="flex items-center gap-2 cursor-pointer text-xs font-medium text-slate-700 dark:text-slate-300">
                  <input
                    type="checkbox"
                    checked={logoForm.active}
                    onChange={e => setLogoForm({ ...logoForm, active: e.target.checked })}
                    className="rounded text-indigo-600 focus:ring-indigo-500"
                  />
                  <span>Display in live public marquee</span>
                </label>

                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs shadow-md shadow-indigo-600/20 cursor-pointer"
                >
                  {editingLogo ? 'Save Changes' : 'Add Logo to Strip'}
                </button>
              </div>
            </form>
          )}

          {/* Logos Grid Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {logos.map(logo => (
              <div
                key={logo.id}
                className={`p-4 rounded-2xl glass-panel bg-white dark:bg-[#0E1526] border transition-all ${
                  logo.active
                    ? 'border-slate-200 dark:border-slate-800'
                    : 'border-dashed border-slate-300 dark:border-slate-800/60 opacity-60'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="h-10 px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-[#060913] border border-slate-200 dark:border-slate-800/80 flex items-center justify-center shrink-0 min-w-[100px]">
                    {logo.logoSvg ? (
                      <div
                        className="text-slate-900 dark:text-white"
                        dangerouslySetInnerHTML={{ __html: safeSvg(logo.logoSvg) }}
                      />
                    ) : (
                      <span className="font-bold text-xs text-slate-800 dark:text-slate-200">{logo.name}</span>
                    )}
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => handleToggleLogoActive(logo.id)}
                      className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold cursor-pointer ${
                        logo.active
                          ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-700'
                          : 'bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      {logo.active ? 'ACTIVE' : 'MUTED'}
                    </button>

                    <button
                      type="button"
                      onClick={() => handleOpenEditLogo(logo)}
                      className="p-1.5 rounded-lg text-slate-600 dark:text-slate-300 hover:text-indigo-600 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                      title="Edit"
                    >
                      <Edit className="w-3.5 h-3.5" />
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDeleteLogo(logo.id, logo.name)}
                      className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/50 cursor-pointer"
                      title="Delete"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800/80">
                  <h4 className="font-bold text-xs text-slate-900 dark:text-white font-heading">{logo.name}</h4>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">{logo.tagline || logo.category}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* CASE STUDIES VIEW                                         */}
      {/* ========================================================= */}
      {mode === 'casestudies' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Enterprise Case Studies & Operational Outcomes
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                All case studies are published to <strong className="text-indigo-600 dark:text-sky-300">/case-studies</strong> and dynamically linked to their tagged service page.
              </p>
            </div>

            <button
              type="button"
              onClick={handleOpenAddCaseStudy}
              className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs flex items-center gap-1.5 shadow-md shadow-indigo-600/20 cursor-pointer shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>Publish New Case Study</span>
            </button>
          </div>

          {/* Add / Edit Case Study Modal Form */}
          {isAddingCaseStudy && (
            <form
              onSubmit={handleSaveCaseStudy}
              className="p-5 rounded-2xl glass-panel bg-white dark:bg-[#0E1526] border border-indigo-500/40 space-y-4 shadow-xl animate-in fade-in duration-150"
            >
              <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
                <h4 className="font-bold text-sm text-indigo-600 dark:text-sky-300 flex items-center gap-1.5">
                  <Layers className="w-4 h-4" />
                  <span>{editingCaseStudy ? 'Edit Case Study' : 'Create & Publish New Case Study'}</span>
                </h4>
                <button
                  type="button"
                  onClick={() => {
                    setIsAddingCaseStudy(false);
                    setEditingCaseStudy(null);
                  }}
                  className="text-xs text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 cursor-pointer"
                >
                  Cancel
                </button>
              </div>

              {/* Group 1: Project & Overview */}
              <div className="p-4 rounded-xl bg-slate-50/70 dark:bg-slate-900/50 border border-slate-200/80 dark:border-slate-800 space-y-3.5">
                <div className="text-[10px] font-mono font-bold uppercase tracking-wider text-indigo-600 dark:text-sky-400">
                  1. Project &amp; Overview
                </div>

                <div>
                  <label className="block text-[11px] font-mono uppercase font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Link Project <span className="text-slate-400 font-normal normal-case">(Optional — auto-fills blank fields &amp; links Portfolio popup)</span>
                  </label>
                  <select
                    value={caseStudyForm.linkedProjectId}
                    onChange={e => handleLinkProjectChange(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-900 dark:text-white"
                  >
                    <option value="">None / Standalone Case Study</option>
                    {projects.map(proj => {
                      const projTitle =
                        typeof proj.title === 'object'
                          ? proj.title.en
                          : (proj as any).titleEn || 'Untitled Project';
                      return (
                        <option key={proj.id} value={proj.id}>
                          {projTitle} ({proj.client || (proj as any).clientName || 'Enterprise'})
                        </option>
                      );
                    })}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-mono uppercase font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Case Study Title *
                  </label>
                  <input
                    type="text"
                    required
                    value={caseStudyForm.title}
                    onChange={e => setCaseStudyForm({ ...caseStudyForm, title: e.target.value })}
                    placeholder="e.g. Multi-Warehouse Inventory & Supply Chain Consolidation"
                    className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white font-medium"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[11px] font-mono uppercase font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Client / Enterprise Entity
                    </label>
                    <input
                      type="text"
                      value={caseStudyForm.client}
                      onChange={e => setCaseStudyForm({ ...caseStudyForm, client: e.target.value })}
                      placeholder="Vanguard Global Logistics"
                      className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-mono uppercase font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Industry
                    </label>
                    <input
                      type="text"
                      value={caseStudyForm.industry}
                      onChange={e => setCaseStudyForm({ ...caseStudyForm, industry: e.target.value })}
                      placeholder="Logistics & Supply Chain"
                      className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-mono uppercase font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Category Tag *
                    </label>
                    <input
                      type="text"
                      required
                      value={caseStudyForm.categoryTag}
                      onChange={e => setCaseStudyForm({ ...caseStudyForm, categoryTag: e.target.value })}
                      placeholder="ODOO RESCUE · SUPPLY CHAIN"
                      className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white font-mono uppercase"
                    />
                  </div>
                </div>
              </div>

              {/* Group 2: Services & Architecture */}
              <div className="p-4 rounded-xl bg-slate-50/70 dark:bg-slate-900/50 border border-slate-200/80 dark:border-slate-800 space-y-3.5">
                <div className="text-[10px] font-mono font-bold uppercase tracking-wider text-indigo-600 dark:text-sky-400">
                  2. Services &amp; Architecture
                </div>

                {/* Multi-select Services Dropdown + Others custom input */}
                <div ref={servicesDropdownRef} className="relative">
                  <label className="block text-[11px] font-mono uppercase font-semibold text-indigo-700 dark:text-sky-300 mb-1">
                    Services *
                  </label>
                  <button
                    type="button"
                    onClick={() => setIsServicesDropdownOpen(prev => !prev)}
                    className="w-full px-3 py-2.5 rounded-xl bg-white dark:bg-slate-950 border border-indigo-200 dark:border-indigo-500/40 text-xs font-semibold text-slate-900 dark:text-white flex items-center justify-between gap-2 cursor-pointer text-left"
                  >
                    <span className="truncate">
                      {caseStudyForm.selectedServices.length === 0
                        ? 'Select one or more services…'
                        : `${caseStudyForm.selectedServices.length} service${caseStudyForm.selectedServices.length === 1 ? '' : 's'} selected`}
                    </span>
                    <ChevronDown className={`w-4 h-4 text-slate-400 shrink-0 transition-transform ${isServicesDropdownOpen ? 'rotate-180' : ''}`} />
                  </button>

                  {caseStudyForm.selectedServices.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 mt-2">
                      {caseStudyForm.selectedServices.map(svc => (
                        <span
                          key={svc}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-500/30 text-[11px] font-semibold text-indigo-700 dark:text-sky-300"
                        >
                          <span>
                            {svc === 'Others' && caseStudyForm.customOtherService.trim()
                              ? `Others: ${caseStudyForm.customOtherService.trim()}`
                              : svc}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleToggleServiceOption(svc)}
                            className="hover:text-rose-500 cursor-pointer"
                            title="Remove service"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </span>
                      ))}
                    </div>
                  )}

                  {isServicesDropdownOpen && (
                    <div className="absolute z-30 mt-1.5 w-full max-h-60 overflow-y-auto rounded-xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 shadow-xl p-1.5 space-y-0.5">
                      {[...SERVICE_FIELDS, 'Others'].map(option => {
                        const checked = caseStudyForm.selectedServices.includes(option);
                        return (
                          <button
                            key={option}
                            type="button"
                            onClick={() => handleToggleServiceOption(option)}
                            className={`w-full px-3 py-2 rounded-lg text-xs flex items-center justify-between gap-2 text-left transition-colors cursor-pointer ${
                              checked
                                ? 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-sky-300 font-bold'
                                : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800/80'
                            }`}
                          >
                            <span>{option}</span>
                            <span
                              className={`w-4 h-4 rounded flex items-center justify-center border ${
                                checked
                                  ? 'bg-indigo-600 border-indigo-600 text-white'
                                  : 'border-slate-300 dark:border-slate-600'
                              }`}
                            >
                              {checked && <Check className="w-3 h-3" />}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {caseStudyForm.selectedServices.includes('Others') && (
                    <div className="mt-2">
                      <input
                        type="text"
                        value={caseStudyForm.customOtherService}
                        onChange={e => setCaseStudyForm({ ...caseStudyForm, customOtherService: e.target.value })}
                        placeholder="Enter custom service / architectural capability..."
                        className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-950 border border-indigo-200 dark:border-indigo-500/40 text-xs text-slate-900 dark:text-white"
                      />
                    </div>
                  )}
                </div>

                <div>
                  <label className="block text-[11px] font-mono uppercase font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Challenge &amp; Architecture Solution (Summary) *
                  </label>
                  <textarea
                    rows={3}
                    required
                    value={caseStudyForm.summary}
                    onChange={e => setCaseStudyForm({ ...caseStudyForm, summary: e.target.value })}
                    placeholder="Describe the client's operational bottleneck and the architectural solution engineered by CodesNStack..."
                    className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white leading-relaxed resize-none"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-mono uppercase font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Full Case Study Details (Optional)
                    </label>
                    <textarea
                      rows={3}
                      value={caseStudyForm.solution}
                      onChange={e => setCaseStudyForm({ ...caseStudyForm, solution: e.target.value })}
                      placeholder="Deep-dive architecture narrative displayed on the full case study page..."
                      className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white leading-relaxed resize-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-mono uppercase font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Tech Stack (Comma-Separated)
                    </label>
                    <textarea
                      rows={3}
                      value={caseStudyForm.techStackText}
                      onChange={e => setCaseStudyForm({ ...caseStudyForm, techStackText: e.target.value })}
                      placeholder="e.g. .NET Core, Next.js, PostgreSQL, Redis, Docker"
                      className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white font-mono leading-relaxed resize-none"
                    />
                  </div>
                </div>
              </div>

              {/* Group 3: Outcomes & Media */}
              <div className="p-4 rounded-xl bg-slate-50/70 dark:bg-slate-900/50 border border-slate-200/80 dark:border-slate-800 space-y-3.5">
                <div className="text-[10px] font-mono font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                  3. Outcomes &amp; Media
                </div>

                <div>
                  <label className="block text-[11px] font-mono uppercase font-semibold text-emerald-700 dark:text-emerald-400 mb-1">
                    Measurable Operational Outcome (✓ Metric Line) *
                  </label>
                  <input
                    type="text"
                    required
                    value={caseStudyForm.outcomeHighlight}
                    onChange={e => setCaseStudyForm({ ...caseStudyForm, outcomeHighlight: e.target.value })}
                    placeholder="e.g. Reduced inter-warehouse reconciliation cycles by 83%."
                    className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-950 border border-emerald-300 dark:border-emerald-500/40 text-xs font-semibold text-slate-900 dark:text-white"
                  />
                </div>

              {/* Client Website URL & Auto-Extracted Cover Image Preview */}
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-mono uppercase font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Client Website URL (Auto-Fetches Cover)
                    </label>
                    <div className="flex items-center gap-2">
                      <div className="relative flex-1">
                        <Globe className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          type="text"
                          value={clientWebsiteUrl}
                          onChange={e => handleClientWebsiteUrlChange(e.target.value)}
                          placeholder="https://client-website.com"
                          className="w-full pl-8 pr-3 py-2 rounded-xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white font-mono"
                        />
                      </div>
                      <button
                        type="button"
                        disabled={isFetchingCover || !clientWebsiteUrl.trim()}
                        onClick={() => handleFetchCaseStudyCover()}
                        className="px-3 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-[11px] font-bold flex items-center gap-1.5 shrink-0 cursor-pointer transition-colors"
                      >
                        {isFetchingCover ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Camera className="w-3.5 h-3.5" />
                        )}
                        <span>{isFetchingCover ? 'Fetching…' : 'Auto-Fetch'}</span>
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-mono uppercase font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Direct Inquiry / CTA URL
                    </label>
                    <input
                      type="text"
                      value={caseStudyForm.storyUrl}
                      onChange={e => setCaseStudyForm({ ...caseStudyForm, storyUrl: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white font-mono"
                    />
                  </div>
                </div>

                {/* Live Cover Image Preview Card + Manual Override / Upload Fallback */}
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-4 p-3 rounded-xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                  <div className="relative w-full sm:w-44 h-24 rounded-lg overflow-hidden bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shrink-0">
                    <img
                      src={caseStudyForm.imageUrl || DEFAULT_CASE_STUDY_COVER}
                      alt="Case study cover preview"
                      className="w-full h-full object-cover"
                      onError={(e) => {
                        e.currentTarget.src = DEFAULT_CASE_STUDY_COVER;
                      }}
                    />
                    {isFetchingCover && (
                      <div className="absolute inset-0 bg-slate-950/65 backdrop-blur-[1px] flex flex-col items-center justify-center gap-1 text-white">
                        <Loader2 className="w-5 h-5 animate-spin text-sky-400" />
                        <span className="text-[10px] font-mono">Extracting cover…</span>
                      </div>
                    )}
                  </div>

                  <div className="flex-1 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[11px] font-semibold text-slate-700 dark:text-slate-200">
                        Live Cover Image Preview
                      </span>
                      <div className="flex items-center gap-2">
                        <label className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-[11px] font-semibold cursor-pointer transition-colors">
                          <Upload className="w-3 h-3" />
                          <span>Upload Cover</span>
                          <input
                            ref={coverFileInputRef}
                            type="file"
                            accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                            onChange={handleCaseStudyCoverUpload}
                            className="hidden"
                          />
                        </label>
                        <button
                          type="button"
                          onClick={() => setShowManualCoverInput(prev => !prev)}
                          className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 text-[11px] font-semibold cursor-pointer transition-colors"
                        >
                          {showManualCoverInput ? 'Hide Manual URL' : 'Paste Image URL'}
                        </button>
                      </div>
                    </div>

                    {coverFetchSuccess && (
                      <p className="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                        <span>{coverFetchSuccess}</span>
                      </p>
                    )}
                    {coverFetchError && (
                      <p className="text-[11px] text-rose-500 font-medium flex items-center gap-1">
                        <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                        <span>{coverFetchError}</span>
                      </p>
                    )}

                    {showManualCoverInput && (
                      <input
                        type="text"
                        value={caseStudyForm.imageUrl}
                        onChange={e => setCaseStudyForm({ ...caseStudyForm, imageUrl: e.target.value })}
                        placeholder="https://... or /uploads/..."
                        className="w-full px-3 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-[11px] text-slate-900 dark:text-white font-mono"
                      />
                    )}
                  </div>
                </div>
                </div>
              </div>

              {/* Proprietary Suite Live Demo Metadata */}
              {(caseStudyForm.selectedServices.includes('Proprietary Suite') || caseStudyForm.isProprietary) && (
                <div className="p-3.5 rounded-xl bg-indigo-50/70 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-500/30 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-mono font-bold uppercase text-indigo-700 dark:text-sky-300 flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5" />
                      Proprietary Suite Live Demo Setup
                    </span>
                    <label className="inline-flex items-center gap-1.5 cursor-pointer text-[11px] font-semibold text-indigo-600 dark:text-sky-400">
                      <input
                        type="checkbox"
                        checked={caseStudyForm.isProprietary}
                        onChange={e => setCaseStudyForm({ ...caseStudyForm, isProprietary: e.target.checked })}
                        className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                      />
                      <span>Proprietary Software Deliverable</span>
                    </label>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        Demo Product Name (Prefills Demo Modal)
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. CodesNStack Flow™ Enterprise Suite"
                        value={caseStudyForm.demoProductName}
                        onChange={e => setCaseStudyForm({ ...caseStudyForm, demoProductName: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        Live Demo Target / Booking Link
                      </label>
                      <input
                        type="text"
                        placeholder="#demo or https://calendly.com/codesnstack-demo"
                        value={caseStudyForm.bookDemoUrl}
                        onChange={e => setCaseStudyForm({ ...caseStudyForm, bookDemoUrl: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white text-xs font-mono"
                      />
                    </div>
                  </div>
                </div>
              )}

              <div className="flex justify-end pt-2">
                <button
                  type="submit"
                  className="px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs shadow-md shadow-indigo-600/20 cursor-pointer"
                >
                  {editingCaseStudy ? 'Update & Sync Case Study' : 'Publish to Live Pages'}
                </button>
              </div>
            </form>
          )}

          {/* Case Studies Table & Cards */}
          <div className="space-y-3">
            {caseStudies.map(cs => (
              <div
                key={cs.id}
                className="p-4 sm:p-5 rounded-2xl glass-panel bg-white dark:bg-[#0E1526] border border-slate-200 dark:border-slate-800 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                <div className="flex items-start gap-4">
                  <img
                    src={cs.imageUrl}
                    alt=""
                    className="w-16 h-16 rounded-xl object-cover shrink-0 border border-slate-200 dark:border-slate-700"
                  />
                  <div>
                    <div className="flex flex-wrap items-center gap-2 mb-1">
                      {parseServicesField(cs.serviceField).map((svc, idx) => (
                        <span key={idx} className="px-2 py-0.5 rounded bg-blue-50 dark:bg-blue-950/70 border border-blue-200 dark:border-blue-800 text-[10px] font-mono font-bold text-blue-700 dark:text-sky-300">
                          {svc}
                        </span>
                      ))}
                      <span className="text-[10px] font-mono font-bold uppercase text-slate-500 dark:text-slate-400">
                        {cs.categoryTag}
                      </span>
                      {cs.isHero && (
                        <span className="px-2 py-0.5 rounded bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 text-[9px] font-mono font-bold">
                          ★ HERO CARD
                        </span>
                      )}
                      {cs.isStacked && (
                        <span className="px-2 py-0.5 rounded bg-indigo-100 dark:bg-indigo-950/60 text-indigo-800 dark:text-indigo-300 text-[9px] font-mono font-bold">
                          STACKED SLOT {cs.stackedPosition || 1}
                        </span>
                      )}
                      {cs.linkedProjectId && (
                        <span className="px-2 py-0.5 rounded bg-sky-100 dark:bg-sky-950/60 text-sky-800 dark:text-sky-300 text-[9px] font-mono font-bold">
                          LINKED TO PROJECT
                        </span>
                      )}
                    </div>

                    <h4 className="font-bold text-sm text-slate-900 dark:text-white font-heading">
                      {cs.title}
                    </h4>
                    <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-1 mt-0.5">
                      Client: <strong className="text-slate-800 dark:text-slate-200">{cs.client || 'Enterprise'}</strong> • {cs.outcomeHighlight}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0 self-end md:self-center">
                  <button
                    type="button"
                    onClick={() => handleAssignHero(cs.id)}
                    disabled={cs.isHero}
                    className={`px-2.5 py-1.5 rounded-lg text-[10px] font-mono font-bold transition-all cursor-pointer ${
                      cs.isHero
                        ? 'bg-emerald-600 text-white cursor-default'
                        : 'bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    Hero Card
                  </button>

                  <button
                    type="button"
                    onClick={() => handleAssignStacked(cs.id, 1)}
                    disabled={cs.isStacked && cs.stackedPosition === 1}
                    className={`px-2.5 py-1.5 rounded-lg text-[10px] font-mono font-bold transition-all cursor-pointer ${
                      cs.isStacked && cs.stackedPosition === 1
                        ? 'bg-indigo-600 text-white cursor-default'
                        : 'bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    Slot 1
                  </button>

                  <button
                    type="button"
                    onClick={() => handleAssignStacked(cs.id, 2)}
                    disabled={cs.isStacked && cs.stackedPosition === 2}
                    className={`px-2.5 py-1.5 rounded-lg text-[10px] font-mono font-bold transition-all cursor-pointer ${
                      cs.isStacked && cs.stackedPosition === 2
                        ? 'bg-indigo-600 text-white cursor-default'
                        : 'bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    Slot 2
                  </button>

                  <button
                    type="button"
                    onClick={() => handleOpenEditCaseStudy(cs)}
                    className="p-1.5 rounded-lg text-slate-600 dark:text-slate-300 hover:text-indigo-600 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                    title="Edit Case Study"
                  >
                    <Edit className="w-4 h-4" />
                  </button>

                  <button
                    type="button"
                    onClick={() => handleDeleteCaseStudy(cs.id, cs.title)}
                    className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/50 cursor-pointer"
                    title="Delete Case Study"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

    </div>
  );
};
