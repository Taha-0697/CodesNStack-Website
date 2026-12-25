import { prisma } from './prisma.js';

export interface FormattedReview {
  id: string;
  authorName: string;
  authorId?: string | null;
  authorEmail?: string | null;
  clientName: string;
  authorRole: string;
  role: string;
  company: string;
  location: string;
  avatar: string;
  rating: number;
  content: {
    en: string;
    ar: string;
  };
  reviewText: string;
  reviewTextAr?: string | null;
  date: string;
  hasVideo: boolean;
  videoUrl: string | null;
  verified: boolean;
  featured: boolean;
  isVisible: boolean; // Display on public website
  techCategory: string; // 'dotnet' | 'odoo' | 'general'
  isGoogleReview: boolean;
  googleReviewUrl?: string;
  createdAt?: Date | string;
}

export function formatReview(r: any): FormattedReview {
  const authorName = r.authorName || r.clientName || 'Verified Client';
  const authorRole = r.authorRole || r.role || 'Enterprise Partner';
  const authorId = r.authorId || null;
  const authorEmail = r.authorEmail || null;
  const company = r.company || 'Enterprise Partner';
  const location = r.location || 'GCC';
  const rating = Number(r.rating) || 5;
  const reviewText = (r.reviewText || (typeof r.content === 'object' ? r.content.en : r.content) || '')
    .replace(/Odoo 17/g, 'Odoo');
  const reviewTextAr = (r.reviewTextAr || r.contentAr || (typeof r.content === 'object' ? r.content.ar : '') || reviewText)
    .replace(/Odoo 17/g, 'Odoo');
  const hasVideo = Boolean(r.hasVideo);
  const videoUrl = r.videoUrl || (hasVideo ? 'https://assets.mixkit.co/videos/preview/mixkit-software-developer-working-on-code-42994-large.mp4' : null);
  const verified = r.verified !== undefined ? Boolean(r.verified) : true;
  const featured = Boolean(r.featured);
  const isVisible = r.isVisible !== undefined ? Boolean(r.isVisible) : true;
  const techCategory = r.techCategory || (reviewText.toLowerCase().includes('odoo') ? 'odoo' : (reviewText.toLowerCase().includes('.net') ? 'dotnet' : 'general'));
  const isGoogleReview = r.isGoogleReview !== undefined ? Boolean(r.isGoogleReview) : true;
  
  // Clean avatars
  const avatar = r.avatar || r.avatarUrl || `https://images.unsplash.com/photo-${
    hasVideo ? '1534528741775-53994a69daeb' : '1507003211169-0a1dd7228f2d'
  }?auto=format&fit=crop&w=200&q=80`;

  const dateFormatted = r.createdAt 
    ? new Date(r.createdAt).toLocaleDateString('en-US', { month: 'short', year: 'numeric' })
    : 'Recent';

  return {
    id: r.id,
    authorName,
    authorId,
    authorEmail,
    clientName: authorName,
    authorRole,
    role: authorRole,
    company,
    location,
    avatar,
    rating,
    content: {
      en: reviewText,
      ar: reviewTextAr,
    },
    reviewText,
    reviewTextAr,
    date: dateFormatted,
    hasVideo,
    videoUrl,
    verified,
    featured,
    isVisible,
    techCategory,
    isGoogleReview,
    googleReviewUrl: r.googleReviewUrl || 'https://maps.google.com/?q=CodesNStack+Systems',
    createdAt: r.createdAt,
  };
}

export async function getAllReviews() {
  try {
    const raw = await prisma.review.findMany({
      orderBy: { createdAt: 'desc' },
    });
    return raw.map(formatReview);
  } catch (err: any) {
    console.error('Error in getAllReviews:', err);
    throw err;
  }
}

export async function createReviewRecord(data: any) {
  const authorName = String(data.authorName || data.clientName || 'Enterprise Partner').trim();
  const authorRole = String(data.authorRole || data.role || 'Engineering Leader').trim();
  const company = String(data.company || 'GCC Enterprise').trim();
  const location = String(data.location || 'Dubai, UAE').trim();
  const rating = Number(data.rating) || 5;
  const reviewText = String(data.reviewText || data.contentEn || (typeof data.content === 'object' ? data.content.en : data.content) || '')
    .replace(/Odoo 17/g, 'Odoo');
  const reviewTextAr = String(data.reviewTextAr || data.contentAr || (typeof data.content === 'object' ? data.content.ar : '') || reviewText)
    .replace(/Odoo 17/g, 'Odoo');
  const hasVideo = Boolean(data.hasVideo);
  const videoUrl = data.videoUrl || null;
  const verified = data.verified !== undefined ? Boolean(data.verified) : true;
  const featured = Boolean(data.featured);
  const isVisible = data.isVisible !== undefined ? Boolean(data.isVisible) : true;
  const techCategory = data.techCategory || (reviewText.toLowerCase().includes('odoo') ? 'odoo' : (reviewText.toLowerCase().includes('.net') ? 'dotnet' : 'general'));

  const authorId = data.authorId || null;
  const authorEmail = data.authorEmail || null;
  const avatarUrl = data.avatar || data.avatarUrl || null;
  const isGoogleReview = data.isGoogleReview !== undefined ? Boolean(data.isGoogleReview) : true;
  const googleReviewUrl = data.googleReviewUrl || null;

  const created = await prisma.review.create({
    data: {
      clientName: authorName,
      role: authorRole,
      company,
      location,
      rating,
      reviewText,
      reviewTextAr,
      hasVideo,
      videoUrl,
      verified,
      featured,
      isVisible,
      techCategory,
      authorId,
      authorEmail,
      authorName,
      avatarUrl,
      isGoogleReview,
      googleReviewUrl,
    },
  });

  return formatReview(created);
}

export async function updateReviewRecord(id: string, data: any, requestingUser?: any) {
  // Distinguish administrative moderation/curation (Display/Spotlight toggles)
  // from actual review content editing (which remains strictly author-only)
  const isContentEdit =
    data.clientName !== undefined ||
    data.authorName !== undefined ||
    data.role !== undefined ||
    data.authorRole !== undefined ||
    data.company !== undefined ||
    data.location !== undefined ||
    data.rating !== undefined ||
    data.reviewText !== undefined ||
    data.contentEn !== undefined ||
    data.reviewTextAr !== undefined;

  // Author-only check enforcement on content edits
  if (requestingUser && isContentEdit) {
    try {
      const existing = await prisma.review.findUnique({ where: { id } });
      if (existing) {
        const isOwner =
          (existing.authorId && existing.authorId === requestingUser.id) ||
          (existing.authorEmail && requestingUser.email && existing.authorEmail.toLowerCase() === requestingUser.email.toLowerCase()) ||
          (!existing.authorId && !existing.authorEmail && existing.clientName && requestingUser.name && existing.clientName.trim().toLowerCase() === requestingUser.name.trim().toLowerCase());
        if (!isOwner) {
          throw new Error('Unauthorized: Only the review author can edit this review.');
        }
      }
    } catch (e: any) {
      if (e.message?.startsWith('Unauthorized:')) throw e;
    }
  }

  const updateData: any = {};
  if (data.clientName !== undefined || data.authorName !== undefined) {
    updateData.clientName = data.clientName || data.authorName;
    updateData.authorName = data.authorName || data.clientName;
  }
  if (data.role !== undefined || data.authorRole !== undefined) {
    updateData.role = data.role || data.authorRole;
  }
  if (data.company !== undefined) updateData.company = data.company;
  if (data.location !== undefined) updateData.location = data.location;
  if (data.rating !== undefined) updateData.rating = Number(data.rating);
  if (data.reviewText !== undefined || data.contentEn !== undefined) {
    updateData.reviewText = (data.reviewText || data.contentEn || '').replace(/Odoo 17/g, 'Odoo');
  }
  if (data.reviewTextAr !== undefined || data.contentAr !== undefined) {
    updateData.reviewTextAr = (data.reviewTextAr || data.contentAr || '').replace(/Odoo 17/g, 'Odoo');
  }
  if (data.hasVideo !== undefined) updateData.hasVideo = Boolean(data.hasVideo);
  if (data.videoUrl !== undefined) updateData.videoUrl = data.videoUrl;
  if (data.verified !== undefined) updateData.verified = Boolean(data.verified);
  if (data.featured !== undefined) updateData.featured = Boolean(data.featured);
  if (data.isVisible !== undefined) updateData.isVisible = Boolean(data.isVisible);
  if (data.techCategory !== undefined) updateData.techCategory = data.techCategory;
  if (data.avatarUrl !== undefined || data.avatar !== undefined) {
    updateData.avatarUrl = data.avatarUrl || data.avatar;
  }

  const updated = await prisma.review.update({
    where: { id },
    data: updateData,
  });

  return formatReview(updated);
}

export async function deleteReviewRecord(id: string, requestingUser?: any) {
  // Author-only check enforcement
  if (requestingUser) {
    try {
      const existing = await prisma.review.findUnique({ where: { id } });
      if (existing) {
        const isOwner =
          (existing.authorId && existing.authorId === requestingUser.id) ||
          (existing.authorEmail && requestingUser.email && existing.authorEmail.toLowerCase() === requestingUser.email.toLowerCase()) ||
          (!existing.authorId && !existing.authorEmail && existing.clientName && requestingUser.name && existing.clientName.trim().toLowerCase() === requestingUser.name.trim().toLowerCase());
        if (!isOwner) {
          throw new Error('Unauthorized: Only the review author can delete this review.');
        }
      }
    } catch (e: any) {
      if (e.message?.startsWith('Unauthorized:')) throw e;
    }
  }

  const deleted = await prisma.review.delete({
    where: { id },
  });
  return { success: true, deletedId: deleted.id };
}

export async function syncGooglePlaceReviews(params: {
  placeId?: string;
  apiKey?: string;
}) {
  const placeId = String(params.placeId || '').trim();
  const apiKey = String(params.apiKey || process.env.GOOGLE_PLACES_API_KEY || '').trim();

  if (!placeId) {
    throw new Error('Google Business Place ID is required to sync reviews.');
  }

  if (!apiKey) {
    throw new Error(
      'Google Places API Key is not configured. Add GOOGLE_PLACES_API_KEY in Vercel environment variables or enter your Places API key in Admin Settings.'
    );
  }

  const url = `https://maps.googleapis.com/maps/api/place/details/json?place_id=${encodeURIComponent(
    placeId
  )}&fields=name,rating,user_ratings_total,url,reviews&key=${encodeURIComponent(apiKey)}`;

  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Google Places API returned HTTP ${res.status}.`);
  }

  const json: any = await res.json();
  if (json.status !== 'OK' || !json.result) {
    throw new Error(
      json.error_message || `Google Places API error: ${json.status || 'UNKNOWN'}`
    );
  }

  const place = json.result;
  const googleReviews: any[] = Array.isArray(place.reviews) ? place.reviews : [];

  const existingReviews = await prisma.review.findMany({
    select: { id: true, clientName: true, reviewText: true },
  });

  let importedCount = 0;
  let skippedCount = 0;

  for (const gr of googleReviews) {
    const clientName = String(gr.author_name || 'Google Reviewer').trim();
    const reviewText = String(gr.text || '').trim();
    if (!reviewText) {
      skippedCount++;
      continue;
    }

    const duplicate = existingReviews.some(
      (ex) =>
        ex.clientName.trim().toLowerCase() === clientName.toLowerCase() &&
        ex.reviewText.trim().toLowerCase() === reviewText.toLowerCase()
    );

    if (duplicate) {
      skippedCount++;
      continue;
    }

    await prisma.review.create({
      data: {
        clientName,
        role: gr.relative_time_description || 'Google Verified Client',
        company: place.name || 'Google Business Profile',
        location: 'Google Maps',
        rating: Math.min(5, Math.max(1, Number(gr.rating) || 5)),
        reviewText,
        reviewTextAr: reviewText,
        hasVideo: false,
        verified: true,
        featured: Number(gr.rating) >= 5,
        isVisible: true,
        isGoogleReview: true,
        googleReviewUrl: gr.author_url || place.url || undefined,
        avatarUrl: gr.profile_photo_url || undefined,
      },
    });
    importedCount++;
  }

  return {
    success: true,
    importedCount,
    skippedCount,
    placeInfo: {
      name: place.name || undefined,
      rating: place.rating || undefined,
      totalReviews: place.user_ratings_total || undefined,
      url: place.url || undefined,
    },
  };
}

/**
 * Sync reviews/recommendations from Google Business Profile & Facebook Page (Graph API).
 * Note: Instagram and LinkedIn do not offer free public star-review APIs, so their
 * status is returned transparently for manual curation in Admin -> Reviews.
 */
export async function syncAllSocialReviews(params: {
  placeId?: string;
  googleApiKey?: string;
  facebookPageId?: string;
  facebookToken?: string;
  instagramAccountId?: string;
  instagramToken?: string;
}) {
  const results: Record<string, { synced: boolean; importedCount: number; message: string }> = {};

  // 1. Google Business Profile
  const placeId = String(params.placeId || process.env.GOOGLE_PLACE_ID || '').trim();
  const googleKey = String(params.googleApiKey || process.env.GOOGLE_PLACES_API_KEY || '').trim();
  if (placeId && googleKey) {
    try {
      const g = await syncGooglePlaceReviews({ placeId, apiKey: googleKey });
      results.google = {
        synced: true,
        importedCount: g.importedCount,
        message: `Imported ${g.importedCount} new Google review(s), skipped ${g.skippedCount}.`,
      };
    } catch (err: any) {
      results.google = {
        synced: false,
        importedCount: 0,
        message: err?.message || 'Google sync failed.',
      };
    }
  } else {
    results.google = {
      synced: false,
      importedCount: 0,
      message: 'Configure GOOGLE_PLACE_ID & GOOGLE_PLACES_API_KEY to enable live Google sync.',
    };
  }

  // Shared Meta App credentials (one System User token works for Facebook, Instagram & WhatsApp)
  const graphVersion = String(process.env.META_GRAPH_VERSION || 'v20.0').trim();
  const metaToken = String(process.env.META_SYSTEM_USER_TOKEN || '').trim();
  const fbPageId = String(params.facebookPageId || process.env.FACEBOOK_PAGE_ID || '').trim();
  const fbToken = String(
    params.facebookToken || process.env.FACEBOOK_PAGE_ACCESS_TOKEN || metaToken
  ).trim();

  // 2. Facebook Page Ratings / Recommendations (Meta Graph API)
  if (fbPageId && fbToken) {
    try {
      const url = `https://graph.facebook.com/${encodeURIComponent(graphVersion)}/${encodeURIComponent(
        fbPageId
      )}/ratings?fields=reviewer,rating,recommendation_type,review_text,created_time&access_token=${encodeURIComponent(fbToken)}`;
      const res = await fetch(url);
      if (!res.ok) throw new Error(`Facebook Graph API HTTP ${res.status}`);
      const json: any = await res.json();
      const fbItems: any[] = Array.isArray(json?.data) ? json.data : [];

      const existingReviews = await prisma.review.findMany({
        select: { clientName: true, reviewText: true },
      });

      let importedCount = 0;
      for (const item of fbItems) {
        const clientName = String(item?.reviewer?.name || 'Facebook Reviewer').trim();
        const reviewText = String(item?.review_text || '').trim();
        if (!reviewText) continue;

        const duplicate = existingReviews.some(
          (ex) =>
            ex.clientName.trim().toLowerCase() === clientName.toLowerCase() &&
            ex.reviewText.trim().toLowerCase() === reviewText.toLowerCase()
        );
        if (duplicate) continue;

        const rating =
          typeof item.rating === 'number'
            ? Math.min(5, Math.max(1, item.rating))
            : item.recommendation_type === 'negative'
              ? 2
              : 5;

        await prisma.review.create({
          data: {
            clientName,
            role: 'Facebook Client',
            company: 'Facebook Page Review',
            location: 'Facebook',
            rating,
            reviewText,
            reviewTextAr: reviewText,
            hasVideo: false,
            verified: true,
            featured: rating >= 5,
            isVisible: true,
            isGoogleReview: false,
            googleReviewUrl: 'https://www.facebook.com/CodesNStack/reviews',
          },
        });
        importedCount++;
      }

      results.facebook = {
        synced: true,
        importedCount,
        message: `Imported ${importedCount} new Facebook recommendation(s).`,
      };
    } catch (err: any) {
      results.facebook = {
        synced: false,
        importedCount: 0,
        message: err?.message || 'Facebook sync failed.',
      };
    }
  } else {
    results.facebook = {
      synced: false,
      importedCount: 0,
      message: 'Configure FACEBOOK_PAGE_ID & META_SYSTEM_USER_TOKEN to enable live Facebook sync.',
    };
  }

  // 3. Instagram Business Account Comments (auto-resolves IG ID from FACEBOOK_PAGE_ID if omitted)
  let igAccountId = String(
    params.instagramAccountId || process.env.INSTAGRAM_BUSINESS_ACCOUNT_ID || ''
  ).trim();
  const igToken = String(
    params.instagramToken ||
      process.env.INSTAGRAM_ACCESS_TOKEN ||
      process.env.FACEBOOK_PAGE_ACCESS_TOKEN ||
      metaToken
  ).trim();

  if (!igAccountId && fbPageId && igToken) {
    try {
      const lookupRes = await fetch(
        `https://graph.facebook.com/${encodeURIComponent(graphVersion)}/${encodeURIComponent(
          fbPageId
        )}?fields=instagram_business_account&access_token=${encodeURIComponent(igToken)}`
      );
      if (lookupRes.ok) {
        const lookupJson: any = await lookupRes.json();
        igAccountId = String(lookupJson?.instagram_business_account?.id || '').trim();
      }
    } catch {
      // Leave igAccountId empty if lookup fails
    }
  }

  if (igAccountId && igToken) {
    try {
      const igUrl = `https://graph.facebook.com/${encodeURIComponent(graphVersion)}/${encodeURIComponent(
        igAccountId
      )}/media?fields=id,permalink,comments.limit(15){username,text,timestamp}&limit=10&access_token=${encodeURIComponent(igToken)}`;
      const res = await fetch(igUrl);
      if (!res.ok) throw new Error(`Instagram Graph API HTTP ${res.status}`);
      const json: any = await res.json();
      const mediaItems: any[] = Array.isArray(json?.data) ? json.data : [];

      const existingReviews = await prisma.review.findMany({
        select: { clientName: true, reviewText: true },
      });

      let importedCount = 0;
      for (const media of mediaItems) {
        const comments: any[] = Array.isArray(media?.comments?.data) ? media.comments.data : [];
        for (const c of comments) {
          const clientName = c?.username ? `@${String(c.username).trim()}` : 'Instagram User';
          const reviewText = String(c?.text || '').trim();
          // Skip short/emoji-only comments to avoid noise
          if (reviewText.length < 25) continue;

          const duplicate = existingReviews.some(
            (ex) =>
              ex.clientName.trim().toLowerCase() === clientName.toLowerCase() &&
              ex.reviewText.trim().toLowerCase() === reviewText.toLowerCase()
          );
          if (duplicate) continue;

          await prisma.review.create({
            data: {
              clientName,
              role: 'Instagram Community',
              company: 'Instagram (@codesnstack.ai)',
              location: 'Instagram',
              rating: 5,
              reviewText,
              reviewTextAr: reviewText,
              hasVideo: false,
              verified: false,
              featured: false,
              isVisible: false, // Pending admin review/approval in Admin -> Reviews
              isGoogleReview: false,
              googleReviewUrl: media?.permalink || 'https://www.instagram.com/codesnstack.ai/',
            },
          });
          existingReviews.push({ clientName, reviewText });
          importedCount++;
        }
      }

      results.instagram = {
        synced: true,
        importedCount,
        message: `Imported ${importedCount} Instagram comment(s) (hidden until approved in Admin -> Reviews).`,
      };
    } catch (err: any) {
      results.instagram = {
        synced: false,
        importedCount: 0,
        message: err?.message || 'Instagram sync failed.',
      };
    }
  } else {
    results.instagram = {
      synced: false,
      importedCount: 0,
      message: 'Configure INSTAGRAM_BUSINESS_ACCOUNT_ID & INSTAGRAM_ACCESS_TOKEN (or FACEBOOK_PAGE_ACCESS_TOKEN) to import Instagram post comments.',
    };
  }

  // 4. LinkedIn (no free public company-page review API)
  results.linkedin = {
    synced: false,
    importedCount: 0,
    message: 'LinkedIn does not provide a public company-page review API. Add verified recommendations via Admin -> Reviews with location "LinkedIn".',
  };

  const totalImported = Object.values(results).reduce((sum, r) => sum + r.importedCount, 0);
  return { success: true, totalImported, results };
}
