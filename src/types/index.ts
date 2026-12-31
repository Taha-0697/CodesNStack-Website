export type Language = 'en' | 'ar';

export type ServiceCategory =
  | 'erp'
  | 'cloud'
  | 'mobile'
  | 'web'
  | 'ai'
  | 'wordpress'
  | 'proprietary'
  | 'others'
  | 'all';

export interface LocalizedString {
  en: string;
  ar: string;
}

export interface ProjectMetric {
  label: LocalizedString;
  value: string;
}

export interface Project {
  id: string;
  title: LocalizedString;
  titleEn?: string;
  titleAr?: string;
  category: ServiceCategory;
  categories?: string[];
  customCategory?: string; // Requirement 1: custom category when "others" is selected
  customTechStack?: string; // Requirement 1: custom tech stack details
  websiteUrl?: string; // Requirement 2: project website URL / live project link
  projectUrl?: string; // Compatibility alias
  liveDemoUrl?: string; // Compatibility alias
  shortDesc: LocalizedString;
  fullDesc: LocalizedString;
  client: string;
  country: string;
  image: string;
  images?: string[];
  tags: string[];
  metrics?: ProjectMetric[]; // Optional for backward compatibility, completely removed from UI
  featured: boolean;
  isProprietary?: boolean;
  demoBookingMetadata?: {
    enabled?: boolean;
    productName?: string;
    calendlyOrBookingUrl?: string;
    badgeText?: string;
  };
  completionDate: string;
}

export interface Review {
  id: string;
  authorName: string;
  authorRole: string;
  authorId?: string; // Identity of the submitting reviewer/team member
  authorEmail?: string; // Email of submitting reviewer/team member
  company: string;
  location?: string;
  avatar: string;
  rating: number; // 1 - 5
  content: LocalizedString;
  date: string;
  isGoogleReview: boolean;
  googleReviewUrl?: string;
  verified: boolean;
  hasVideo?: boolean;
  videoUrl?: string | null;
  featured?: boolean;
  isVisible?: boolean; // Display on public website (defaults to true)
  techCategory?: string; // 'dotnet' | 'odoo' | 'general'
}

export interface TeamMember {
  id: string;
  email?: string | null;
  password?: string | null;
  roles?: UserRole[];
  name: string;
  role: string; // Job title (e.g. "Chief Technology Officer")
  title?: string | null; // Alias for role
  bio?: string | null;
  linkedinUrl?: string | null;
  avatarUrl?: string | null;
  avatar?: string;
  displayOrder?: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface Inquiry {
  id: string;
  name: string;
  email: string;
  phone: string;
  company: string;
  serviceType: string;
  budget: string;
  timeline: string;
  message: string;
  customStack?: string[];
  createdAt: string;
  status: 'new' | 'contacted' | 'proposal_sent' | 'closed';
}

export interface ServiceItem {
  id: string;
  iconName: string;
  category: ServiceCategory;
  title: LocalizedString;
  tagline: LocalizedString;
  description: LocalizedString;
  features: {
    en: string[];
    ar: string[];
  };
  technologies: string[];
  badge: LocalizedString;
}

export interface GoogleReviewSettings {
  placeId: string;
  syncEnabled: boolean;
  businessName: string;
  overallRating: number;
  totalReviewsCount: number;
  lastSyncTimestamp: string;
  googleMapsUrl: string;
  googleBusinessProfileUrl?: string;
  googleMapsEmbedUrl?: string;
  googlePlacesApiKey?: string;
  showMapEmbed?: boolean;
}

// User Roles & Access Control
export type UserRole =
  | 'super_admin'
  | 'admin'
  | 'project_manager'
  | 'marketing_manager'
  | 'review_manager'
  | 'chat_agent'
  | 'automation_manager'
  | 'content_editor'
  | 'leads_manager';

export const ASSIGNABLE_COMMAND_CENTER_ROLES: Array<{
  id: UserRole;
  label: string;
  description: string;
}> = [
  { id: 'admin', label: 'ADMIN', description: 'Full access to all views, actions, settings & users' },
  { id: 'project_manager', label: 'PROJECT MANAGER', description: 'Projects, categories, case studies & client logos' },
  { id: 'chat_agent', label: 'CHAT AGENT', description: 'Live Chat console, WhatsApp/web replies & email handoff' },
  { id: 'leads_manager', label: 'LEADS MANAGER', description: 'Inquiries, leads pipeline & follow-up status' },
  { id: 'marketing_manager', label: 'MARKETING MANAGER', description: 'Marketing & ads, automation, case studies & leads' },
  { id: 'automation_manager', label: 'AUTOMATION MANAGER', description: 'Automation hub, webhooks & workflow monitoring' },
  { id: 'content_editor', label: 'CONTENT EDITOR', description: 'Hero reels, logo marquee & case studies' },
  { id: 'review_manager', label: 'REVIEW MANAGER', description: 'Client reviews moderation & Google/social sync' },
];

// Legacy aliases — kept for backward compatibility across components
export type User = TeamMember;
export type AdminUser = TeamMember;

// Marketing & Ads Types
export type MarketingPlatform =
  | 'Google Ads'
  | 'Meta Ads'
  | 'Meta / Facebook'
  | 'LinkedIn Ads'
  | 'LinkedIn B2B'
  | 'X (Twitter)'
  | 'X / Twitter';

export interface AdCampaign {
  id: string;
  name: string;
  platform: MarketingPlatform | string;
  status: 'active' | 'paused' | 'draft';
  dailyBudget: number; // in USD
  targetRegion: string;
  impressions: number;
  clicks: number;
  conversions: number;
  spent: number;
}

export interface PlatformAccountConnection {
  id: string;
  platform: 'Google Ads' | 'Meta Ads' | 'LinkedIn' | 'X';
  accountName: string;
  accountId: string;
  status: 'connected' | 'disconnected' | 'error';
  lastSyncedAt?: string;
  webhookUrl?: string;
  apiKeyMasked?: string;
  developerToken?: string;
}

export interface SocialAdPost {
  id: string;
  title: string;
  platforms: string[];
  headline: string;
  copy: string;
  mediaUrl?: string;
  ctaText: string;
  targetUrl: string;
  scheduledFor?: string;
  status: 'published' | 'scheduled' | 'draft';
  createdAt: string;
}

export interface MarketingSettings {
  bannerEnabled: boolean;
  bannerText: LocalizedString;
  bannerCtaText: LocalizedString;
  bannerUrl: string;
  seoTitle: string;
  seoDescription: string;
  focusKeywords: string;
  googleAnalyticsId: string;
  metaPixelId: string;
  linkedInInsightId: string;
  adCampaigns: AdCampaign[];
}
