import React, { useState, useEffect } from 'react';
import { useData } from '../../context/DataContext';
import { useTheme } from '../../context/ThemeContext';
import type { ServiceCategory, Project, Review, UserRole, TeamMember, AdCampaign } from '../../types';
import { OmnichannelMarketingHub } from './OmnichannelMarketingHub';
import {
  Lock,
  FolderPlus,
  MessageSquarePlus,
  RefreshCw,
  Trash2,
  Edit,
  Eye,
  EyeOff,
  Languages,
  CheckCircle,
  Star,
  Mail,
  ArrowLeft,
  Sliders,
  Sun,
  Moon,
  Users,
  Megaphone,
  Plus,
  X,
  Video,
  KeyRound,
  Key,
  ShieldAlert,
  CheckCircle2,
  Sparkles,
  UserX,
  Upload,
  Image as ImageIcon,
  AlertTriangle,
  Layout,
  ExternalLink,
  Globe,
  Camera,
  Loader2,
  ChevronLeft,
  ChevronRight,
  Layers,
  ChevronDown,
  Check,
  Zap,
  MessageSquare,
  Film
} from 'lucide-react';
import { EnterpriseCmsModule } from './EnterpriseCmsModule';
import { AutomationHubModule } from './AutomationHubModule';
import { ChatDashboardModule } from './ChatDashboardModule';
import { StorySlidesManager } from './StorySlidesManager';
import { getCaseStudies, B2B_SECTIONS_EVENT } from '../../services/b2bSectionsService';
import {
  PROJECT_SERVICE_OPTIONS,
  parseProjectServices,
  serializeProjectServices
} from '../../utils/projectServices';
import { translateReviewText } from '../../services/translationService';
import { uploadImageAsset, DEFAULT_REVIEW_AVATAR } from '../../utils/mediaHelpers';

interface AdminPortalProps {
  onBackToWebsite: () => void;
}

function normalizeWebsiteUrl(url: string): string {
  const trimmed = url ? url.trim() : '';
  if (!trimmed) return '';
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (/^[a-zA-Z0-9-]+\.[a-zA-Z0-9-.]+/.test(trimmed)) return `https://${trimmed}`;
  return trimmed;
}

function isValidUrl(url: string): boolean {
  if (!url) return true; // empty is fine
  return /^https?:\/\//.test(url) || url.startsWith('/') || url.startsWith('#');
}

export const AdminPortal: React.FC<AdminPortalProps> = ({ onBackToWebsite }) => {
  const { theme, toggleTheme } = useTheme();
  const {
    projects,
    addProject,
    updateProject,
    deleteProject,
    reviews,
    addReview,
    updateReview,
    deleteReview,
    syncGoogleReviews,
    syncGoogleBusinessProfile,
    inquiries,
    updateInquiryStatus,
    deleteInquiry,
    googleSettings,
    updateGoogleSettings,
    adminUsers,
    refreshUsers,
    updateAdminUser,
    addAdminUser,
    deleteAdminUser,
    resetUserPassword,
    resetAllPasswords,
    marketingSettings,
    updateMarketingSettings,
    addAdCampaign,
    updateAdCampaign,
    deleteAdCampaign,
    toggleAdCampaignStatus,
    resetToDefaults
  } = useData();

  // Authentication State
  const [currentUser, setCurrentUser] = useState<TeamMember | null>(() => {
    try {
      const saved = sessionStorage.getItem('codesnstack_active_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  // Verify server-side HTTP-only session cookie on mount so client sessionStorage cannot be forged
  useEffect(() => {
    let active = true;
    fetch('/api/auth/me', { credentials: 'include' })
      .then((res) => {
        if (!active) return;
        if (res.status === 401) {
          setCurrentUser(null);
          sessionStorage.removeItem('codesnstack_active_user');
        }
      })
      .catch(() => {
        // ignore transient network abort
      });
    return () => {
      active = false;
    };
  }, []);

  // Admin Password Management Modals (Team tab)
  const [showResetAllModal, setShowResetAllModal] = useState(false);
  const [resetAllCustomPass, setResetAllCustomPass] = useState('');
  const [resetAllSuccessNotice, setResetAllSuccessNotice] = useState('');
  const [userToResetPassword, setUserToResetPassword] = useState<TeamMember | null>(null);
  const [individualNewPass, setIndividualNewPass] = useState('');
  const [individualResetNotice, setIndividualResetNotice] = useState('');

  // Revoke / Remove User Access State
  const [userToRevoke, setUserToRevoke] = useState<TeamMember | null>(null);
  const [revokeSuccessNotice, setRevokeSuccessNotice] = useState('');
  const [revokeErrorNotice, setRevokeErrorNotice] = useState('');
  const [avatarUploadError, setAvatarUploadError] = useState('');

  // Active Tab
  const [activeTab, setActiveTab] = useState<
    'projects' | 'casestudies' | 'marketing' | 'automation' | 'chat' | 'story-slides' | 'reviews' | 'leads' | 'settings' | 'team' | 'logo-marquee'
  >('projects');
  const [caseStudiesCount, setCaseStudiesCount] = useState<number>(() => getCaseStudies().length);

  useEffect(() => {
    const syncCount = () => setCaseStudiesCount(getCaseStudies().length);
    syncCount();
    window.addEventListener(B2B_SECTIONS_EVENT, syncCount);
    return () => window.removeEventListener(B2B_SECTIONS_EVENT, syncCount);
  }, []);

  // Modals State
  const [showAddProjectModal, setShowAddProjectModal] = useState(false);
  const [editingProject, setEditingProject] = useState<Project | null>(null);
  const [showAddReviewModal, setShowAddReviewModal] = useState(false);
  const [editingReview, setEditingReview] = useState<Review | null>(null);
  const [showAddCampaignModal, setShowAddCampaignModal] = useState(false);
  const [showAddUserModal, setShowAddUserModal] = useState(false);


  // New / Edit Project Form
  const [projectForm, setProjectForm] = useState({
    titleEn: '',
    titleAr: '',
    category: 'erp' as ServiceCategory,
    selectedServices: ['erp'] as string[],
    customCategory: '', // conditional custom service when "others" is selected
    customTechStack: '', // Requirement 1: custom tech stack details
    websiteUrl: '', // Requirement 2: project website URL / live project link
    client: '',
    country: 'UAE / GCC',
    shortDescEn: '',
    shortDescAr: '',
    image: 'https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&w=1200&q=80',
    tags: '.NET Core Web API, Next.js, MSSQL, Redis, REST APIs',
    images: [] as string[],
    newImageUrl: '',
    isProprietary: false,
    demoProductName: '',
    demoBadgeText: 'Instant Staging Access',
    featured: true,
    completionDate: '2026-06'
  });

  const [isSavingProject, setIsSavingProject] = useState(false);
  const [projectSubmitError, setProjectSubmitError] = useState('');
  const [isCapturingScreenshots, setIsCapturingScreenshots] = useState(false);
  const [captureError, setCaptureError] = useState('');
  const [captureSuccess, setCaptureSuccess] = useState('');
  const [coverManuallyEdited, setCoverManuallyEdited] = useState(false);
  const [isProjectServicesOpen, setIsProjectServicesOpen] = useState(false);
  const projectServicesDropdownRef = React.useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isProjectServicesOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (projectServicesDropdownRef.current && !projectServicesDropdownRef.current.contains(e.target as Node)) {
        setIsProjectServicesOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isProjectServicesOpen]);

  // Review Form
  const [reviewForm, setReviewForm] = useState({
    authorName: '',
    authorRole: '',
    authorId: '',
    authorEmail: '',
    company: '',
    location: 'Dubai, UAE',
    avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=200&q=80',
    rating: 5,
    contentEn: '',
    contentAr: '',
    hasVideo: false,
    videoUrl: 'https://assets.mixkit.co/videos/preview/mixkit-software-developer-working-on-code-42994-large.mp4',
    featured: false,
    isVisible: true, // Display on public website (default: true)
    techCategory: 'dotnet' as 'dotnet' | 'odoo' | 'general',
    isGoogleReview: true,
    googleReviewUrl: 'https://maps.google.com/?q=CodesNStack+Systems'
  });

  // Review Bidirectional Translation State
  const [isTranslatingReview, setIsTranslatingReview] = useState(false);
  const [reviewTranslationNotice, setReviewTranslationNotice] = useState('');
  const reviewTranslationTimerRef = React.useRef<any>(null);

  const [isSavingReview, setIsSavingReview] = useState(false);
  const [reviewSubmitError, setReviewSubmitError] = useState('');
  const [togglingReview, setTogglingReview] = useState<{ id: string; type: 'visibility' | 'featured' } | null>(null);
  const [deletingReviewId, setDeletingReviewId] = useState<string | null>(null);
  const [reviewToast, setReviewToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [reviewAvatarError, setReviewAvatarError] = useState('');
  const [isUploadingReviewAvatar, setIsUploadingReviewAvatar] = useState(false);
  const [isDraggingReviewAvatar, setIsDraggingReviewAvatar] = useState(false);
  const reviewAvatarInputRef = React.useRef<HTMLInputElement>(null);
  const [isSavingUser, setIsSavingUser] = useState(false);
  const [userSubmitError, setUserSubmitError] = useState('');

  // Campaign Form
  const [campaignForm, setCampaignForm] = useState({
    name: '',
    platform: 'Google Ads' as AdCampaign['platform'],
    dailyBudget: 100,
    targetRegion: 'GCC (UAE, Saudi Arabia)',
  });

  // New User Form
  const [userForm, setUserForm] = useState({
    name: '',
    email: '',
    title: '',
    password: '',
    avatar: '',
    roles: ['project_manager'] as UserRole[]
  });

  // Edit User Profile State
  const [editingUser, setEditingUser] = useState<TeamMember | null>(null);
  const [editUserForm, setEditUserForm] = useState({
    name: '',
    email: '',
    title: '',
    avatar: '',
    bio: '',
    linkedinUrl: '',
    displayOrder: 0,
  });
  const [isUpdatingUser, setIsUpdatingUser] = useState(false);
  const [editUserError, setEditUserError] = useState('');
  const [editAvatarUploadError, setEditAvatarUploadError] = useState('');
  const [editUserSuccessNotice, setEditUserSuccessNotice] = useState('');

  // Google Syncing state
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncSuccessMessage, setSyncSuccessMessage] = useState('');

  // Handle Login — async against Neon DB via /api/auth/login
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setIsLoggingIn(true);

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ email: loginEmail.trim(), password: loginPassword }),
      });

      if (!res.ok) {
        const errJson = await res.json().catch(() => ({}));
        setAuthError(errJson.error || 'Invalid email or password. Please try again.');
        return;
      }

      const { user } = await res.json();
      setCurrentUser(user);
      sessionStorage.setItem('codesnstack_active_user', JSON.stringify(user));
      refreshUsers();

      // Set default tab based on roles
      if (user.roles.includes('super_admin') || user.roles.includes('admin') || user.roles.includes('project_manager')) {
        setActiveTab('projects');
      } else if (user.roles.includes('marketing_manager')) {
        setActiveTab('marketing');
      } else if (user.roles.includes('review_manager')) {
        setActiveTab('reviews');
      }
    } catch {
      setAuthError('Connection error. Please check your network and try again.');
    } finally {
      setIsLoggingIn(false);
    }
  };

  // Admin Bulk Reset All Passwords
  const handleConfirmResetAll = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser || !isSuperOrAdmin()) return;

    const newPass = resetAllPasswords(resetAllCustomPass);
    if (currentUser) {
      const updatedSelf = { ...currentUser, password: newPass };
      setCurrentUser(updatedSelf);
      sessionStorage.setItem('codesnstack_active_user', JSON.stringify(updatedSelf));
    }

    setShowResetAllModal(false);
    setResetAllCustomPass('');
    setResetAllSuccessNotice(`All team passwords have been securely updated to: "${newPass}". Team members must use this to authenticate.`);
    setTimeout(() => setResetAllSuccessNotice(''), 8000);
  };

  // Admin Individual User Reset Password
  const handleConfirmIndividualReset = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser || !isSuperOrAdmin() || !userToResetPassword) return;

    if (individualNewPass.trim().length > 0 && individualNewPass.trim().length < 6) {
      return;
    }

    const newPass = resetUserPassword(userToResetPassword.id, individualNewPass);
    if (currentUser.id === userToResetPassword.id) {
      const updatedSelf = { ...currentUser, password: newPass };
      setCurrentUser(updatedSelf);
      sessionStorage.setItem('codesnstack_active_user', JSON.stringify(updatedSelf));
    }

    const userName = userToResetPassword.name;
    setUserToResetPassword(null);
    setIndividualNewPass('');
    setIndividualResetNotice(`Password for ${userName} has been reset to: "${newPass}".`);
    setTimeout(() => setIndividualResetNotice(''), 8000);
  };

  const handleLogout = () => {
    setCurrentUser(null);
    sessionStorage.removeItem('codesnstack_active_user');
    fetch('/api/auth/logout', { method: 'POST', credentials: 'include' }).catch(() => {});
  };

  // Helper to check user permissions
  const isSuperOrAdmin = (): boolean => {
    if (!currentUser || !Array.isArray(currentUser.roles)) return false;
    return currentUser.roles.includes('super_admin') || currentUser.roles.includes('admin');
  };

  const hasRole = (role: UserRole): boolean => {
    if (!currentUser || !Array.isArray(currentUser.roles)) return false;
    return isSuperOrAdmin() || currentUser.roles.includes(role);
  };

  // Helper to verify if active tab is accessible
  const isTabAuthorized = (tab: 'projects' | 'casestudies' | 'marketing' | 'reviews' | 'leads' | 'settings' | 'team' | 'logo-marquee'): boolean => {
    if (!currentUser) return false;
    if (isSuperOrAdmin()) return true;
    switch (tab) {
      case 'projects':
        return hasRole('project_manager');
      case 'casestudies':
        return hasRole('project_manager') || hasRole('marketing_manager');
      case 'marketing':
        return hasRole('marketing_manager');
      case 'reviews':
        return hasRole('review_manager');
      case 'leads':
        return hasRole('project_manager') || hasRole('marketing_manager');
      case 'logo-marquee':
        return hasRole('project_manager') || hasRole('marketing_manager');
      case 'settings':
      case 'team':
        return isSuperOrAdmin();
      default:
        return false;
    }
  };

  // Get primary authorized tab for redirection
  const getPrimaryAuthorizedTab = (roles: UserRole[] = []): 'projects' | 'casestudies' | 'marketing' | 'reviews' | 'leads' | 'settings' | 'team' | 'logo-marquee' => {
    if (roles.includes('super_admin') || roles.includes('admin')) return 'projects';
    if (roles.includes('project_manager')) return 'projects';
    if (roles.includes('marketing_manager')) return 'marketing';
    if (roles.includes('review_manager')) return 'reviews';
    return 'projects';
  };

  // Auto-capture screenshots from Project Website URL
  const handleCaptureProjectScreenshots = async (rawUrl?: string) => {
    const target = normalizeWebsiteUrl(rawUrl ?? projectForm.websiteUrl);
    if (!target) {
      setCaptureError('Please enter a Project Website URL first.');
      return;
    }
    if (!isValidUrl(target)) {
      setCaptureError('Please enter a valid http(s) URL.');
      return;
    }

    setIsCapturingScreenshots(true);
    setCaptureError('');
    setCaptureSuccess('');

    try {
      const res = await fetch('/api/projects/capture-screenshot', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ url: target }),
      });
      const data = await res.json();
      if (!res.ok || !data?.success) {
        throw new Error(data?.error || 'Failed to capture website screenshots.');
      }

      const defaultCover =
        'https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&w=1200&q=80';
      const capturedGallery: string[] = Array.isArray(data.galleryImages) ? data.galleryImages : [];

      setProjectForm((prev) => {
        const shouldUpdateCover =
          !coverManuallyEdited || !prev.image || prev.image === defaultCover;
        const nextImage = shouldUpdateCover && data.coverImage ? data.coverImage : prev.image;
        const mergedGallery = [...prev.images];
        for (const img of capturedGallery) {
          if (img && !mergedGallery.includes(img)) {
            mergedGallery.push(img);
          }
        }
        const capturedTags = Array.isArray(data.techStack) ? data.techStack.join(', ') : '';
        return {
          ...prev,
          websiteUrl: data.url || target,
          image: nextImage,
          images: mergedGallery,
          titleEn: prev.titleEn.trim() ? prev.titleEn : (data.title || prev.titleEn),
          shortDescEn: prev.shortDescEn.trim()
            ? prev.shortDescEn
            : (data.shortDesc || data.description || prev.shortDescEn),
          tags: prev.tags.trim() ? prev.tags : (capturedTags || prev.tags),
        };
      });

      const host = (() => {
        try {
          return new URL(data.url || target).hostname;
        } catch {
          return target;
        }
      })();
      setCaptureSuccess(
        `Captured ${capturedGallery.length} preview image${capturedGallery.length === 1 ? '' : 's'} & extracted details from ${host}.`
      );
    } catch (err: any) {
      setCaptureError(
        err?.message || 'Unable to capture screenshots from this URL. You can paste an image URL or upload manually.'
      );
    } finally {
      setIsCapturingScreenshots(false);
    }
  };

  // Open Edit Project Modal
  const handleStartEditProject = (proj: any) => {
    setCaptureError('');
    setCaptureSuccess('');
    setIsProjectServicesOpen(false);
    setCoverManuallyEdited(Boolean(proj.imageUrl || proj.image));
    const parsedServices = parseProjectServices(proj.category, proj.customCategory);
    setEditingProject(proj);
    setProjectForm({
      titleEn: proj.titleEn || proj.title?.en || '',
      titleAr: proj.titleAr || proj.title?.ar || '',
      category: (parsedServices.selectedIds[0] || 'erp') as ServiceCategory,
      selectedServices: parsedServices.selectedIds,
      customCategory: parsedServices.customOther || proj.customCategory || '',
      customTechStack: proj.customTechStack || '',
      websiteUrl: proj.websiteUrl || proj.liveDemoUrl || proj.projectUrl || '',
      client: proj.clientName || proj.client || '',
      country: proj.region || proj.country || 'UAE / GCC',
      shortDescEn: proj.shortDesc?.en || '',
      shortDescAr: proj.shortDesc?.ar || '',
      image: proj.imageUrl || proj.image || '',
      tags: (proj.techStack || proj.tags || []).join(', '),
      images: Array.isArray(proj.images) ? proj.images : (proj.image ? [proj.image] : []),
      newImageUrl: '',
      isProprietary: proj.category === 'proprietary' || Boolean(proj.isProprietary),
      demoProductName: proj.demoBookingMetadata?.productName || proj.titleEn || proj.title?.en || '',
      demoBadgeText: proj.demoBookingMetadata?.badgeText || 'Instant Staging Access',
      featured: proj.featured !== undefined ? proj.featured : true,
      completionDate: proj.completionDate || '2026-06'
    });
  };

  // Save Project (Add or Edit) - Wired to POST /api/projects
  const handleSaveProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!projectForm.titleEn) return;

    if (!isValidUrl(projectForm.image)) {
      setProjectSubmitError('Invalid Project Image URL format (must begin with http:// or https://)');
      return;
    }
    for (const imgUrl of projectForm.images) {
      if (!isValidUrl(imgUrl)) {
        setProjectSubmitError('One of the project gallery image URLs is invalid (must begin with http:// or https://)');
        return;
      }
    }

    // Requirement 2: Project Website URL normalization & validation
    const normalizedWebsiteUrl = normalizeWebsiteUrl(projectForm.websiteUrl);
    if (normalizedWebsiteUrl && !isValidUrl(normalizedWebsiteUrl)) {
      setProjectSubmitError('Invalid Project Website URL format (must begin with http:// or https://)');
      return;
    }

    setIsSavingProject(true);
    setProjectSubmitError('');

    const tagsArray = projectForm.tags.split(',').map(t => t.trim()).filter(Boolean);

    const effectiveImages = projectForm.images.length > 0
      ? projectForm.images
      : [projectForm.image || 'https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&w=1200&q=80'];

    const serializedCategory = serializeProjectServices(
      projectForm.selectedServices,
      projectForm.customCategory
    );
    const hasOthers = projectForm.selectedServices.includes('others');
    const hasProprietary = projectForm.selectedServices.includes('proprietary') || Boolean(projectForm.isProprietary);

    const projectPayload: any = {
      titleEn: projectForm.titleEn,
      titleAr: projectForm.titleAr || projectForm.titleEn,
      category: serializedCategory,
      customCategory: hasOthers ? (projectForm.customCategory.trim() || 'Custom Architecture') : undefined,
      customTechStack: hasOthers ? projectForm.customTechStack.trim() : undefined,
      websiteUrl: normalizedWebsiteUrl || undefined,
      projectUrl: normalizedWebsiteUrl || undefined,
      liveDemoUrl: normalizedWebsiteUrl || undefined,
      hasLiveDemo: Boolean(normalizedWebsiteUrl),
      clientName: projectForm.client || 'Enterprise Partner',
      region: projectForm.country || 'UAE / GCC',
      imageUrl: projectForm.image || effectiveImages[0],
      images: effectiveImages,
      techStack: tagsArray,
      // Compatibility fields for immediate UI updates
      title: {
        en: projectForm.titleEn,
        ar: projectForm.titleAr || projectForm.titleEn
      },
      client: projectForm.client || 'Enterprise Partner',
      country: projectForm.country || 'UAE / GCC',
      image: projectForm.image || effectiveImages[0],
      shortDesc: {
        en: projectForm.shortDescEn || `${(hasOthers ? projectForm.customCategory || 'Custom' : serializedCategory).toUpperCase()} solution engineered for ${projectForm.client || 'Enterprise Partner'}.`,
        ar: projectForm.shortDescAr || `منظومة ${(hasOthers ? projectForm.customCategory || 'مخصصة' : serializedCategory).toUpperCase()} تم تطويرها لـ ${projectForm.client || 'الشركاء'}.`
      },
      fullDesc: {
        en: projectForm.shortDescEn || `Enterprise application engineered for ${projectForm.client || 'Enterprise Partner'}.`,
        ar: projectForm.shortDescAr || `منظومة رقمية متكاملة تم تطويرها لصالح ${projectForm.client || 'الشركاء'}.`
      },
      tags: tagsArray,
      // Requirement 4: Metric 1, Metric 2, and Metric 3 completely removed
      metrics: [],
      featured: projectForm.featured,
      isProprietary: hasProprietary,
      demoBookingMetadata: {
        enabled: hasProprietary,
        productName: projectForm.demoProductName || projectForm.titleEn,
        badgeText: projectForm.demoBadgeText || 'Instant Staging Access'
      },
      completionDate: projectForm.completionDate
    };

    try {
      if (editingProject) {
        await updateProject({
          ...projectPayload,
          id: editingProject.id
        });
        setEditingProject(null);
      } else {
        await addProject(projectPayload);
        setShowAddProjectModal(false);
      }
    } catch (err: any) {
      console.error('Failed to save project:', err);
      setProjectSubmitError(err.message || 'Failed to save project to Neon DB');
    } finally {
      setIsSavingProject(false);
    }
  };

  // Requirement 1: Restrict Edit & Delete Permissions to the Review Author Only
  // Administrators and other team members must NOT be able to edit or delete another person's review.
  const canUserModifyReview = (rev: Review | null | undefined): boolean => {
    if (!rev || !currentUser) return false;
    if (rev.authorId && rev.authorId === currentUser.id) return true;
    if (rev.authorEmail && currentUser.email && rev.authorEmail.toLowerCase() === currentUser.email.toLowerCase()) return true;
    if (!rev.authorId && !rev.authorEmail && rev.authorName && currentUser.name && rev.authorName.trim().toLowerCase() === currentUser.name.trim().toLowerCase()) return true;
    return false;
  };

  // Requirement 2: Bidirectional Auto-Translation Between English & Arabic
  const handleReviewContentEnChange = (newEn: string) => {
    setReviewForm(prev => ({ ...prev, contentEn: newEn }));
    if (reviewTranslationTimerRef.current) clearTimeout(reviewTranslationTimerRef.current);

    if (!newEn.trim()) return;

    reviewTranslationTimerRef.current = setTimeout(async () => {
      try {
        setIsTranslatingReview(true);
        setReviewTranslationNotice('Translating to Arabic…');
        const translated = await translateReviewText(newEn, 'en', 'ar');
        if (translated) {
          setReviewForm(prev => ({ ...prev, contentAr: translated }));
          setReviewTranslationNotice('Auto-translated to Arabic ✓');
          setTimeout(() => setReviewTranslationNotice(''), 3500);
        }
      } catch (err) {
        console.warn('Auto-translation to Arabic failed:', err);
      } finally {
        setIsTranslatingReview(false);
      }
    }, 700);
  };

  const handleReviewContentArChange = (newAr: string) => {
    setReviewForm(prev => ({ ...prev, contentAr: newAr }));
    if (reviewTranslationTimerRef.current) clearTimeout(reviewTranslationTimerRef.current);

    if (!newAr.trim()) return;

    reviewTranslationTimerRef.current = setTimeout(async () => {
      try {
        setIsTranslatingReview(true);
        setReviewTranslationNotice('Translating to English…');
        const translated = await translateReviewText(newAr, 'ar', 'en');
        if (translated) {
          setReviewForm(prev => ({ ...prev, contentEn: translated }));
          setReviewTranslationNotice('Auto-translated to English ✓');
          setTimeout(() => setReviewTranslationNotice(''), 3500);
        }
      } catch (err) {
        console.warn('Auto-translation to English failed:', err);
      } finally {
        setIsTranslatingReview(false);
      }
    }, 700);
  };

  const handleManualTranslate = async (target: 'ar' | 'en') => {
    try {
      setIsTranslatingReview(true);
      if (target === 'ar') {
        if (!reviewForm.contentEn.trim()) return;
        setReviewTranslationNotice('Translating to Arabic…');
        const translated = await translateReviewText(reviewForm.contentEn, 'en', 'ar');
        if (translated) {
          setReviewForm(prev => ({ ...prev, contentAr: translated }));
          setReviewTranslationNotice('Auto-translated to Arabic ✓');
          setTimeout(() => setReviewTranslationNotice(''), 3500);
        }
      } else {
        if (!reviewForm.contentAr.trim()) return;
        setReviewTranslationNotice('Translating to English…');
        const translated = await translateReviewText(reviewForm.contentAr, 'ar', 'en');
        if (translated) {
          setReviewForm(prev => ({ ...prev, contentEn: translated }));
          setReviewTranslationNotice('Auto-translated to English ✓');
          setTimeout(() => setReviewTranslationNotice(''), 3500);
        }
      }
    } catch (err) {
      console.warn('Manual translation failed:', err);
    } finally {
      setIsTranslatingReview(false);
    }
  };

  // Handle Review Client Avatar Upload (local file picker / drag-and-drop -> storage or Data URL)
  const handleReviewAvatarFile = async (file: File | undefined) => {
    if (!file) return;
    setReviewAvatarError('');
    setIsUploadingReviewAvatar(true);
    try {
      const uploadedUrl = await uploadImageAsset(file, 'review-avatars');
      setReviewForm(prev => ({ ...prev, avatar: uploadedUrl }));
    } catch (err: any) {
      setReviewAvatarError(err?.message || 'Failed to process image file.');
    } finally {
      setIsUploadingReviewAvatar(false);
      if (reviewAvatarInputRef.current) {
        reviewAvatarInputRef.current.value = '';
      }
    }
  };

  // Open Add Review Modal (reset form)
  const handleOpenAddReview = () => {
    setEditingReview(null);
    setReviewSubmitError('');
    setReviewTranslationNotice('');
    setReviewAvatarError('');
    setReviewForm({
      authorName: currentUser?.name || '',
      authorRole: currentUser?.role || 'Verified Client',
      authorId: currentUser?.id || '',
      authorEmail: currentUser?.email || '',
      company: '',
      location: 'Dubai, UAE',
      avatar: '',
      rating: 5,
      contentEn: '',
      contentAr: '',
      hasVideo: false,
      videoUrl: 'https://assets.mixkit.co/videos/preview/mixkit-software-developer-working-on-code-42994-large.mp4',
      featured: false,
      isVisible: true, // Requirement 3: Default visible/display
      techCategory: 'dotnet',
      isGoogleReview: true,
      googleReviewUrl: 'https://maps.google.com/?q=CodesNStack+Systems'
    });
    setShowAddReviewModal(true);
  };

  // Open Edit Review Modal (Author-only access)
  const handleOpenEditReview = (rev: Review) => {
    if (!canUserModifyReview(rev)) {
      alert('Permission Denied: Only the review author can edit this review. Administrators cannot edit reviews submitted by others.');
      return;
    }
    setEditingReview(rev);
    setReviewSubmitError('');
    setReviewTranslationNotice('');
    setReviewAvatarError('');
    setReviewForm({
      authorName: rev.authorName,
      authorRole: rev.authorRole,
      authorId: rev.authorId || currentUser?.id || '',
      authorEmail: rev.authorEmail || currentUser?.email || '',
      company: rev.company,
      location: rev.location || 'Dubai, UAE',
      avatar: rev.avatar || '',
      rating: rev.rating || 5,
      contentEn: typeof rev.content === 'object' ? rev.content.en : (rev.content as any),
      contentAr: typeof rev.content === 'object' ? rev.content.ar : (rev.content as any),
      hasVideo: Boolean(rev.hasVideo),
      videoUrl: rev.videoUrl || 'https://assets.mixkit.co/videos/preview/mixkit-software-developer-working-on-code-42994-large.mp4',
      featured: Boolean((rev as any).featured),
      isVisible: rev.isVisible !== undefined ? rev.isVisible : true,
      techCategory: ((rev as any).techCategory || 'dotnet') as 'dotnet' | 'odoo' | 'general',
      isGoogleReview: rev.isGoogleReview,
      googleReviewUrl: rev.googleReviewUrl || 'https://maps.google.com/?q=CodesNStack+Systems',
    });
    setShowAddReviewModal(true);
  };

  // Delete Review Handler
  const handleDeleteReview = async (rev: Review) => {
    if (!window.confirm('Are you sure you want to delete this review? This action cannot be undone.')) {
      return;
    }
    setDeletingReviewId(rev.id);
    setReviewToast(null);
    try {
      await deleteReview(rev.id);
      setReviewToast({
        message: `Deleted review by "${rev.authorName}".`,
        type: 'success',
      });
      setTimeout(() => setReviewToast(null), 3500);
    } catch (err: any) {
      setReviewToast({
        message: err?.message || 'Failed to delete review from database.',
        type: 'error',
      });
    } finally {
      setDeletingReviewId(null);
    }
  };

  // Toggle Featured status directly from card
  const handleToggleFeatured = async (rev: Review) => {
    const newFeatured = !(rev as any).featured;
    setTogglingReview({ id: rev.id, type: 'featured' });
    setReviewToast(null);
    try {
      await updateReview({
        ...rev,
        featured: newFeatured,
      } as any);
      setReviewToast({
        message: newFeatured
          ? `Spotlight pinned for "${rev.authorName}" in Neon DB.`
          : `Spotlight removed for "${rev.authorName}".`,
        type: 'success',
      });
      setTimeout(() => setReviewToast(null), 3500);
    } catch (err: any) {
      setReviewToast({
        message: err?.message || 'Failed to update spotlight status in Neon DB.',
        type: 'error',
      });
    } finally {
      setTogglingReview(null);
    }
  };

  // Requirement 3: Toggle Display / Hide Visibility directly from card
  const handleToggleVisibility = async (rev: Review) => {
    const nextVisible = rev.isVisible === false ? true : false;
    setTogglingReview({ id: rev.id, type: 'visibility' });
    setReviewToast(null);
    try {
      await updateReview({
        ...rev,
        isVisible: nextVisible,
      });
      setReviewToast({
        message: nextVisible
          ? `"${rev.authorName}" review is now Displayed on public website.`
          : `"${rev.authorName}" review is now Hidden from public website.`,
        type: 'success',
      });
      setTimeout(() => setReviewToast(null), 3500);
    } catch (err: any) {
      setReviewToast({
        message: err?.message || 'Failed to update visibility status in Neon DB.',
        type: 'error',
      });
    } finally {
      setTogglingReview(null);
    }
  };

  // Submit Review (Add or Edit - Connected strictly to Neon DB)
  const handleCreateReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewForm.authorName || !reviewForm.contentEn.trim()) return;
    setIsSavingReview(true);
    setReviewSubmitError('');

    try {
      if (editingReview) {
        if (!canUserModifyReview(editingReview)) {
          setReviewSubmitError('Permission Denied: Only the review author can edit this review.');
          setIsSavingReview(false);
          return;
        }
        await updateReview({
          ...editingReview,
          authorName: reviewForm.authorName,
          clientName: reviewForm.authorName,
          authorRole: reviewForm.authorRole || 'Managing Director',
          role: reviewForm.authorRole || 'Managing Director',
          authorId: editingReview.authorId || currentUser?.id,
          authorEmail: editingReview.authorEmail || currentUser?.email,
          company: reviewForm.company || 'Enterprise Partner',
          location: reviewForm.location || 'Dubai, UAE',
          avatar: reviewForm.avatar.trim() || DEFAULT_REVIEW_AVATAR,
          rating: Number(reviewForm.rating) || 5,
          content: {
            en: reviewForm.contentEn.replace(/Odoo 17/g, 'Odoo'),
            ar: (reviewForm.contentAr || reviewForm.contentEn).replace(/Odoo 17/g, 'Odoo'),
          },
          reviewText: reviewForm.contentEn.replace(/Odoo 17/g, 'Odoo'),
          hasVideo: Boolean(reviewForm.hasVideo),
          videoUrl: reviewForm.hasVideo ? reviewForm.videoUrl : null,
          featured: Boolean(reviewForm.featured),
          isVisible: Boolean(reviewForm.isVisible),
          techCategory: reviewForm.techCategory,
          verified: true,
        } as any);
      } else {
        await addReview({
          authorName: reviewForm.authorName,
          clientName: reviewForm.authorName,
          authorRole: reviewForm.authorRole || 'Managing Director',
          role: reviewForm.authorRole || 'Managing Director',
          authorId: currentUser?.id,
          authorEmail: currentUser?.email,
          company: reviewForm.company || 'Enterprise Partner',
          location: reviewForm.location || 'Dubai, UAE',
          avatar: reviewForm.avatar.trim() || DEFAULT_REVIEW_AVATAR,
          rating: Number(reviewForm.rating) || 5,
          content: {
            en: reviewForm.contentEn.replace(/Odoo 17/g, 'Odoo'),
            ar: (reviewForm.contentAr || reviewForm.contentEn).replace(/Odoo 17/g, 'Odoo'),
          },
          reviewText: reviewForm.contentEn.replace(/Odoo 17/g, 'Odoo'),
          hasVideo: Boolean(reviewForm.hasVideo),
          videoUrl: reviewForm.hasVideo ? reviewForm.videoUrl : null,
          featured: Boolean(reviewForm.featured),
          isVisible: Boolean(reviewForm.isVisible),
          techCategory: reviewForm.techCategory,
          date: 'Just now (Organic)',
          isGoogleReview: reviewForm.isGoogleReview,
          googleReviewUrl: reviewForm.googleReviewUrl,
          verified: true,
        } as any);
      }

      setEditingReview(null);
      setShowAddReviewModal(false);
    } catch (err: any) {
      setReviewSubmitError(err.message || 'Failed to save review to database.');
    } finally {
      setIsSavingReview(false);
    }
  };

  // Submit Campaign
  const handleCreateCampaign = (e: React.FormEvent) => {
    e.preventDefault();
    if (!campaignForm.name) return;

    addAdCampaign({
      name: campaignForm.name,
      platform: campaignForm.platform,
      status: 'active',
      dailyBudget: Number(campaignForm.dailyBudget) || 50,
      targetRegion: campaignForm.targetRegion || 'Global',
      impressions: 0,
      clicks: 0,
      conversions: 0,
      spent: 0
    });

    setShowAddCampaignModal(false);
    setCampaignForm({
      name: '',
      platform: 'Google Ads',
      dailyBudget: 100,
      targetRegion: 'GCC (UAE, Saudi Arabia)'
    });
  };

  // Handle Avatar File Upload with validation
  const handleAvatarFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    setAvatarUploadError('');
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setAvatarUploadError('Please select a valid image file (PNG, JPG, WebP, GIF).');
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      setAvatarUploadError('Profile image must be less than 2MB.');
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      if (typeof event.target?.result === 'string') {
        setUserForm(prev => ({ ...prev, avatar: event.target?.result as string }));
      }
    };
    reader.readAsDataURL(file);
  };

  // Submit User (Super Admin creates TeamMember in DB)
  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userForm.email || !userForm.name) return;
    setIsSavingUser(true);
    setUserSubmitError('');

    try {
      await addAdminUser({
        name: userForm.name,
        email: userForm.email,
        role: userForm.title || 'Team Specialist',
        title: userForm.title || 'Team Specialist',
        password: userForm.password,
        avatar: userForm.avatar ? userForm.avatar.trim() : undefined,
        roles: userForm.roles
      });

      setShowAddUserModal(false);
      setAvatarUploadError('');
      setUserForm({
        name: '',
        email: '',
        title: '',
        password: '',
        avatar: '',
        roles: ['project_manager']
      });
    } catch (err: any) {
      setUserSubmitError(err.message || 'Failed to add team member to database.');
    } finally {
      setIsSavingUser(false);
    }
  };

  const handleStartEditUser = (user: TeamMember) => {
    setEditUserError('');
    setEditAvatarUploadError('');
    setEditingUser(user);
    setEditUserForm({
      name: user.name || '',
      email: user.email || '',
      title: user.title || user.role || '',
      avatar: user.avatarUrl || user.avatar || '',
      bio: user.bio || '',
      linkedinUrl: user.linkedinUrl || '',
      displayOrder: typeof user.displayOrder === 'number' ? user.displayOrder : 0,
    });
  };

  const handleEditAvatarFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setEditAvatarUploadError('');
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setEditAvatarUploadError('Please select a valid image file (PNG, JPG, WEBP).');
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      setEditAvatarUploadError('Profile image must be less than 2MB.');
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      if (typeof event.target?.result === 'string') {
        setEditUserForm(prev => ({ ...prev, avatar: event.target?.result as string }));
      }
    };
    reader.readAsDataURL(file);
  };

  const handleUpdateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser) return;
    if (!editUserForm.name.trim()) {
      setEditUserError('Full name is required.');
      return;
    }
    if (!editUserForm.email.trim()) {
      setEditUserError('Work email is required.');
      return;
    }

    setIsUpdatingUser(true);
    setEditUserError('');
    try {
      const updated = await updateAdminUser({
        ...editingUser,
        name: editUserForm.name.trim(),
        email: editUserForm.email.trim(),
        role: editUserForm.title.trim() || 'Team Specialist',
        title: editUserForm.title.trim() || 'Team Specialist',
        avatarUrl: editUserForm.avatar.trim() || null,
        avatar: editUserForm.avatar.trim() || undefined,
        bio: editUserForm.bio.trim() || null,
        linkedinUrl: editUserForm.linkedinUrl.trim() || null,
        displayOrder: Number(editUserForm.displayOrder) || 0,
      });

      if (currentUser && currentUser.id === updated.id) {
        setCurrentUser(updated);
        sessionStorage.setItem('codesnstack_active_user', JSON.stringify(updated));
      }

      setEditUserSuccessNotice(`Updated profile for ${updated.name} and saved to database.`);
      setEditingUser(null);
    } catch (err: any) {
      setEditUserError(err?.message || 'Failed to update team member profile.');
    } finally {
      setIsUpdatingUser(false);
    }
  };

  // Handle Revoke / Remove User Access
  const handleConfirmRevokeUser = () => {
    if (!userToRevoke) return;
    setRevokeErrorNotice('');

    // Guard against last admin removal
    const adminCount = adminUsers.filter(u => (u.roles || []).includes('super_admin') || (u.roles || []).includes('admin')).length;
    const revokeRoles = userToRevoke.roles || [];
    if ((revokeRoles.includes('super_admin') || revokeRoles.includes('admin')) && adminCount <= 1) {
      setRevokeErrorNotice('Cannot revoke: Organization must maintain at least one Executive Administrator.');
      setUserToRevoke(null);
      return;
    }

    const removedName = userToRevoke.name;
    const removedId = userToRevoke.id;
    const isCurrentSession = currentUser && (
      currentUser.id === removedId ||
      (currentUser.email || '').toLowerCase() === (userToRevoke.email || '').toLowerCase()
    );

    // Delete user from state & clear all permissions
    deleteAdminUser(removedId);

    // Immediately revoke/invalidate session if this was the logged-in user
    if (isCurrentSession) {
      sessionStorage.removeItem('codesnstack_active_user');
      setCurrentUser(null);
      setAuthError('Your access permissions have been revoked by an administrator.');
      setUserToRevoke(null);
      return;
    }

    setUserToRevoke(null);
    setRevokeSuccessNotice(`Access permanently revoked and user account removed for ${removedName}.`);
    setTimeout(() => setRevokeSuccessNotice(''), 4500);
  };

  // Trigger Google Sync
  const handleTriggerGoogleSync = async () => {
    setIsSyncing(true);
    setSyncSuccessMessage('');
    await syncGoogleReviews();
    setIsSyncing(false);
    setSyncSuccessMessage('Google Reviews successfully synced with Google Business Profile!');
    setTimeout(() => setSyncSuccessMessage(''), 4000);
  };

  // ==========================================
  // 1. AUTHENTICATION LOGIN SCREEN
  // ==========================================
  if (!currentUser) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 bg-slate-50 dark:bg-slate-950 transition-colors">
        <div className="w-full max-w-lg glass-panel p-8 sm:p-10 rounded-3xl border border-slate-200 dark:border-slate-800 text-center shadow-xl bg-white dark:bg-slate-900">

          <div className="w-16 h-16 rounded-2xl bg-indigo-50 dark:bg-slate-800 border border-indigo-200 dark:border-indigo-500/30 flex items-center justify-center mx-auto mb-4 text-indigo-600 dark:text-sky-400">
            <Lock className="w-8 h-8" />
          </div>

          <h2 className="text-2xl font-black text-slate-900 dark:text-white mb-1">
            CodesNStack Command Center
          </h2>
          <p className="text-slate-500 dark:text-slate-400 text-xs mb-6">
            Private Access for Management Team (Role-Based Authorization)
          </p>

          <form onSubmit={handleLogin} className="space-y-4 text-left">
            <div>
              <label className="block text-[11px] font-mono font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">
                Authorized Work Email
              </label>
              <input
                type="email"
                required
                value={loginEmail}
                onChange={e => setLoginEmail(e.target.value)}
                placeholder="e.g. admin@codesnstack.com or pm@codesnstack.com"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white text-xs focus:outline-none focus:border-indigo-500 transition-colors"
              />
            </div>

            <div>
              <label className="block text-[11px] font-mono font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">
                Password
              </label>
              <input
                type="password"
                required
                value={loginPassword}
                onChange={e => setLoginPassword(e.target.value)}
                placeholder="Enter your account password"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white text-xs focus:outline-none focus:border-indigo-500 transition-colors"
              />
            </div>

            {authError && (
              <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-rose-600 dark:text-rose-400 text-xs text-center font-medium">
                {authError}
              </div>
            )}

            <button
              type="submit"
              disabled={isLoggingIn}
              className="w-full py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-60 disabled:cursor-not-allowed text-white font-bold text-xs transition-all shadow-md shadow-indigo-600/20 cursor-pointer flex items-center justify-center gap-2"
            >
              {isLoggingIn ? (
                <>
                  <svg className="animate-spin w-4 h-4" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                  </svg>
                  Authenticating…
                </>
              ) : (
                'Sign In to Command Center'
              )}
            </button>

            <button
              type="button"
              onClick={onBackToWebsite}
              className="w-full py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 text-xs font-semibold border border-slate-200 dark:border-slate-700 transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Return to Public Website</span>
            </button>
          </form>

          <p className="text-[10px] text-slate-400 dark:text-slate-600 text-center pt-2">
            Access restricted to authorized CodesNStack personnel only.
          </p>
        </div>
      </div>
    );
  }

  // ==========================================
  // 2. AUTHENTICATED DASHBOARD
  // ==========================================
  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 py-8 px-4 sm:px-6 lg:px-8 text-slate-800 dark:text-slate-100 transition-colors">
      <div className="max-w-7xl mx-auto space-y-7">

        {/* Top Header Bar */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-6 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-3">
            <button
              onClick={onBackToWebsite}
              className="p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-white cursor-pointer transition-colors"
              title="Return to Public Website"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight">
                  CodesNStack Command Center
                </h1>
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-50/90 dark:bg-slate-800/90 text-indigo-700 dark:text-sky-300 border border-indigo-200/90 dark:border-indigo-500/30 text-xs font-mono font-semibold shadow-xs">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                  <span className="truncate max-w-[240px] sm:max-w-none">{currentUser.email}</span>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2 mt-1">
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Signed in as <strong className="text-slate-700 dark:text-slate-200">{currentUser.name}</strong>
                </p>
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[10px] font-mono font-bold text-slate-700 dark:text-slate-300">
                  <span>{(currentUser.roles || []).map(r => r.toUpperCase().replace('_', ' ')).join(' • ')}</span>
                </div>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {/* Theme Toggle */}
            <button
              onClick={toggleTheme}
              className="p-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              title="Toggle Theme"
            >
              {theme === 'light' ? <Moon className="w-4 h-4 text-indigo-600" /> : <Sun className="w-4 h-4 text-amber-400" />}
            </button>

            <button
              onClick={onBackToWebsite}
              className="px-3.5 py-2 rounded-xl bg-indigo-50 dark:bg-slate-800 text-indigo-700 dark:text-sky-300 border border-indigo-200 dark:border-indigo-500/30 text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer"
            >
              <Eye className="w-3.5 h-3.5" />
              <span>View Website</span>
            </button>

            <button
              onClick={handleLogout}
              className="px-3.5 py-2 rounded-xl bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-rose-600 dark:text-rose-400 text-xs font-semibold border border-slate-200 dark:border-slate-800 transition-colors cursor-pointer"
            >
              Sign Out
            </button>
          </div>
        </div>

        {/* Sync Success Alert */}
        {syncSuccessMessage && (
          <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-300 dark:border-emerald-500/40 text-emerald-800 dark:text-emerald-300 text-xs flex items-center gap-2 animate-fadeIn">
            <CheckCircle className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <span>{syncSuccessMessage}</span>
          </div>
        )}

        {/* Navigation Tabs (Filtered strictly by User Role) */}
        <div className="flex flex-wrap gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
          {/* 1. Projects: Admin or Project Manager */}
          {hasRole('project_manager') && (
            <button
              onClick={() => setActiveTab('projects')}
              className={`px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2 transition-all cursor-pointer whitespace-nowrap shrink-0 ${activeTab === 'projects'
                ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/20'
                : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:text-indigo-600 dark:hover:text-white border border-slate-200 dark:border-slate-800'
                }`}
            >
              <FolderPlus className="w-4 h-4" />
              <span>Projects ({projects.length})</span>
            </button>
          )}

          {/* 2. Case Studies: Admin, Project Manager or Marketing Manager */}
          {(hasRole('project_manager') || hasRole('marketing_manager')) && (
            <button
              type="button"
              onClick={() => setActiveTab('casestudies')}
              className={`px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2 transition-all cursor-pointer whitespace-nowrap shrink-0 ${activeTab === 'casestudies'
                ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/20'
                : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:text-indigo-600 dark:hover:text-white border border-slate-200 dark:border-slate-800'
                }`}
              title="Manage Enterprise Case Studies"
            >
              <Layers className="w-4 h-4" />
              <span>Case Studies ({caseStudiesCount})</span>
            </button>
          )}

          {/* 3. Logo Marquee: Admin, Project Manager or Marketing Manager */}
          {(hasRole('project_manager') || hasRole('marketing_manager')) && (
            <button
              type="button"
              onClick={() => setActiveTab('logo-marquee')}
              className={`px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2 transition-all cursor-pointer whitespace-nowrap shrink-0 ${activeTab === 'logo-marquee'
                ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/20'
                : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:text-indigo-600 dark:hover:text-white border border-slate-200 dark:border-slate-800'
                }`}
              title="Manage Client Logos & Marquee Playback Settings"
            >
              <Layout className="w-4 h-4" />
              <span>Logo Marquee</span>
            </button>
          )}

          {/* 4. Marketing & Ads: Admin or Marketing Manager */}
          {hasRole('marketing_manager') && (
            <button
              onClick={() => setActiveTab('marketing')}
              className={`px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2 transition-all cursor-pointer whitespace-nowrap shrink-0 ${activeTab === 'marketing'
                ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/20'
                : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:text-indigo-600 dark:hover:text-white border border-slate-200 dark:border-slate-800'
                }`}
            >
              <Megaphone className="w-4 h-4" />
              <span>Marketing & Ads ({marketingSettings?.adCampaigns?.length || 0})</span>
            </button>
          )}

          {/* 4b. Automation Center: Admin, Project Manager or Marketing Manager */}
          {(hasRole('project_manager') || hasRole('marketing_manager')) && (
            <button
              type="button"
              onClick={() => setActiveTab('automation')}
              className={`px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2 transition-all cursor-pointer whitespace-nowrap shrink-0 ${activeTab === 'automation'
                ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/20'
                : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:text-indigo-600 dark:hover:text-white border border-slate-200 dark:border-slate-800'
                }`}
              title="Marketing, Email, Lead & SEO Automation Hub"
            >
              <Zap className="w-4 h-4" />
              <span>Automation</span>
            </button>
          )}

          {/* 4c. Live Chat Console: Admin, Project Manager or Marketing Manager */}
          {(hasRole('project_manager') || hasRole('marketing_manager')) && (
            <button
              type="button"
              onClick={() => setActiveTab('chat')}
              className={`px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2 transition-all cursor-pointer whitespace-nowrap shrink-0 ${activeTab === 'chat'
                ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/20'
                : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:text-indigo-600 dark:hover:text-white border border-slate-200 dark:border-slate-800'
                }`}
              title="AI Bot & Human Agent Live Chat Console"
            >
              <MessageSquare className="w-4 h-4" />
              <span>Live Chat</span>
            </button>
          )}

          {/* 4d. Hero Story Slides Manager: Admin, Project Manager or Marketing Manager */}
          {(hasRole('project_manager') || hasRole('marketing_manager')) && (
            <button
              type="button"
              onClick={() => setActiveTab('story-slides')}
              className={`px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2 transition-all cursor-pointer whitespace-nowrap shrink-0 ${activeTab === 'story-slides'
                ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/20'
                : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:text-indigo-600 dark:hover:text-white border border-slate-200 dark:border-slate-800'
                }`}
              title="Edit DB-driven Hero Explainer Reel Chapters"
            >
              <Film className="w-4 h-4" />
              <span>Hero Reels</span>
            </button>
          )}

          {/* 5. Reviews: Admin or Review Manager */}
          {hasRole('review_manager') && (
            <button
              onClick={() => setActiveTab('reviews')}
              className={`px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2 transition-all cursor-pointer whitespace-nowrap shrink-0 ${activeTab === 'reviews'
                ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/20'
                : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:text-indigo-600 dark:hover:text-white border border-slate-200 dark:border-slate-800'
                }`}
            >
              <Star className="w-4 h-4" />
              <span>Reviews ({reviews.length})</span>
            </button>
          )}

          {/* 6. Inquiries & Leads: Admin, Project Manager or Marketing Manager */}
          {(hasRole('project_manager') || hasRole('marketing_manager')) && (
            <button
              onClick={() => setActiveTab('leads')}
              className={`px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2 transition-all cursor-pointer whitespace-nowrap shrink-0 ${activeTab === 'leads'
                ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/20'
                : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:text-indigo-600 dark:hover:text-white border border-slate-200 dark:border-slate-800'
                }`}
            >
              <Mail className="w-4 h-4" />
              <span>Inquiries & Leads ({inquiries.length})</span>
            </button>
          )}

          {/* 7. Team & Roles: Super Admin / Admin Only */}
          {isSuperOrAdmin() && (
            <button
              onClick={() => setActiveTab('team')}
              className={`px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2 transition-all cursor-pointer whitespace-nowrap shrink-0 ${activeTab === 'team'
                ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/20'
                : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:text-indigo-600 dark:hover:text-white border border-slate-200 dark:border-slate-800'
                }`}
            >
              <Users className="w-4 h-4" />
              <span>Team & Roles ({adminUsers.length})</span>
            </button>
          )}

          {/* 8. System Settings: Super Admin / Admin Only */}
          {isSuperOrAdmin() && (
            <button
              onClick={() => setActiveTab('settings')}
              className={`px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2 transition-all cursor-pointer whitespace-nowrap shrink-0 ${activeTab === 'settings'
                ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/20'
                : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:text-indigo-600 dark:hover:text-white border border-slate-200 dark:border-slate-800'
                }`}
            >
              <Sliders className="w-4 h-4" />
              <span>System Settings</span>
            </button>
          )}
        </div>

        {/* ==========================================
            TAB 1: PROJECTS (Add / Edit / Delete)
            ========================================== */}
        {activeTab === 'projects' && hasRole('project_manager') && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                  Portfolio Deliverables & Client Redirects
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Add, edit descriptions, tech stacks, metrics, and live URL redirects.
                </p>
              </div>
              <button
                onClick={() => {
                  setEditingProject(null);
                  setProjectForm({
                    titleEn: '',
                    titleAr: '',
                    category: 'erp',
                    selectedServices: ['erp'],
                    customCategory: '',
                    customTechStack: '',
                    websiteUrl: '',
                    client: '',
                    country: 'UAE / GCC',
                    shortDescEn: '',
                    shortDescAr: '',
                    image: 'https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&w=1200&q=80',
                    tags: '.NET Core Web API, Next.js, MSSQL, Redis, REST APIs',
                    images: [],
                    newImageUrl: '',
                    isProprietary: false,
                    demoProductName: '',
                    demoBadgeText: 'Instant Staging Access',
                    featured: true,
                    completionDate: '2026-06'
                  });
                  setIsProjectServicesOpen(false);
                  setCaptureError('');
                  setCaptureSuccess('');
                  setCoverManuallyEdited(false);
                  setShowAddProjectModal(true);
                }}
                className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs flex items-center gap-1.5 transition-all shadow-md shadow-indigo-600/20 cursor-pointer"
              >
                <FolderPlus className="w-4 h-4" />
                <span>Add New Project</span>
              </button>
            </div>

            {/* Projects Table */}
            <div className="glass-panel rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden bg-white dark:bg-slate-900 shadow-xs">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs text-slate-600 dark:text-slate-300">
                  <thead className="bg-slate-100 dark:bg-slate-800/80 text-slate-700 dark:text-slate-200 uppercase font-mono text-[10px] font-bold border-b border-slate-200 dark:border-slate-800">
                    <tr>
                      <th className="px-6 py-4 whitespace-nowrap">Project</th>
                      <th className="px-6 py-4 whitespace-nowrap">Services</th>
                      <th className="px-6 py-4 whitespace-nowrap">Client / Region</th>
                      <th className="px-6 py-4 whitespace-nowrap">Images & Views</th>
                      <th className="px-6 py-4 text-right whitespace-nowrap">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                    {projects.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="px-6 py-12 text-center text-slate-500 dark:text-slate-400 text-xs">
                          <FolderPlus className="w-8 h-8 mx-auto mb-2 opacity-40 text-indigo-500" />
                          <p className="font-semibold text-slate-700 dark:text-slate-300">No project deliverables in Neon DB</p>
                          <p className="text-[11px] mt-1">Click "Add New Project" above to create your first portfolio entry.</p>
                        </td>
                      </tr>
                    ) : (
                      projects.map(proj => {
                        const titleEn = proj.title?.en || (proj as any).titleEn || 'Untitled Deliverable';
                        const titleAr = proj.title?.ar || (proj as any).titleAr || titleEn;
                        const client = proj.client || (proj as any).clientName || 'Enterprise Partner';
                        const country = proj.country || (proj as any).region || 'UAE / GCC';
                        const image = proj.image || (proj as any).imageUrl || 'https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&w=1200&q=80';
                        const projectImages = Array.isArray(proj.images) && proj.images.length > 0 ? proj.images : (image ? [image] : []);

                        return (
                          <tr key={proj.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors">
                            <td className="px-6 py-4 whitespace-nowrap">
                              <div className="flex items-center gap-3">
                                <img
                                  src={image}
                                  alt=""
                                  className="w-10 h-10 rounded-lg object-cover"
                                  onError={(e) => {
                                    e.currentTarget.src = 'https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&w=1200&q=80';
                                  }}
                                />
                                <div>
                                  <div className="font-bold text-slate-900 dark:text-white text-sm">
                                    {titleEn}
                                  </div>
                                  <div className="text-[11px] text-indigo-600 dark:text-sky-400 font-arabic">
                                    {titleAr}
                                  </div>
                                </div>
                              </div>
                            </td>
                            <td className="px-6 py-4">
                              {(() => {
                                const { displayLabels } = parseProjectServices(proj.category, proj.customCategory);
                                const visibleBadges = displayLabels.slice(0, 3);
                                const overflowCount = displayLabels.length - visibleBadges.length;
                                return (
                                  <div
                                    className="flex flex-wrap items-center gap-1 max-w-[230px]"
                                    title={displayLabels.join(', ')}
                                  >
                                    {visibleBadges.map((label, idx) => (
                                      <span
                                        key={idx}
                                        className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-indigo-700 dark:text-sky-300 font-mono text-[10px] uppercase font-bold border border-slate-200 dark:border-slate-700 whitespace-nowrap"
                                      >
                                        {label}
                                      </span>
                                    ))}
                                    {overflowCount > 0 && (
                                      <span className="px-1.5 py-0.5 rounded-md bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-sky-300 font-mono text-[10px] font-bold border border-indigo-200 dark:border-indigo-500/30 whitespace-nowrap">
                                        +{overflowCount}
                                      </span>
                                    )}
                                  </div>
                                );
                              })()}
                              {(proj.websiteUrl || (proj as any).liveDemoUrl || (proj as any).projectUrl) && (
                                <a
                                  href={proj.websiteUrl || (proj as any).liveDemoUrl || (proj as any).projectUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="mt-1 flex items-center gap-1 text-[10px] font-mono text-indigo-600 dark:text-sky-400 hover:underline"
                                  title="Open live project link"
                                >
                                  <ExternalLink className="w-2.5 h-2.5" />
                                  <span className="truncate max-w-[130px]">
                                    {(proj.websiteUrl || (proj as any).liveDemoUrl || (proj as any).projectUrl).replace(/^https?:\/\//, '')}
                                  </span>
                                </a>
                              )}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap">
                              <div className="font-medium text-slate-800 dark:text-slate-200">
                                {client}
                              </div>
                              <div className="text-slate-500 dark:text-slate-400 text-[10px] font-medium">
                                {country}
                              </div>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap">
                              <div className="flex items-center gap-1.5">
                                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-mono text-[11px] font-semibold">
                                  <ImageIcon className="w-3.5 h-3.5 text-indigo-500" />
                                  <span>{projectImages.length} image{projectImages.length === 1 ? '' : 's'}</span>
                                </span>
                              </div>
                            </td>
                            <td className="px-6 py-4 text-right whitespace-nowrap">
                              <div className="flex items-center justify-end gap-2">
                                <button
                                  onClick={() => handleStartEditProject(proj)}
                                  className="p-2 rounded-lg bg-indigo-50 dark:bg-slate-800 hover:bg-indigo-100 text-indigo-600 dark:text-sky-400 border border-indigo-200 dark:border-slate-700 transition-colors cursor-pointer"
                                  title="Edit Project Details"
                                >
                                  <Edit className="w-4 h-4" />
                                </button>
                                <button
                                  onClick={async () => {
                                    if (window.confirm(`Delete project "${titleEn}" permanently from database?`)) {
                                      try {
                                        await deleteProject(proj.id);
                                      } catch (err: any) {
                                        alert(`Failed to delete project: ${err.message}`);
                                      }
                                    }
                                  }}
                                  className="p-2 rounded-lg bg-rose-50 dark:bg-rose-950/40 hover:bg-rose-100 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-800/40 transition-colors cursor-pointer"
                                  title="Delete Project Permanently"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ==========================================
            TAB 2: MARKETING & ADS MANAGEMENT (Omnichannel Hub)
            ========================================== */}
        {activeTab === 'marketing' && hasRole('marketing_manager') && (
          <OmnichannelMarketingHub
            marketingSettings={marketingSettings}
            updateMarketingSettings={updateMarketingSettings}
            addAdCampaign={addAdCampaign}
            updateAdCampaign={updateAdCampaign}
            deleteAdCampaign={deleteAdCampaign}
            toggleAdCampaignStatus={toggleAdCampaignStatus}
            canManage={hasRole('marketing_manager')}
          />
        )}

        {activeTab === 'automation' && (hasRole('project_manager') || hasRole('marketing_manager')) && (
          <AutomationHubModule
            inquiries={inquiries}
            adCampaigns={marketingSettings?.adCampaigns || []}
          />
        )}

        {activeTab === 'chat' && (hasRole('project_manager') || hasRole('marketing_manager')) && (
          <ChatDashboardModule agentName={currentUser?.name || 'CodesNStack Specialist'} />
        )}

        {activeTab === 'story-slides' && (hasRole('project_manager') || hasRole('marketing_manager')) && (
          <StorySlidesManager />
        )}

        {/* ==========================================
            TAB 3: REVIEWS & GOOGLE SYNC
            ========================================== */}
        {activeTab === 'reviews' && hasRole('review_manager') && (
          <div className="space-y-6">
            <div className="glass-panel p-6 rounded-2xl border border-slate-200 dark:border-slate-800 flex flex-col md:flex-row items-center justify-between gap-4 bg-white dark:bg-slate-900 shadow-xs">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-xl bg-white dark:bg-slate-800 flex items-center justify-center p-2 shrink-0 border border-slate-200 dark:border-slate-700">
                  <svg className="w-full h-full" viewBox="0 0 24 24">
                    <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.66-5.17 3.66-9.17z" />
                    <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.25v3.15C3.26 21.36 7.35 24 12 24z" />
                    <path fill="#FBBC05" d="M5.28 14.27c-.25-.72-.38-1.49-.38-2.27s.13-1.55.38-2.27V6.58H1.25C.45 8.18 0 9.98 0 12s.45 3.82 1.25 5.42l4.03-3.15z" />
                    <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.35 0 3.26 2.64 1.25 6.58l4.03 3.15c.95-2.83 3.6-4.98 6.72-4.98z" />
                  </svg>
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 dark:text-white text-sm">
                    Google Business Profile Reputation Sync
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Live Score: <span className="text-amber-800 dark:text-amber-400 font-bold">{googleSettings.overallRating} ★</span> ({googleSettings.totalReviewsCount} Reviews) • Last Sync: {googleSettings.lastSyncTimestamp}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3 w-full md:w-auto">
                <button
                  onClick={handleTriggerGoogleSync}
                  disabled={isSyncing}
                  className="w-full md:w-auto px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-indigo-600 dark:text-sky-400 border border-slate-200 dark:border-slate-700 text-xs font-bold flex items-center justify-center gap-2 transition-all disabled:opacity-50 cursor-pointer"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
                  <span>{isSyncing ? 'Syncing with Google...' : 'Trigger Google Reviews Sync'}</span>
                </button>

                <button
                  onClick={handleOpenAddReview}
                  className="w-full md:w-auto px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs flex items-center justify-center gap-1.5 transition-all shadow-xs cursor-pointer"
                >
                  <MessageSquarePlus className="w-4 h-4" />
                  <span>Add Review</span>
                </button>
              </div>
            </div>

            {reviewToast && (
              <div
                className={`mb-4 px-4 py-3 rounded-xl border text-xs font-semibold flex items-center justify-between transition-all ${
                  reviewToast.type === 'success'
                    ? 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300'
                    : 'bg-rose-50 dark:bg-rose-950/60 border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300'
                }`}
              >
                <span>{reviewToast.message}</span>
                <button
                  type="button"
                  onClick={() => setReviewToast(null)}
                  className="ml-4 opacity-70 hover:opacity-100 cursor-pointer"
                >
                  ✕
                </button>
              </div>
            )}

            {/* Reviews Cards List */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {reviews.map(rev => {
                const isAuthor = canUserModifyReview(rev);
                const isDisplayed = rev.isVisible !== false;

                return (
                  <div
                    key={rev.id}
                    className="glass-panel p-5 rounded-2xl border border-slate-200 dark:border-slate-800 flex flex-col justify-between bg-white dark:bg-slate-900 shadow-xs transition-colors"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-3 mb-3">
                        <div className="flex items-center gap-3">
                          <img
                            src={rev.avatar}
                            alt=""
                            className="w-10 h-10 rounded-full object-cover"
                            onError={(e) => {
                              e.currentTarget.src = 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=200&q=80';
                            }}
                          />
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="font-bold text-slate-900 dark:text-white text-sm">
                                {rev.authorName}
                              </span>
                              {/* Tech Category Badge */}
                              {(rev as any).techCategory === 'odoo' ? (
                                <span className="px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-400/30 text-[9px] font-mono font-bold text-emerald-800 dark:text-emerald-400">
                                  Odoo
                                </span>
                              ) : (rev as any).techCategory === 'dotnet' ? (
                                <span className="px-2 py-0.5 rounded-full bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-400/30 text-[9px] font-mono font-bold text-indigo-800 dark:text-sky-300">
                                  .NET
                                </span>
                              ) : null}
                            </div>
                            <div className="text-[11px] text-slate-500 dark:text-slate-400 font-medium flex items-center gap-2 flex-wrap">
                              <span>{rev.authorRole} • {rev.company}</span>
                              {isAuthor && (
                                <span className="px-1.5 py-0.2 rounded bg-indigo-50 dark:bg-indigo-950/70 text-indigo-600 dark:text-sky-300 font-bold text-[9px] border border-indigo-200 dark:border-indigo-500/30">
                                  Your Review (Author)
                                </span>
                              )}
                            </div>
                          </div>
                        </div>

                        <div className="flex flex-col items-end gap-1 shrink-0">
                          <div className="flex items-center gap-1 text-amber-700 dark:text-amber-400 font-bold whitespace-nowrap">
                            <Star className="w-3.5 h-3.5 fill-amber-600 dark:fill-amber-400" />
                            <span className="font-bold text-xs">{rev.rating}.0</span>
                          </div>
                          {rev.hasVideo && (
                            <span className="text-[10px] font-mono text-sky-400 flex items-center gap-0.5 whitespace-nowrap shrink-0">
                              <Video className="w-2.5 h-2.5 shrink-0" /> Video
                            </span>
                          )}
                        </div>
                      </div>

                      <p className="text-slate-600 dark:text-slate-300 text-xs leading-relaxed italic mb-2">
                        "{rev.content.en}"
                      </p>
                      {rev.content.ar && rev.content.ar.trim() !== rev.content.en.trim() && (
                        <p className="text-indigo-600 dark:text-sky-300/80 text-xs font-arabic leading-relaxed">
                          "{rev.content.ar}"
                        </p>
                      )}
                    </div>

                    <div className="pt-3 mt-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between text-[11px] flex-wrap gap-2">
                      <div className="flex items-center gap-2 flex-wrap">
                        {/* Requirement 3: Visibility Control (Display / Hide) */}
                        <button
                          type="button"
                          disabled={togglingReview?.id === rev.id && togglingReview?.type === 'visibility'}
                          onClick={() => handleToggleVisibility(rev)}
                          className={`px-2.5 py-1 rounded-lg text-[10px] font-bold flex items-center gap-1 transition-all cursor-pointer disabled:opacity-50 ${
                            isDisplayed
                              ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 border border-emerald-400/40'
                              : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border border-slate-300 dark:border-slate-700'
                          }`}
                          title="Click to toggle Public Website visibility"
                        >
                          {togglingReview?.id === rev.id && togglingReview?.type === 'visibility' ? (
                            <span className="w-3 h-3 border-2 border-current border-t-transparent rounded-full animate-spin" />
                          ) : isDisplayed ? (
                            <Eye className="w-3 h-3 text-emerald-500" />
                          ) : (
                            <EyeOff className="w-3 h-3 text-slate-400" />
                          )}
                          <span>{isDisplayed ? 'Display' : 'Hide'}</span>
                        </button>

                        {/* Featured Spotlight Toggle Button */}
                        <button
                          type="button"
                          disabled={togglingReview?.id === rev.id && togglingReview?.type === 'featured'}
                          onClick={() => handleToggleFeatured(rev)}
                          className={`px-2.5 py-1 rounded-lg text-[10px] font-bold flex items-center gap-1 transition-all cursor-pointer disabled:opacity-50 ${(rev as any).featured
                            ? 'bg-amber-500 text-slate-950 shadow-sm'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:text-amber-500 border border-slate-200 dark:border-slate-700'
                            }`}
                          title="Click to pin or unpin from 40% Left Spotlight"
                        >
                          {togglingReview?.id === rev.id && togglingReview?.type === 'featured' ? (
                            <span className="w-3 h-3 border-2 border-current border-t-transparent rounded-full animate-spin" />
                          ) : (
                            <Star className={`w-3 h-3 ${(rev as any).featured ? 'fill-current' : ''}`} />
                          )}
                          <span>{(rev as any).featured ? 'Spotlight' : 'Set Spotlight'}</span>
                        </button>

                        {/* Delete Review Button */}
                        <button
                          type="button"
                          disabled={deletingReviewId === rev.id}
                          onClick={() => handleDeleteReview(rev)}
                          className="px-2.5 py-1 rounded-lg text-[10px] font-bold flex items-center gap-1 transition-all cursor-pointer disabled:opacity-50 bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 border border-rose-300/60 dark:border-rose-500/30 hover:bg-rose-100 dark:hover:bg-rose-900/60"
                          title="Delete this review"
                        >
                          {deletingReviewId === rev.id ? (
                            <span className="w-3 h-3 border-2 border-current border-t-transparent rounded-full animate-spin" />
                          ) : (
                            <Trash2 className="w-3 h-3" />
                          )}
                          <span>Delete</span>
                        </button>

                        <span className="text-slate-500 dark:text-slate-400 font-mono font-medium text-[10px]">{rev.date}</span>
                      </div>

                      {/* Requirement 1: Restrict Edit to Review Author Only */}
                      <div className="flex items-center gap-2">
                        {isAuthor ? (
                          <button
                            onClick={() => handleOpenEditReview(rev)}
                            className="text-indigo-600 dark:text-sky-400 hover:underline flex items-center gap-1 text-xs cursor-pointer font-semibold"
                          >
                            <Edit className="w-3 h-3" />
                            <span>Edit</span>
                          </button>
                        ) : (
                          <span
                            className="inline-flex items-center gap-1 text-[10px] font-mono text-slate-400 dark:text-slate-500 py-0.5 px-2 rounded-md bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800 cursor-not-allowed"
                            title="Only the review author can edit this review. Command Center admins cannot edit other reviewers' submissions."
                          >
                            <Lock className="w-3 h-3 text-slate-400" />
                            <span>Author Locked</span>
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ==========================================
            TAB 4: LEADS & INQUIRIES
            ========================================== */}
        {activeTab === 'leads' && (hasRole('project_manager') || hasRole('marketing_manager')) && (
          <div className="space-y-6">
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                Client Proposals & Estimator Submissions
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Incoming leads with client-specified tech stacks and budget scopes.
              </p>
            </div>

            {inquiries.length === 0 ? (
              <div className="glass-panel p-12 text-center rounded-2xl border border-slate-200 dark:border-slate-800 text-slate-400 text-sm bg-white dark:bg-slate-900">
                No inquiries received yet. Leads submitted through the public website will appear here in real-time.
              </div>
            ) : (
              <div className="space-y-4">
                {inquiries.map(inq => (
                  <div
                    key={inq.id}
                    className="glass-panel p-6 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-4 bg-white dark:bg-slate-900 shadow-xs"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-200 dark:border-slate-800">
                      <div>
                        <h3 className="text-base font-bold text-slate-900 dark:text-white">
                          {inq.name}
                        </h3>
                        <div className="text-xs text-slate-500 dark:text-slate-400 flex flex-wrap items-center gap-3 mt-0.5">
                          <span>Email: <strong className="text-slate-700 dark:text-slate-200">{inq.email}</strong></span>
                          {inq.phone && <span>Phone: <strong className="text-slate-700 dark:text-slate-200">{inq.phone}</strong></span>}
                          {inq.company && <span>Company: <strong className="text-slate-700 dark:text-slate-200">{inq.company}</strong></span>}
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <select
                          value={inq.status}
                          onChange={e => updateInquiryStatus(inq.id, e.target.value as any)}
                          className="px-3 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-indigo-600 dark:text-sky-300"
                        >
                          <option value="new">New Lead</option>
                          <option value="contacted">Contacted</option>
                          <option value="proposal_sent">Proposal Sent</option>
                          <option value="closed">Closed / Won</option>
                        </select>
                        <button
                          onClick={() => deleteInquiry(inq.id)}
                          className="p-1.5 rounded-lg bg-rose-50 dark:bg-rose-950/40 text-rose-500 hover:bg-rose-100"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                      <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                        <span className="text-slate-500 dark:text-slate-400 block text-[10px] uppercase font-mono font-semibold">Service Requested</span>
                        <span className="font-semibold text-slate-900 dark:text-white">{inq.serviceType}</span>
                      </div>
                      <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                        <span className="text-slate-500 dark:text-slate-400 block text-[10px] uppercase font-mono font-semibold">Budget Bracket</span>
                        <span className="font-semibold text-indigo-800 dark:text-sky-400">{inq.budget}</span>
                      </div>
                      <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                        <span className="text-slate-500 dark:text-slate-400 block text-[10px] uppercase font-mono font-semibold">Target Timeline</span>
                        <span className="font-semibold text-slate-800 dark:text-slate-200">{inq.timeline}</span>
                      </div>
                    </div>

                    {inq.customStack && inq.customStack.length > 0 && (
                      <div className="text-xs">
                        <span className="text-[10px] uppercase font-mono text-slate-500 dark:text-slate-400 block mb-1 font-semibold">Client Specified Tech Stacks:</span>
                        <div className="flex flex-wrap gap-1.5">
                          {inq.customStack.map((s, i) => (
                            <span key={i} className="px-2 py-0.5 rounded-md bg-indigo-50 dark:bg-slate-800 text-[10px] font-mono font-semibold text-indigo-700 dark:text-sky-300 border border-indigo-200 dark:border-slate-700">
                              {s}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}

                    {inq.message && (
                      <p className="text-xs text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-800/60 p-3 rounded-xl border border-slate-200 dark:border-slate-700 leading-relaxed">
                        {inq.message}
                      </p>
                    )}

                    <div className="text-[10px] text-slate-400 font-mono">
                      Received on {new Date(inq.createdAt).toLocaleString()}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ==========================================
            TAB 5: SYSTEM SETTINGS (Super Admin / Admin Only)
            ========================================== */}
        {activeTab === 'settings' && isSuperOrAdmin() && (
          <div className="space-y-6 max-w-4xl">
            {/* Section 1: Google Business Profile & Place Mapping */}
            <div className="glass-panel p-6 sm:p-8 rounded-3xl border border-slate-200 dark:border-slate-800 space-y-5 bg-white dark:bg-slate-900 shadow-xs">
              <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-100 dark:border-slate-800">
                <div>
                  <div className="text-[10px] font-mono font-bold uppercase tracking-wider text-indigo-600 dark:text-sky-400 mb-1">
                    1. Business Identity &amp; Links
                  </div>
                  <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                    Google Business Profile, Maps &amp; Reviews Mapping
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Map your Google Business Profile, Google Maps location, and Places API to sync live client reviews.
                  </p>
                </div>
                <span className="px-2.5 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-[11px] font-mono font-semibold text-slate-600 dark:text-slate-300 shrink-0">
                  Live score: {googleSettings.overallRating}/5 ({googleSettings.totalReviewsCount})
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                      Google Business Place ID
                    </label>
                    <a
                      href="https://developers.google.com/maps/documentation/places/web-service/place-id"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[11px] text-indigo-600 dark:text-sky-400 hover:underline"
                    >
                      Find Place ID ↗
                    </a>
                  </div>
                  <input
                    type="text"
                    placeholder="e.g. ChIJN1t_tDeuEmsRUsoyG83frY4"
                    value={googleSettings.placeId}
                    onChange={e => updateGoogleSettings({ placeId: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white text-xs font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Google Business Profile Name
                  </label>
                  <input
                    type="text"
                    value={googleSettings.businessName}
                    onChange={e => updateGoogleSettings({ businessName: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white text-xs"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Google Maps Location URL
                  </label>
                  <input
                    type="text"
                    placeholder="https://maps.google.com/?q=..."
                    value={googleSettings.googleMapsUrl}
                    onChange={e => updateGoogleSettings({ googleMapsUrl: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white text-xs font-mono"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                      Google Business Profile &ldquo;Write a Review&rdquo; URL
                    </label>
                    {googleSettings.placeId && (
                      <button
                        type="button"
                        onClick={() =>
                          updateGoogleSettings({
                            googleBusinessProfileUrl: `https://search.google.com/local/writereview?placeid=${encodeURIComponent(googleSettings.placeId.trim())}`,
                          })
                        }
                        className="text-[11px] font-semibold text-indigo-600 dark:text-sky-400 hover:underline cursor-pointer"
                      >
                        Auto-Generate from Place ID
                      </button>
                    )}
                  </div>
                  <input
                    type="text"
                    placeholder="https://search.google.com/local/writereview?placeid=..."
                    value={googleSettings.googleBusinessProfileUrl || ''}
                    onChange={e => updateGoogleSettings({ googleBusinessProfileUrl: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white text-xs font-mono"
                  />
                </div>
              </div>
            </div>

            {/* Section 2: Maps Embed, Places API & Live Sync */}
            <div className="glass-panel p-6 sm:p-8 rounded-3xl border border-slate-200 dark:border-slate-800 space-y-5 bg-white dark:bg-slate-900 shadow-xs">
              <div className="pb-4 border-b border-slate-100 dark:border-slate-800">
                <div className="text-[10px] font-mono font-bold uppercase tracking-wider text-indigo-600 dark:text-sky-400 mb-1">
                  2. Embeds, API &amp; Sync Actions
                </div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  Map Display &amp; Live Reviews Synchronization
                </h3>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Google Maps Embed URL <span className="font-normal text-slate-400">(optional, auto-generated if blank)</span>
                  </label>
                  <input
                    type="text"
                    placeholder="https://www.google.com/maps/embed?pb=..."
                    value={googleSettings.googleMapsEmbedUrl || ''}
                    onChange={e => updateGoogleSettings({ googleMapsEmbedUrl: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white text-xs font-mono"
                  />
                  <label className="mt-2.5 inline-flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(googleSettings.showMapEmbed)}
                      onChange={e => updateGoogleSettings({ showMapEmbed: e.target.checked })}
                      className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                    />
                    <span>Show embedded Google Map on Reviews section</span>
                  </label>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Google Places API Key <span className="font-normal text-slate-400">(optional if GOOGLE_PLACES_API_KEY is set on Vercel)</span>
                  </label>
                  <input
                    type="password"
                    placeholder="AIza..."
                    value={googleSettings.googlePlacesApiKey || ''}
                    onChange={e => updateGoogleSettings({ googlePlacesApiKey: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white text-xs font-mono"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-slate-100 dark:border-slate-800">
                <span className="text-[11px] text-slate-500 dark:text-slate-400">
                  Live score: {googleSettings.overallRating}/5 ({googleSettings.totalReviewsCount} Google reviews)
                </span>
                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={async () => {
                      setIsSyncing(true);
                      const result = await syncGoogleBusinessProfile();
                      setIsSyncing(false);
                      setSyncSuccessMessage(result.message);
                      setTimeout(() => setSyncSuccessMessage(''), 5000);
                    }}
                    disabled={isSyncing}
                    className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-700 font-bold text-xs flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
                    <span>{isSyncing ? 'Syncing...' : 'Sync Live Google Reviews'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      updateGoogleSettings({
                        placeId: googleSettings.placeId,
                        businessName: googleSettings.businessName,
                        googleMapsUrl: googleSettings.googleMapsUrl,
                        googleBusinessProfileUrl: googleSettings.googleBusinessProfileUrl,
                        googleMapsEmbedUrl: googleSettings.googleMapsEmbedUrl,
                        googlePlacesApiKey: googleSettings.googlePlacesApiKey,
                        showMapEmbed: googleSettings.showMapEmbed,
                      });
                      setSyncSuccessMessage('Google Business Profile & Maps mapping saved.');
                      setTimeout(() => setSyncSuccessMessage(''), 3000);
                    }}
                    className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs flex items-center gap-1.5 transition-colors cursor-pointer shadow-xs"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Save Mapping</span>
                  </button>
                </div>
              </div>
              {syncSuccessMessage && (
                <div className="p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 text-xs flex items-center gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                  <span>{syncSuccessMessage}</span>
                </div>
              )}
            </div>

            {/* Section 3: Factory Reset */}
            <div className="glass-panel p-6 sm:p-8 rounded-3xl border border-rose-200/80 dark:border-rose-900/50 bg-rose-50/40 dark:bg-rose-950/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <div className="text-[10px] font-mono font-bold uppercase tracking-wider text-rose-600 dark:text-rose-400 mb-1">
                  3. Danger Zone
                </div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-1">
                  Factory Reset
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Restore all projects, reviews, settings, and campaigns back to original seed data state.
                </p>
              </div>
              <button
                onClick={() => {
                  if (window.confirm('Reset all projects, reviews, and settings to factory default state?')) {
                    resetToDefaults();
                    alert('Data restored to initial factory defaults.');
                  }
                }}
                className="px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold transition-all shadow-xs cursor-pointer shrink-0"
              >
                Reset to Factory Defaults
              </button>
            </div>
          </div>
        )}

        {/* ==========================================
            TAB 6: TEAM & MULTI-ROLES (Super Admin / Admin Only)
            ========================================== */}
        {activeTab === 'team' && isSuperOrAdmin() && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                  Management Team & Multi-Role Permissions
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  All team users and roles are stored in the database (TeamMember) and managed by Super Admin.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowResetAllModal(true)}
                  className="px-3.5 py-2 rounded-xl bg-amber-500/10 hover:bg-amber-500/20 text-amber-800 dark:text-amber-400 border border-amber-300 dark:border-amber-500/30 font-bold text-xs flex items-center gap-1.5 transition-all cursor-pointer shadow-xs"
                  title="Bulk reset passwords for all team members"
                >
                  <KeyRound className="w-3.5 h-3.5" />
                  <span>Reset All Passwords</span>
                </button>
                <button
                  onClick={() => {
                    setUserSubmitError('');
                    setShowAddUserModal(true);
                  }}
                  className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs flex items-center gap-1.5 transition-all shadow-xs cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add Team Member</span>
                </button>
              </div>
            </div>

            {/* Notification Banners */}
            {revokeSuccessNotice && (
              <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-500/30 flex items-start gap-3 text-xs text-emerald-900 dark:text-emerald-200 animate-fadeIn">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <div className="flex-1 font-medium">{revokeSuccessNotice}</div>
                <button
                  onClick={() => setRevokeSuccessNotice('')}
                  className="text-emerald-600 hover:text-emerald-800 dark:hover:text-emerald-100 font-bold"
                >
                  Dismiss
                </button>
              </div>
            )}

            {revokeErrorNotice && (
              <div className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-500/30 flex items-start gap-3 text-xs text-rose-900 dark:text-rose-200 animate-fadeIn">
                <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                <div className="flex-1 font-medium">{revokeErrorNotice}</div>
                <button
                  onClick={() => setRevokeErrorNotice('')}
                  className="text-rose-600 hover:text-rose-800 dark:hover:text-rose-100 font-bold"
                >
                  Dismiss
                </button>
              </div>
            )}

            {resetAllSuccessNotice && (
              <div className="p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-500/30 flex items-start gap-3 text-xs text-amber-900 dark:text-amber-200 animate-fadeIn">
                <CheckCircle2 className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <div className="flex-1 font-medium">{resetAllSuccessNotice}</div>
                <button
                  onClick={() => setResetAllSuccessNotice('')}
                  className="text-amber-600 hover:text-amber-800 dark:hover:text-amber-100 font-bold"
                >
                  Dismiss
                </button>
              </div>
            )}

            {individualResetNotice && (
              <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-500/30 flex items-start gap-3 text-xs text-emerald-900 dark:text-emerald-200 animate-fadeIn">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <div className="flex-1 font-medium">{individualResetNotice}</div>
                <button
                  onClick={() => setIndividualResetNotice('')}
                  className="text-emerald-600 hover:text-emerald-800 dark:hover:text-emerald-100 font-bold"
                >
                  Dismiss
                </button>
              </div>
            )}

            {editUserSuccessNotice && (
              <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-500/30 flex items-start gap-3 text-xs text-emerald-900 dark:text-emerald-200 animate-fadeIn">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <div className="flex-1 font-medium">{editUserSuccessNotice}</div>
                <button
                  onClick={() => setEditUserSuccessNotice('')}
                  className="text-emerald-600 hover:text-emerald-800 dark:hover:text-emerald-100 font-bold"
                >
                  Dismiss
                </button>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {adminUsers.map(user => {
                const userRolesList = user.roles || [];
                const adminCount = adminUsers.filter(u => (u.roles || []).includes('super_admin') || (u.roles || []).includes('admin')).length;
                const isLastAdmin = (userRolesList.includes('super_admin') || userRolesList.includes('admin')) && adminCount <= 1;
                const isCurrentSessionUser = currentUser && (
                  currentUser.id === user.id ||
                  (currentUser.email || '').toLowerCase() === (user.email || '').toLowerCase()
                );
                const userInitials = user.name
                  .split(' ')
                  .map(n => n[0])
                  .filter(Boolean)
                  .join('')
                  .substring(0, 2)
                  .toUpperCase() || 'NX';
                const avatarSrc = user.avatarUrl || user.avatar;

                return (
                  <div
                    key={user.id}
                    className="glass-panel p-5 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-3 bg-white dark:bg-slate-900 shadow-xs"
                  >
                    <div className="flex flex-col xl:flex-row xl:items-start justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0 flex-1">
                        {avatarSrc ? (
                          <img
                            src={avatarSrc}
                            alt={user.name}
                            className="w-10 h-10 rounded-full object-cover border border-slate-200 dark:border-slate-700 shrink-0"
                          />
                        ) : (
                          <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-indigo-600 to-sky-500 text-white font-bold font-mono text-xs flex items-center justify-center shrink-0 shadow-xs border border-indigo-200 dark:border-sky-500/30">
                            {userInitials}
                          </div>
                        )}
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <h4 className="font-bold text-sm text-slate-900 dark:text-white truncate">{user.name}</h4>
                            {isCurrentSessionUser && (
                              <span className="px-1.5 py-0.5 rounded text-[9px] font-mono font-bold bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-sky-400 border border-indigo-200 dark:border-indigo-500/30 whitespace-nowrap shrink-0">
                                You
                              </span>
                            )}
                          </div>
                          <div className="text-xs text-slate-600 dark:text-slate-400 font-medium truncate">{user.title || user.role}</div>
                          <div className="text-[11px] font-mono text-indigo-600 dark:text-sky-400 truncate">{user.email}</div>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0 flex-wrap justify-start xl:justify-end">
                        <button
                          type="button"
                          onClick={() => handleStartEditUser(user)}
                          className="px-2.5 py-1.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-950/50 dark:hover:bg-indigo-900/60 text-indigo-700 dark:text-sky-300 border border-indigo-200 dark:border-indigo-700/60 text-[11px] font-semibold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                          title={`Edit profile for ${user.name}`}
                        >
                          <Edit className="w-3 h-3" />
                          <span>Edit</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            setUserToResetPassword(user);
                            setIndividualNewPass('');
                          }}
                          className="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-indigo-50 dark:bg-slate-800 dark:hover:bg-slate-750 text-slate-700 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-sky-300 border border-slate-200 dark:border-slate-700 text-[11px] font-semibold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                          title={`Reset password for ${user.name}`}
                        >
                          <Key className="w-3 h-3 text-indigo-600 dark:text-sky-400" />
                          <span>Reset Password</span>
                        </button>

                        {isCurrentSessionUser ? (
                          <button
                            type="button"
                            disabled
                            className="px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-400 border border-slate-200 dark:border-slate-700 text-[11px] font-semibold flex items-center gap-1.5 cursor-not-allowed opacity-60 whitespace-nowrap shrink-0"
                            title="Active logged-in account (Cannot revoke self)"
                          >
                            <UserX className="w-3 h-3 text-slate-400" />
                            <span>Active</span>
                          </button>
                        ) : isLastAdmin ? (
                          <button
                            type="button"
                            disabled
                            className="px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-400 border border-slate-200 dark:border-slate-700 text-[11px] font-semibold flex items-center gap-1.5 cursor-not-allowed opacity-60 whitespace-nowrap shrink-0"
                            title="Cannot revoke: Last remaining Administrator"
                          >
                            <UserX className="w-3 h-3 text-slate-400" />
                            <span>Last Admin</span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setUserToRevoke(user)}
                            className="px-2.5 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/40 dark:hover:bg-rose-900/50 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-800/60 text-[11px] font-semibold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                            title={`Revoke access for ${user.name}`}
                          >
                            <UserX className="w-3 h-3 text-rose-500 dark:text-rose-400" />
                            <span>Revoke Access</span>
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="pt-2 border-t border-slate-200 dark:border-slate-800">
                      <span className="text-[10px] font-mono uppercase font-bold text-slate-500 dark:text-slate-400 block mb-1.5">
                        Assigned Roles (Multi-Role Support):
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {(['admin', 'project_manager', 'marketing_manager', 'review_manager'] as UserRole[]).map(role => {
                          const userRoles = user.roles || [];
                          const hasThisRole = userRoles.includes(role);
                          return (
                            <button
                              key={role}
                              type="button"
                              onClick={async () => {
                                if (currentUser?.id === user.id && (role === 'super_admin' || role === 'admin') && hasThisRole) {
                                  alert('You cannot remove your own administrative privileges.');
                                  return;
                                }
                                const updatedRoles = hasThisRole
                                  ? userRoles.filter(r => r !== role)
                                  : [...userRoles, role];
                                try {
                                  await updateAdminUser({ ...user, roles: updatedRoles });
                                } catch (err: any) {
                                  alert(err.message || 'Failed to update roles.');
                                }
                              }}
                              className={`px-2.5 py-1 rounded-md text-[10px] font-mono font-semibold transition-colors cursor-pointer whitespace-nowrap ${hasThisRole
                                ? 'bg-indigo-600 text-white'
                                : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border border-slate-200 dark:border-slate-700'
                                }`}
                            >
                              {role.toUpperCase().replace('_', ' ')}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ==========================================
            TAB 2: CASE STUDIES (Single Source of Truth)
            ========================================== */}
        {activeTab === 'casestudies' && isTabAuthorized('casestudies') && (
          <EnterpriseCmsModule mode="casestudies" />
        )}

        {/* ==========================================
            TAB 7: LOGO MARQUEE & PLAYBACK SETTINGS
            ========================================== */}
        {activeTab === 'logo-marquee' && isTabAuthorized('logo-marquee') && (
          <EnterpriseCmsModule mode="marquee" />
        )}

        {/* ==========================================
            UNAUTHORIZED ROLE RESTRICTION GUARD
            ========================================== */}
        {!isTabAuthorized(activeTab) && (
          <div className="glass-panel p-8 sm:p-12 rounded-3xl border border-rose-500/20 bg-rose-500/5 dark:bg-rose-950/20 text-center space-y-4 max-w-xl mx-auto my-12 shadow-xl">
            <div className="w-14 h-14 rounded-2xl bg-rose-100 dark:bg-rose-900/50 text-rose-600 dark:text-rose-400 flex items-center justify-center mx-auto border border-rose-300 dark:border-rose-700">
              <Lock className="w-7 h-7" />
            </div>
            <div>
              <h3 className="text-xl font-bold text-slate-900 dark:text-white">
                Access Restricted — Insufficient Role Permissions
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-2 leading-relaxed">
                Your current account role(s) <span className="font-mono font-bold text-indigo-600 dark:text-sky-400">[{(currentUser.roles || []).map(r => r.toUpperCase().replace('_', ' ')).join(', ')}]</span> does not have authorization to view or configure the <strong className="text-slate-900 dark:text-white capitalize">{activeTab}</strong> console.
              </p>
            </div>
            <div className="pt-2">
              <button
                type="button"
                onClick={() => setActiveTab(getPrimaryAuthorizedTab(currentUser.roles || []))}
                className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs shadow-md shadow-indigo-600/20 cursor-pointer"
              >
                Go to Authorized Console ({getPrimaryAuthorizedTab(currentUser.roles || []).toUpperCase()})
              </button>
            </div>
          </div>
        )}

      </div>

      {/* ==========================================
          MODAL 1: ADD OR EDIT PROJECT
          ========================================== */}
      {(showAddProjectModal || editingProject) && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 dark:bg-black/80 backdrop-blur-sm">
          <div className="relative w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-3xl border border-slate-200 dark:border-slate-800 p-6 sm:p-8 bg-white dark:bg-slate-900 shadow-2xl">
            <button
              onClick={() => {
                setShowAddProjectModal(false);
                setEditingProject(null);
              }}
              className="absolute top-5 right-5 p-2 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-1">
              {editingProject ? 'Edit Project Deliverable' : 'Add New Portfolio Project'}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-6">
              Configure project details, services, tech stack, and live website media.
            </p>

            <form onSubmit={handleSaveProject} className="space-y-5 text-xs">
              {/* Section 1: Project & Client Details */}
              <div className="p-4 rounded-2xl bg-slate-50/70 dark:bg-slate-800/40 border border-slate-200/80 dark:border-slate-800 space-y-3.5">
                <div className="text-[10px] font-mono font-bold uppercase tracking-wider text-indigo-600 dark:text-sky-400">
                  1. Project &amp; Client Details
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Project Title *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. MedPulse Multi-Hospital Clinical ERP"
                    value={projectForm.titleEn}
                    onChange={e => setProjectForm({ ...projectForm, titleEn: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Client Name</label>
                    <input
                      type="text"
                      placeholder="e.g. GulfLink Logistics"
                      value={projectForm.client}
                      onChange={e => setProjectForm({ ...projectForm, client: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Country / Region</label>
                    <input
                      type="text"
                      placeholder="e.g. Dubai, UAE"
                      value={projectForm.country}
                      onChange={e => setProjectForm({ ...projectForm, country: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
                    />
                  </div>
                </div>
              </div>

              {/* Section 2: Services & Tech Stack */}
              <div className="p-4 rounded-2xl bg-slate-50/70 dark:bg-slate-800/40 border border-slate-200/80 dark:border-slate-800 space-y-3.5">
                <div className="text-[10px] font-mono font-bold uppercase tracking-wider text-indigo-600 dark:text-sky-400">
                  2. Services &amp; Tech Stack
                </div>

                {/* Multi-Select Services Dropdown */}
                <div ref={projectServicesDropdownRef} className="relative">
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Services *
                  </label>
                  <button
                    type="button"
                    onClick={() => setIsProjectServicesOpen(prev => !prev)}
                    className="w-full px-3 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-900 dark:text-white flex items-center justify-between gap-2 cursor-pointer text-left"
                  >
                    <span className="truncate">
                      {projectForm.selectedServices.length === 0
                        ? 'Select one or more services…'
                        : `${projectForm.selectedServices.length} service${projectForm.selectedServices.length === 1 ? '' : 's'} selected`}
                    </span>
                    <ChevronDown className={`w-4 h-4 text-slate-400 shrink-0 transition-transform ${isProjectServicesOpen ? 'rotate-180' : ''}`} />
                  </button>

                  {projectForm.selectedServices.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 mt-2">
                      {projectForm.selectedServices.map(svcId => {
                        const opt = PROJECT_SERVICE_OPTIONS.find(o => o.id === svcId);
                        const chipLabel =
                          svcId === 'others'
                            ? projectForm.customCategory.trim() || 'Others'
                            : opt?.shortLabel || svcId.toUpperCase();
                        return (
                          <span
                            key={svcId}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-500/30 text-[11px] font-semibold text-indigo-700 dark:text-sky-300"
                          >
                            <span>{chipLabel}</span>
                            <button
                              type="button"
                              onClick={() => {
                                setProjectForm(prev => {
                                  const next = prev.selectedServices.filter(id => id !== svcId);
                                  return {
                                    ...prev,
                                    selectedServices: next,
                                    category: (next[0] || 'erp') as ServiceCategory,
                                  };
                                });
                              }}
                              className="hover:text-rose-500 cursor-pointer"
                              title="Remove service"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          </span>
                        );
                      })}
                    </div>
                  )}

                  {isProjectServicesOpen && (
                    <div className="absolute z-30 mt-1.5 w-full max-h-56 overflow-y-auto rounded-xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 shadow-xl p-1.5 space-y-0.5">
                      {PROJECT_SERVICE_OPTIONS.map(option => {
                        const checked = projectForm.selectedServices.includes(option.id);
                        return (
                          <button
                            key={option.id}
                            type="button"
                            onClick={() => {
                              setProjectForm(prev => {
                                const exists = prev.selectedServices.includes(option.id);
                                const next = exists
                                  ? prev.selectedServices.filter(id => id !== option.id)
                                  : [...prev.selectedServices, option.id];
                                return {
                                  ...prev,
                                  selectedServices: next,
                                  category: (next[0] || 'erp') as ServiceCategory,
                                };
                              });
                            }}
                            className={`w-full px-3 py-2 rounded-lg text-xs flex items-center justify-between gap-2 text-left transition-colors cursor-pointer ${
                              checked
                                ? 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-sky-300 font-bold'
                                : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800/80'
                            }`}
                          >
                            <span>{option.label}</span>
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

                  {projectForm.selectedServices.includes('others') && (
                    <div className="mt-2.5 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <input
                        type="text"
                        placeholder="Custom Service Name (e.g. Industrial IoT & SCADA) *"
                        value={projectForm.customCategory}
                        onChange={e => setProjectForm({ ...projectForm, customCategory: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-indigo-200 dark:border-indigo-500/40 text-slate-900 dark:text-white text-xs"
                      />
                      <input
                        type="text"
                        placeholder="Custom Tech Specs (optional, e.g. Rust, Modbus)"
                        value={projectForm.customTechStack}
                        onChange={e => setProjectForm({ ...projectForm, customTechStack: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white text-xs font-mono"
                      />
                    </div>
                  )}
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Tech Stack Tags (Comma separated)
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. .NET Core Web API, Next.js, MSSQL, Redis, REST APIs"
                    value={projectForm.tags}
                    onChange={e => setProjectForm({ ...projectForm, tags: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white font-mono"
                  />
                </div>
              </div>

              {/* Section 3: Media & Live Links */}
              <div className="space-y-3">
                <div className="text-[10px] font-mono font-bold uppercase tracking-wider text-indigo-600 dark:text-sky-400">
                  3. Media &amp; Live Links
                </div>

                {/* Project Website URL (Live Project Link) */}
                <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                    <Globe className="w-3.5 h-3.5 text-indigo-500" />
                    <span>Project Website URL / Live Project Link</span>
                    <span className="text-slate-400 font-normal text-[11px]">— optional</span>
                  </label>
                  {projectForm.websiteUrl && (
                    <a
                      href={normalizeWebsiteUrl(projectForm.websiteUrl)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[11px] text-indigo-600 dark:text-sky-400 hover:underline"
                    >
                      <ExternalLink className="w-3 h-3" />
                      <span>Test link</span>
                    </a>
                  )}
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="e.g. https://portal.client.com or client-domain.com"
                    value={projectForm.websiteUrl}
                    onChange={e => {
                      setCaptureError('');
                      setCaptureSuccess('');
                      setProjectForm({ ...projectForm, websiteUrl: e.target.value });
                    }}
                    onBlur={() => {
                      if (projectForm.websiteUrl) {
                        const normalized = normalizeWebsiteUrl(projectForm.websiteUrl);
                        setProjectForm(prev => ({ ...prev, websiteUrl: normalized }));
                        if (
                          !editingProject &&
                          !coverManuallyEdited &&
                          projectForm.images.length === 0 &&
                          !isCapturingScreenshots &&
                          isValidUrl(normalized)
                        ) {
                          handleCaptureProjectScreenshots(normalized);
                        }
                      }
                    }}
                    className="flex-1 px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white font-mono text-xs"
                  />
                  <button
                    type="button"
                    disabled={isCapturingScreenshots || !projectForm.websiteUrl.trim()}
                    onClick={() => handleCaptureProjectScreenshots()}
                    className="px-3 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed text-white text-xs font-bold transition-colors cursor-pointer flex items-center gap-1.5 shrink-0"
                    title="Auto-capture website screenshot for Cover & Gallery"
                  >
                    {isCapturingScreenshots ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        <span>Capturing...</span>
                      </>
                    ) : (
                      <>
                        <Camera className="w-3.5 h-3.5" />
                        <span>Capture</span>
                      </>
                    )}
                  </button>
                </div>
                {captureError && (
                  <div className="mt-2 p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/60 text-rose-700 dark:text-rose-300 text-[11px] flex items-start gap-2">
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                    <span>{captureError}</span>
                  </div>
                )}
                {captureSuccess && (
                  <div className="mt-2 p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60 text-emerald-700 dark:text-emerald-300 text-[11px] flex items-center gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                    <span>{captureSuccess}</span>
                  </div>
                )}
                <span className="text-[10px] text-slate-500 dark:text-slate-400 block mt-1">
                  Enter a live URL to auto-capture Cover & Gallery screenshots, or click Capture anytime. You can still override images manually below.
                </span>
              </div>

              {/* Primary Image & Multi-Image Architecture Gallery */}
              <div className="space-y-3 p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1">
                    Primary Cover Image URL
                  </label>
                  <input
                    type="text"
                    placeholder="https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&w=1200&q=80"
                    value={projectForm.image}
                    onChange={e => {
                      setCoverManuallyEdited(true);
                      setProjectForm({ ...projectForm, image: e.target.value });
                    }}
                    className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white font-mono text-xs"
                    maxLength={500}
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                      <ImageIcon className="w-3.5 h-3.5 text-indigo-500" />
                      <span>Project Architecture Gallery ({projectForm.images.length} added)</span>
                    </label>
                    <label className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-sky-300 text-[11px] font-bold cursor-pointer hover:bg-indigo-100 transition-colors">
                      <Upload className="w-3 h-3" />
                      <span>Upload File</span>
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp,image/svg+xml"
                        className="hidden"
                        onChange={e => {
                          const file = e.target.files?.[0];
                          if (!file) return;
                          if (file.size > 2 * 1024 * 1024) {
                            alert('File exceeds 2MB limit.');
                            return;
                          }
                          const reader = new FileReader();
                          reader.onload = (event) => {
                            const result = event.target?.result as string;
                            if (result && !projectForm.images.includes(result)) {
                              setProjectForm(prev => ({ ...prev, images: [...prev.images, result] }));
                            }
                          };
                          reader.readAsDataURL(file);
                        }}
                      />
                    </label>
                  </div>

                  <div className="flex gap-2 mb-2">
                    <input
                      type="text"
                      placeholder="Or paste screenshot / architecture diagram URL..."
                      value={projectForm.newImageUrl}
                      onChange={e => setProjectForm({ ...projectForm, newImageUrl: e.target.value })}
                      className="flex-1 px-3 py-1.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white font-mono text-xs"
                      maxLength={500}
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const url = projectForm.newImageUrl.trim();
                        if (url && isValidUrl(url) && !projectForm.images.includes(url)) {
                          setProjectForm(prev => ({
                            ...prev,
                            images: [...prev.images, url],
                            newImageUrl: ''
                          }));
                        }
                      }}
                      className="px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold transition-colors cursor-pointer flex items-center gap-1"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add</span>
                    </button>
                  </div>

                  {projectForm.images.length > 0 && (
                    <div className="flex flex-wrap gap-2 pt-1">
                      {projectForm.images.map((imgUrl, idx) => (
                        <div key={imgUrl} className="relative group w-24 h-16 rounded-lg overflow-hidden border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-900">
                          <img
                            src={imgUrl}
                            alt={`Preview ${idx + 1}`}
                            className="w-full h-full object-cover"
                            onLoad={(e) => {
                              e.currentTarget.style.display = '';
                            }}
                            onError={(e) => {
                              e.currentTarget.style.display = 'none';
                            }}
                          />
                          <div className="absolute top-1 right-1 flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
                            <button
                              type="button"
                              onClick={() => {
                                setCoverManuallyEdited(true);
                                setProjectForm(prev => ({ ...prev, image: imgUrl }));
                              }}
                              className="p-0.5 rounded bg-indigo-600/90 hover:bg-indigo-600 text-white cursor-pointer shadow-xs"
                              title="Set as Primary Cover"
                            >
                              <Star className="w-2.5 h-2.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setProjectForm(prev => ({
                                  ...prev,
                                  images: prev.images.filter((_, i) => i !== idx)
                                }));
                              }}
                              className="p-0.5 rounded bg-red-600/90 hover:bg-red-600 text-white cursor-pointer shadow-xs"
                              title="Remove image"
                            >
                              <X className="w-2.5 h-2.5" />
                            </button>
                          </div>
                          <div className="absolute bottom-1 left-1 right-1 flex items-center justify-between">
                            <span className="px-1 py-0.2 rounded bg-slate-950/75 text-[9px] font-mono text-white">
                              #{idx + 1}
                            </span>
                            <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
                              {idx > 0 && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setProjectForm(prev => {
                                      const next = [...prev.images];
                                      [next[idx - 1], next[idx]] = [next[idx], next[idx - 1]];
                                      return { ...prev, images: next };
                                    });
                                  }}
                                  className="p-0.5 rounded bg-slate-950/80 hover:bg-slate-900 text-white cursor-pointer"
                                  title="Move left"
                                >
                                  <ChevronLeft className="w-2.5 h-2.5" />
                                </button>
                              )}
                              {idx < projectForm.images.length - 1 && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setProjectForm(prev => {
                                      const next = [...prev.images];
                                      [next[idx], next[idx + 1]] = [next[idx + 1], next[idx]];
                                      return { ...prev, images: next };
                                    });
                                  }}
                                  className="p-0.5 rounded bg-slate-950/80 hover:bg-slate-900 text-white cursor-pointer"
                                  title="Move right"
                                >
                                  <ChevronRight className="w-2.5 h-2.5" />
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
                </div>
              </div>

              {/* Proprietary Suite & Live Demo Booking Metadata */}
              {(projectForm.selectedServices.includes('proprietary') || projectForm.isProprietary) && (
                <div className="p-4 rounded-2xl bg-indigo-50/70 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-500/30 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-mono font-bold uppercase text-indigo-700 dark:text-sky-300 flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5" />
                      Proprietary Suite Demo Booking Settings
                    </span>
                    <label className="inline-flex items-center gap-1.5 cursor-pointer text-[11px] font-semibold text-indigo-600 dark:text-sky-400">
                      <input
                        type="checkbox"
                        checked={projectForm.isProprietary}
                        onChange={e => setProjectForm({ ...projectForm, isProprietary: e.target.checked })}
                        className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                      />
                      <span>Mark as Proprietary IP</span>
                    </label>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        Demo Product Name (Prefills Modal)
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. CodesNStack Flow™ Enterprise Suite"
                        value={projectForm.demoProductName}
                        onChange={e => setProjectForm({ ...projectForm, demoProductName: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        Live Demo Badge Label
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. Instant Staging Access"
                        value={projectForm.demoBadgeText}
                        onChange={e => setProjectForm({ ...projectForm, demoBadgeText: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white text-xs"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* Section 4: Summary */}
              <div className="p-4 rounded-2xl bg-slate-50/70 dark:bg-slate-800/40 border border-slate-200/80 dark:border-slate-800 space-y-2">
                <div className="text-[10px] font-mono font-bold uppercase tracking-wider text-indigo-600 dark:text-sky-400">
                  4. Summary
                </div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Short Description <span className="text-xs font-normal text-slate-500">(Shown on Portfolio Card &amp; Quick Summary)</span>
                </label>
                <textarea
                  rows={2}
                  placeholder="Brief 1-2 sentence executive summary..."
                  value={projectForm.shortDescEn}
                  onChange={e => setProjectForm({ ...projectForm, shortDescEn: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
                />
              </div>

              {projectSubmitError && (
                <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-600 dark:text-rose-400 text-xs">
                  {projectSubmitError}
                </div>
              )}

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => {
                    setShowAddProjectModal(false);
                    setEditingProject(null);
                  }}
                  className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSavingProject}
                  className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-bold cursor-pointer"
                >
                  {isSavingProject ? 'Saving to Database...' : editingProject ? 'Save Project Changes' : 'Create Project'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ==========================================
          MODAL 2: ADD AD CAMPAIGN
          ========================================== */}
      {showAddCampaignModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 dark:bg-black/80 backdrop-blur-sm">
          <div className="relative w-full max-w-md rounded-3xl border border-slate-200 dark:border-slate-800 p-6 sm:p-8 bg-white dark:bg-slate-900 shadow-2xl">
            <button
              onClick={() => setShowAddCampaignModal(false)}
              className="absolute top-5 right-5 p-2 rounded-full text-slate-400 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-1">
              Launch New Ad Campaign
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-6">
              Create a paid marketing campaign across search or social channels.
            </p>

            <form onSubmit={handleCreateCampaign} className="space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Campaign Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Google Ads: Custom Web ERP"
                  value={campaignForm.name}
                  onChange={e => setCampaignForm({ ...campaignForm, name: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Ad Platform</label>
                <select
                  value={campaignForm.platform}
                  onChange={e => setCampaignForm({ ...campaignForm, platform: e.target.value as any })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
                >
                  <option value="Google Ads">Google Ads</option>
                  <option value="LinkedIn B2B">LinkedIn B2B Ads</option>
                  <option value="Meta / Facebook">Meta / Facebook</option>
                  <option value="X / Twitter">X / Twitter</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Daily Budget ($)</label>
                  <input
                    type="number"
                    min="10"
                    value={campaignForm.dailyBudget}
                    onChange={e => setCampaignForm({ ...campaignForm, dailyBudget: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Target Region</label>
                  <input
                    type="text"
                    value={campaignForm.targetRegion}
                    onChange={e => setCampaignForm({ ...campaignForm, targetRegion: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-4">
                <button
                  type="button"
                  onClick={() => setShowAddCampaignModal(false)}
                  className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold cursor-pointer"
                >
                  Launch Campaign
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ==========================================
          MODAL 3: ADD / EDIT REVIEW — Professional Form
          ========================================== */}
      {showAddReviewModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 dark:bg-black/80 backdrop-blur-sm">
          <div className="relative w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-3xl border border-slate-200 dark:border-slate-800 p-6 sm:p-8 bg-white dark:bg-slate-900 shadow-2xl">
            <button
              onClick={() => { setEditingReview(null); setShowAddReviewModal(false); }}
              className="absolute top-5 right-5 p-2 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3 mb-1">
              <div className="w-10 h-10 rounded-xl bg-indigo-50 dark:bg-slate-800 border border-indigo-200 dark:border-indigo-500/30 flex items-center justify-center text-indigo-600 dark:text-sky-400">
                <MessageSquarePlus className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                  {editingReview ? 'Edit Client Review' : 'Add Verified Client Review'}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {editingReview
                    ? 'Update client feedback, toggle featured spotlight, or adjust category.'
                    : 'All reviews are saved to the database and shown on the public website.'}
                </p>
              </div>
            </div>

            <form onSubmit={handleCreateReview} className="space-y-5 text-xs mt-6">
              {/* Section 1: Client Information */}
              <div className="space-y-3">
                <h4 className="text-[11px] font-mono font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 flex items-center gap-2">
                  <Users className="w-3.5 h-3.5" />
                  <span>Client Information</span>
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Full Name *</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Sultan Al-Rashid"
                      value={reviewForm.authorName}
                      onChange={e => setReviewForm({ ...reviewForm, authorName: e.target.value })}
                      className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:border-indigo-500 focus:outline-none transition-colors"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Job Title / Role</label>
                    <input
                      type="text"
                      placeholder="e.g. Chief Information Officer"
                      value={reviewForm.authorRole}
                      onChange={e => setReviewForm({ ...reviewForm, authorRole: e.target.value })}
                      className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:border-indigo-500 focus:outline-none transition-colors"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Company</label>
                    <input
                      type="text"
                      placeholder="e.g. Gulf Horizon Logistics"
                      value={reviewForm.company}
                      onChange={e => setReviewForm({ ...reviewForm, company: e.target.value })}
                      className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:border-indigo-500 focus:outline-none transition-colors"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Location</label>
                    <input
                      type="text"
                      placeholder="Dubai, UAE"
                      value={reviewForm.location}
                      onChange={e => setReviewForm({ ...reviewForm, location: e.target.value })}
                      className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:border-indigo-500 focus:outline-none transition-colors"
                    />
                  </div>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    Client Photo / Avatar
                  </label>
                  <div
                    onDragOver={(e) => {
                      e.preventDefault();
                      setIsDraggingReviewAvatar(true);
                    }}
                    onDragLeave={() => setIsDraggingReviewAvatar(false)}
                    onDrop={(e) => {
                      e.preventDefault();
                      setIsDraggingReviewAvatar(false);
                      const file = e.dataTransfer.files?.[0];
                      handleReviewAvatarFile(file);
                    }}
                    className={`flex flex-col sm:flex-row items-center gap-4 p-3.5 rounded-xl border-2 border-dashed transition-colors ${
                      isDraggingReviewAvatar
                        ? 'border-indigo-500 bg-indigo-50/70 dark:bg-indigo-950/40'
                        : 'border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/60'
                    }`}
                  >
                    <div className="relative shrink-0">
                      <img
                        src={reviewForm.avatar || DEFAULT_REVIEW_AVATAR}
                        alt="Client avatar preview"
                        className="w-14 h-14 rounded-full object-cover border-2 border-white dark:border-slate-700 shadow-sm"
                        onError={(e) => {
                          e.currentTarget.src = DEFAULT_REVIEW_AVATAR;
                        }}
                      />
                      {isUploadingReviewAvatar && (
                        <div className="absolute inset-0 rounded-full bg-slate-900/60 flex items-center justify-center">
                          <Loader2 className="w-5 h-5 text-white animate-spin" />
                        </div>
                      )}
                    </div>

                    <div className="flex-1 text-center sm:text-left space-y-1.5">
                      <p className="text-[11px] font-medium text-slate-600 dark:text-slate-300">
                        {reviewForm.avatar
                          ? 'Custom client photo selected'
                          : 'Drag & drop a photo here, or browse (.jpg, .jpeg, .png, .webp • Max 2MB)'}
                      </p>
                      <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                        <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-[11px] font-semibold cursor-pointer transition-colors">
                          <Upload className="w-3.5 h-3.5" />
                          <span>{reviewForm.avatar ? 'Change Photo' : 'Upload Photo'}</span>
                          <input
                            ref={reviewAvatarInputRef}
                            type="file"
                            accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                            onChange={(e) => handleReviewAvatarFile(e.target.files?.[0])}
                            className="hidden"
                          />
                        </label>
                        {reviewForm.avatar && (
                          <button
                            type="button"
                            onClick={() => {
                              setReviewForm(prev => ({ ...prev, avatar: '' }));
                              setReviewAvatarError('');
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-500/30 hover:bg-rose-100 dark:hover:bg-rose-900/60 text-[11px] font-semibold cursor-pointer transition-colors"
                          >
                            <X className="w-3 h-3" />
                            <span>Remove Photo</span>
                          </button>
                        )}
                      </div>
                      {reviewAvatarError && (
                        <p className="text-[11px] text-rose-500 font-medium">{reviewAvatarError}</p>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Section 2: Rating & Classification */}
              <div className="space-y-3 pt-4 border-t border-slate-100 dark:border-slate-800">
                <h4 className="text-[11px] font-mono font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 flex items-center gap-2">
                  <Star className="w-3.5 h-3.5" />
                  <span>Rating & Classification</span>
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Star Rating</label>
                    <div className="flex items-center gap-1.5 p-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                      {[1, 2, 3, 4, 5].map(star => (
                        <button
                          key={star}
                          type="button"
                          onClick={() => setReviewForm({ ...reviewForm, rating: star })}
                          className="p-1 cursor-pointer transition-transform hover:scale-110"
                        >
                          <Star className={`w-6 h-6 ${star <= reviewForm.rating ? 'fill-amber-500 text-amber-500' : 'text-slate-300 dark:text-slate-600'} transition-colors`} />
                        </button>
                      ))}
                      <span className="ml-2 text-xs font-bold text-slate-900 dark:text-white">{reviewForm.rating}.0</span>
                    </div>
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Tech Category</label>
                    <select
                      value={reviewForm.techCategory}
                      onChange={e => setReviewForm({ ...reviewForm, techCategory: e.target.value as any })}
                      className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white font-semibold focus:border-indigo-500 focus:outline-none transition-colors"
                    >
                      <option value="dotnet">.NET Enterprise Architecture</option>
                      <option value="odoo">Odoo Enterprise & Python</option>
                      <option value="general">General Enterprise & Cloud</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Section 3: Review Content & Auto-Translation */}
              <div className="space-y-4 pt-4 border-t border-slate-100 dark:border-slate-800">
                <div className="flex items-center justify-between">
                  <h4 className="text-[11px] font-mono font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 flex items-center gap-2">
                    <MessageSquarePlus className="w-3.5 h-3.5" />
                    <span>Review Content & Neural Translation</span>
                  </h4>
                  {reviewTranslationNotice && (
                    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium transition-all ${
                      isTranslatingReview
                        ? 'bg-sky-50 dark:bg-sky-950/60 text-sky-600 dark:text-sky-400 animate-pulse border border-sky-200 dark:border-sky-800'
                        : 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800'
                    }`}>
                      {isTranslatingReview ? (
                        <RefreshCw className="w-3 h-3 animate-spin text-sky-500" />
                      ) : (
                        <CheckCircle2 className="w-3 h-3 text-emerald-500" />
                      )}
                      <span>{reviewTranslationNotice}</span>
                    </span>
                  )}
                </div>

                {/* English Review Field */}
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="block font-semibold text-slate-700 dark:text-slate-300 text-xs">
                      Review Text (English) *
                    </label>
                    <button
                      type="button"
                      onClick={() => handleManualTranslate('ar')}
                      disabled={isTranslatingReview || !reviewForm.contentEn.trim()}
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-indigo-600 dark:text-indigo-400 hover:text-indigo-500 dark:hover:text-indigo-300 disabled:opacity-40 transition-colors cursor-pointer"
                      title="Translate English to Arabic"
                    >
                      <Languages className="w-3 h-3" />
                      <span>Translate to Arabic →</span>
                    </button>
                  </div>
                  <textarea
                    rows={3}
                    required
                    placeholder="Enter the client's review in English... (typing automatically translates to Arabic)"
                    value={reviewForm.contentEn}
                    onChange={e => handleReviewContentEnChange(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:border-indigo-500 focus:outline-none transition-colors leading-relaxed"
                  />
                </div>

                {/* Arabic Review Field */}
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="block font-semibold text-slate-700 dark:text-slate-300 text-xs">
                      Review Text (Arabic) <span className="text-slate-400 font-normal">— auto-populated or manual</span>
                    </label>
                    <button
                      type="button"
                      onClick={() => handleManualTranslate('en')}
                      disabled={isTranslatingReview || !reviewForm.contentAr.trim()}
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-indigo-600 dark:text-indigo-400 hover:text-indigo-500 dark:hover:text-indigo-300 disabled:opacity-40 transition-colors cursor-pointer"
                      title="Translate Arabic to English"
                    >
                      <Languages className="w-3 h-3" />
                      <span>← Translate to English</span>
                    </button>
                  </div>
                  <textarea
                    rows={3}
                    dir="rtl"
                    placeholder="أدخل نص التقييم بالعربية... (الكتابة هنا تترجم تلقائياً إلى الإنجليزية)"
                    value={reviewForm.contentAr}
                    onChange={e => handleReviewContentArChange(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white font-arabic text-right focus:border-indigo-500 focus:outline-none transition-colors leading-relaxed"
                  />
                </div>
              </div>

              {/* Section 4: Display Options */}
              <div className="space-y-3 pt-4 border-t border-slate-100 dark:border-slate-800">
                <h4 className="text-[11px] font-mono font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 flex items-center gap-2">
                  <Sliders className="w-3.5 h-3.5" />
                  <span>Display & Visibility Options</span>
                </h4>

                {/* Display / Hide Toggle (Visible on Public Website vs Hidden) */}
                <div className={`p-3.5 rounded-xl border transition-colors ${
                  reviewForm.isVisible !== false
                    ? 'bg-emerald-500/10 border-emerald-500/30 hover:border-emerald-500/50'
                    : 'bg-amber-500/10 border-amber-500/30 hover:border-amber-500/50'
                }`}>
                  <label className="flex items-center gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={reviewForm.isVisible !== false}
                      onChange={e => setReviewForm({ ...reviewForm, isVisible: e.target.checked })}
                      className="rounded text-emerald-600 focus:ring-emerald-500 w-4 h-4 cursor-pointer"
                    />
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        {reviewForm.isVisible !== false ? (
                          <>
                            <Eye className="w-4 h-4 text-emerald-500" />
                            <span className="font-bold text-slate-900 dark:text-white block text-xs">
                              Display on Public Website
                            </span>
                          </>
                        ) : (
                          <>
                            <EyeOff className="w-4 h-4 text-amber-500" />
                            <span className="font-bold text-slate-900 dark:text-white block text-xs">
                              Hidden from Public Website
                            </span>
                          </>
                        )}
                      </div>
                      <span className="text-[10px] text-slate-500 dark:text-slate-400 block mt-0.5">
                        {reviewForm.isVisible !== false
                          ? 'This review is published and rendered on the public Client Reviews section.'
                          : 'This review is hidden from the public website, but remains permanently visible in Command Center for team and management review.'}
                      </span>
                    </div>
                  </label>
                </div>

                {/* Featured Spotlight Toggle */}
                <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 hover:border-amber-500/50 transition-colors">
                  <label className="flex items-center gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={reviewForm.featured}
                      onChange={e => setReviewForm({ ...reviewForm, featured: e.target.checked })}
                      className="rounded text-amber-500 focus:ring-amber-400 w-4 h-4"
                    />
                    <div>
                      <span className="font-bold text-slate-900 dark:text-white block text-xs">
                        ⭐ Featured Spotlight
                      </span>
                      <span className="text-[10px] text-slate-500 dark:text-slate-400">
                        Pin this review to the prominent left spotlight on the public homepage.
                      </span>
                    </div>
                  </label>
                </div>

                {/* Video Testimonial Toggle */}
                <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 hover:border-indigo-300 dark:hover:border-sky-500/30 transition-colors">
                  <label className="flex items-center gap-3 cursor-pointer mb-2">
                    <input
                      type="checkbox"
                      checked={reviewForm.hasVideo}
                      onChange={e => setReviewForm({ ...reviewForm, hasVideo: e.target.checked })}
                      className="rounded text-indigo-600 focus:ring-indigo-500 w-4 h-4"
                    />
                    <div>
                      <span className="font-bold text-slate-800 dark:text-slate-200 block text-xs">
                        🎥 Video Testimonial
                      </span>
                      <span className="text-[10px] text-slate-500 dark:text-slate-400">
                        Attach a client video testimonial (MP4 URL).
                      </span>
                    </div>
                  </label>
                  {reviewForm.hasVideo && (
                    <input
                      type="url"
                      placeholder="https://cdn.example.com/testimonial.mp4"
                      value={reviewForm.videoUrl}
                      onChange={e => setReviewForm({ ...reviewForm, videoUrl: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white text-xs font-mono mt-1 focus:border-indigo-500 focus:outline-none transition-colors"
                    />
                  )}
                </div>
              </div>

              {reviewSubmitError && (
                <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-600 dark:text-rose-400 text-xs">
                  {reviewSubmitError}
                </div>
              )}

              {/* Form Actions */}
              <div className="flex items-center justify-end gap-3 pt-5 border-t border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => { setEditingReview(null); setShowAddReviewModal(false); }}
                  className="px-5 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-semibold cursor-pointer hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSavingReview}
                  className="px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-bold cursor-pointer shadow-md shadow-indigo-600/20 transition-all"
                >
                  {isSavingReview ? 'Saving to Database…' : editingReview ? 'Update Review' : 'Save Review to Database'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ==========================================
          MODAL 4: ADD TEAM MEMBER
          ========================================== */}
      {showAddUserModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 dark:bg-black/80 backdrop-blur-sm">
          <div className="relative w-full max-w-md rounded-3xl border border-slate-200 dark:border-slate-800 p-6 sm:p-8 bg-white dark:bg-slate-900 shadow-2xl">
            <button
              onClick={() => setShowAddUserModal(false)}
              className="absolute top-5 right-5 p-2 rounded-full text-slate-400 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-1">
              Add Management Team Member
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
              Create an account with role-based access for your team.
            </p>

            <form onSubmit={handleCreateUser} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Sarah Jenkins"
                  value={userForm.name}
                  onChange={e => setUserForm({ ...userForm, name: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Work Email</label>
                <input
                  type="email"
                  required
                  placeholder="e.g. s.jenkins@codesnstack.com"
                  value={userForm.email}
                  onChange={e => setUserForm({ ...userForm, email: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Job Title</label>
                <input
                  type="text"
                  placeholder="e.g. Senior Systems Architect"
                  value={userForm.title}
                  onChange={e => setUserForm({ ...userForm, title: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Password</label>
                <input
                  type="password"
                  required
                  value={userForm.password}
                  onChange={e => setUserForm({ ...userForm, password: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Initial Role</label>
                <select
                  value={userForm.roles[0]}
                  onChange={e => setUserForm({ ...userForm, roles: [e.target.value as UserRole] })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
                >
                  <option value="project_manager">Project Manager</option>
                  <option value="marketing_manager">Marketing Manager</option>
                  <option value="review_manager">Review Manager</option>
                  <option value="admin">Administrator (All Access)</option>
                </select>
              </div>

              {/* Profile Image (Optional) */}
              <div className="space-y-2 pt-1 border-t border-slate-200 dark:border-slate-800">
                <div className="flex items-center justify-between">
                  <label className="block font-semibold text-slate-700 dark:text-slate-300">
                    Profile Image <span className="text-[10px] text-slate-400 font-normal">(Optional)</span>
                  </label>
                  {userForm.avatar && (
                    <button
                      type="button"
                      onClick={() => setUserForm(prev => ({ ...prev, avatar: '' }))}
                      className="text-[11px] text-rose-500 hover:underline cursor-pointer"
                    >
                      Remove
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-3">
                  {userForm.avatar ? (
                    <img
                      src={userForm.avatar}
                      alt="Preview"
                      className="w-11 h-11 rounded-full object-cover border-2 border-indigo-500 shrink-0 shadow-xs"
                    />
                  ) : (
                    <div className="w-11 h-11 rounded-full bg-slate-100 dark:bg-slate-800 border border-dashed border-slate-300 dark:border-slate-700 flex items-center justify-center shrink-0 text-slate-400">
                      <ImageIcon className="w-4 h-4" />
                    </div>
                  )}

                  <div className="flex-1 space-y-1.5">
                    <label className="flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-750 text-slate-700 dark:text-slate-300 text-[11px] font-semibold border border-slate-200 dark:border-slate-700 transition-colors cursor-pointer">
                      <Upload className="w-3.5 h-3.5 text-indigo-500" />
                      <span>Upload Image (Max 2MB)</span>
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp,image/gif"
                        onChange={handleAvatarFileChange}
                        className="hidden"
                      />
                    </label>
                  </div>
                </div>

                {avatarUploadError && (
                  <div className="text-[11px] text-rose-500 font-medium">{avatarUploadError}</div>
                )}

                <input
                  type="url"
                  placeholder="Or paste image URL (https://...)"
                  value={userForm.avatar.startsWith('data:') ? '' : userForm.avatar}
                  onChange={e => setUserForm({ ...userForm, avatar: e.target.value })}
                  className="w-full px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white font-mono text-[11px]"
                />
              </div>

              {userSubmitError && (
                <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-600 dark:text-rose-400 text-xs">
                  {userSubmitError}
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => {
                    setShowAddUserModal(false);
                    setAvatarUploadError('');
                  }}
                  className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSavingUser}
                  className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-bold cursor-pointer shadow-md shadow-indigo-600/20"
                >
                  {isSavingUser ? 'Creating…' : 'Add Team Member'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ==========================================
          MODAL 4B: EDIT TEAM MEMBER PROFILE
          ========================================== */}
      {editingUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 dark:bg-black/80 backdrop-blur-sm">
          <div className="relative w-full max-w-md max-h-[90vh] overflow-y-auto rounded-3xl border border-slate-200 dark:border-slate-800 p-6 sm:p-8 bg-white dark:bg-slate-900 shadow-2xl">
            <button
              onClick={() => {
                setEditingUser(null);
                setEditUserError('');
                setEditAvatarUploadError('');
              }}
              className="absolute top-5 right-5 p-2 rounded-full text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-1">
              Edit Team Member Profile
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
              Update profile details, designation, and avatar in Neon PostgreSQL.
            </p>

            <form onSubmit={handleUpdateUser} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Sarah Jenkins"
                  value={editUserForm.name}
                  onChange={e => setEditUserForm({ ...editUserForm, name: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Work Email</label>
                <input
                  type="email"
                  required
                  placeholder="e.g. s.jenkins@codesnstack.com"
                  value={editUserForm.email}
                  onChange={e => setEditUserForm({ ...editUserForm, email: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Designation / Title</label>
                <input
                  type="text"
                  placeholder="e.g. Chief Technology Officer"
                  value={editUserForm.title}
                  onChange={e => setEditUserForm({ ...editUserForm, title: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
                />
              </div>

              {/* Profile Image */}
              <div className="space-y-2 pt-1 border-t border-slate-200 dark:border-slate-800">
                <div className="flex items-center justify-between">
                  <label className="block font-semibold text-slate-700 dark:text-slate-300">
                    Profile Picture
                  </label>
                  {editUserForm.avatar && (
                    <button
                      type="button"
                      onClick={() => setEditUserForm(prev => ({ ...prev, avatar: '' }))}
                      className="text-[11px] text-rose-500 hover:underline cursor-pointer"
                    >
                      Remove
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-3">
                  {editUserForm.avatar ? (
                    <img
                      src={editUserForm.avatar}
                      alt="Profile Preview"
                      className="w-11 h-11 rounded-full object-cover border-2 border-indigo-500 shrink-0 shadow-xs"
                    />
                  ) : (
                    <div className="w-11 h-11 rounded-full bg-slate-100 dark:bg-slate-800 border border-dashed border-slate-300 dark:border-slate-700 flex items-center justify-center shrink-0 text-slate-400">
                      <ImageIcon className="w-4 h-4" />
                    </div>
                  )}

                  <div className="flex-1 space-y-1.5">
                    <label className="flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-750 text-slate-700 dark:text-slate-300 text-[11px] font-semibold border border-slate-200 dark:border-slate-700 transition-colors cursor-pointer">
                      <Upload className="w-3.5 h-3.5 text-indigo-500" />
                      <span>Upload Image (Max 2MB)</span>
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp,image/gif"
                        onChange={handleEditAvatarFileChange}
                        className="hidden"
                      />
                    </label>
                  </div>
                </div>

                {editAvatarUploadError && (
                  <div className="text-[11px] text-rose-500 font-medium">{editAvatarUploadError}</div>
                )}

                <input
                  type="url"
                  placeholder="Or paste image URL (https://...)"
                  value={editUserForm.avatar.startsWith('data:') ? '' : editUserForm.avatar}
                  onChange={e => setEditUserForm({ ...editUserForm, avatar: e.target.value })}
                  className="w-full px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white font-mono text-[11px]"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  LinkedIn URL <span className="text-[10px] text-slate-400 font-normal">(Optional)</span>
                </label>
                <input
                  type="url"
                  placeholder="https://www.linkedin.com/in/..."
                  value={editUserForm.linkedinUrl}
                  onChange={e => setEditUserForm({ ...editUserForm, linkedinUrl: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white font-mono text-[11px]"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Bio / Summary <span className="text-[10px] text-slate-400 font-normal">(Optional)</span>
                </label>
                <textarea
                  rows={2}
                  placeholder="Brief engineering or leadership bio..."
                  value={editUserForm.bio}
                  onChange={e => setEditUserForm({ ...editUserForm, bio: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white resize-none"
                />
              </div>

              {editUserError && (
                <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-600 dark:text-rose-400 text-xs">
                  {editUserError}
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-3">
                <button
                  type="button"
                  disabled={isUpdatingUser}
                  onClick={() => {
                    setEditingUser(null);
                    setEditUserError('');
                    setEditAvatarUploadError('');
                  }}
                  className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-semibold cursor-pointer disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isUpdatingUser}
                  className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-bold cursor-pointer shadow-md shadow-indigo-600/20 flex items-center gap-1.5"
                >
                  {isUpdatingUser && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>{isUpdatingUser ? 'Saving to Neon…' : 'Save Profile'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ==========================================
          MODAL: CONFIRM REVOKE / REMOVE USER ACCESS
          ========================================== */}
      {userToRevoke && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 dark:bg-black/80 backdrop-blur-sm animate-fadeIn">
          <div className="relative w-full max-w-md rounded-3xl border border-rose-300 dark:border-rose-500/40 p-6 sm:p-8 bg-white dark:bg-slate-900 shadow-2xl">
            <button
              onClick={() => setUserToRevoke(null)}
              className="absolute top-5 right-5 p-2 rounded-full text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="w-12 h-12 rounded-2xl bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 flex items-center justify-center mb-4 border border-rose-200 dark:border-rose-500/30">
              <UserX className="w-6 h-6" />
            </div>

            <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-1">
              Revoke Access & Remove Member?
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-4 leading-relaxed">
              Are you sure you want to revoke all access permissions for this team member? This action will immediately terminate active sessions and remove them from the management team.
            </p>

            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 space-y-2 mb-5 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-slate-500 dark:text-slate-400">Team Member:</span>
                <span className="font-bold text-slate-900 dark:text-white">{userToRevoke.name}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500 dark:text-slate-400">Email:</span>
                <span className="font-mono text-indigo-600 dark:text-sky-400">{userToRevoke.email}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500 dark:text-slate-400">Title:</span>
                <span className="text-slate-700 dark:text-slate-300">{userToRevoke.title}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500 dark:text-slate-400">Roles to be Cleared:</span>
                <span className="font-mono font-bold text-rose-600 dark:text-rose-400">
                  {(userToRevoke.roles || []).map(r => r.toUpperCase().replace('_', ' ')).join(', ')}
                </span>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setUserToRevoke(null)}
                className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 font-semibold text-xs cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmRevokeUser}
                className="px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs flex items-center gap-1.5 shadow-md shadow-rose-600/20 cursor-pointer"
              >
                <UserX className="w-3.5 h-3.5" />
                <span>Confirm & Revoke Access</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ==========================================
          MODAL 5: RESET ALL TEAM PASSWORDS
          ========================================== */}
      {showResetAllModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 dark:bg-black/80 backdrop-blur-sm">
          <div className="relative w-full max-w-md rounded-3xl border border-amber-300 dark:border-amber-500/40 p-6 sm:p-8 bg-white dark:bg-slate-900 shadow-2xl">
            <button
              onClick={() => setShowResetAllModal(false)}
              className="absolute top-5 right-5 p-2 rounded-full text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="w-12 h-12 rounded-2xl bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 flex items-center justify-center mb-4 border border-amber-200 dark:border-amber-500/30">
              <ShieldAlert className="w-6 h-6" />
            </div>

            <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-1">
              Reset Passwords for All Team Members
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-4 leading-relaxed">
              This will update security credentials for all <strong>{adminUsers.length}</strong> team members simultaneously. Existing sessions and passwords will be superseded immediately.
            </p>

            <form onSubmit={handleConfirmResetAll} className="space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Standardized Temporary Password (Optional)
                </label>
                <input
                  type="text"
                  placeholder="Leave empty to auto-generate default secure password"
                  value={resetAllCustomPass}
                  onChange={e => setResetAllCustomPass(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white font-mono text-xs focus:ring-2 focus:ring-amber-500"
                />
                <span className="text-[10px] text-slate-400 mt-1 block">
                  Default: <code className="text-amber-600 dark:text-amber-400 font-mono">CodesNStack#{new Date().getFullYear()}!</code>
                </span>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowResetAllModal(false)}
                  className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-white font-bold cursor-pointer flex items-center gap-1.5 shadow-md shadow-amber-600/20"
                >
                  <KeyRound className="w-3.5 h-3.5" />
                  <span>Confirm Bulk Reset</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ==========================================
          MODAL 6: RESET INDIVIDUAL USER PASSWORD
          ========================================== */}
      {userToResetPassword && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 dark:bg-black/80 backdrop-blur-sm">
          <div className="relative w-full max-w-md rounded-3xl border border-slate-200 dark:border-slate-800 p-6 sm:p-8 bg-white dark:bg-slate-900 shadow-2xl">
            <button
              onClick={() => setUserToResetPassword(null)}
              className="absolute top-5 right-5 p-2 rounded-full text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="w-12 h-12 rounded-2xl bg-indigo-50 dark:bg-slate-800 text-indigo-600 dark:text-sky-400 flex items-center justify-center mb-4 border border-indigo-200 dark:border-indigo-500/30">
              <Key className="w-6 h-6" />
            </div>

            <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-1">
              Reset Password for {userToResetPassword.name}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-4 font-mono">
              {userToResetPassword.email} • {userToResetPassword.title}
            </p>

            <form onSubmit={handleConfirmIndividualReset} className="space-y-4 text-xs">
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block font-semibold text-slate-700 dark:text-slate-300">
                    New Password
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setIndividualNewPass(`CodesNStack#${Math.floor(1000 + Math.random() * 9000)}!`);
                    }}
                    className="text-[11px] font-semibold text-indigo-600 dark:text-sky-400 hover:underline cursor-pointer"
                  >
                    Auto-Generate
                  </button>
                </div>
                <input
                  type="text"
                  placeholder="Leave blank to auto-generate secure password"
                  value={individualNewPass}
                  onChange={e => setIndividualNewPass(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white font-mono text-xs focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setUserToResetPassword(null)}
                  className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold cursor-pointer flex items-center gap-1.5 shadow-md shadow-indigo-600/20"
                >
                  <Key className="w-3.5 h-3.5" />
                  <span>Update Password</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};
