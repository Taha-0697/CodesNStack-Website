import { prisma } from './prisma.js';
import { emitN8nEvent } from './n8n.js';

// --- MARKETING CAMPAIGNS ---
export async function getAllMarketingCampaigns() {
  return await prisma.marketingCampaign.findMany({
    orderBy: { createdAt: 'desc' },
  });
}

export async function createMarketingCampaign(data: any) {
  const name = String(data.name || 'Untitled Campaign').trim();
  const platform = String(data.platform || 'Google Ads').trim();
  const impressions = Number(data.impressions) || 0;
  const clicks = Number(data.clicks) || 0;
  const conversions = Number(data.conversions) || 0;
  const spendAmount = Number(data.spendAmount || data.spent) || 0;
  const dailyBudget = Number(data.dailyBudget) || 0;
  const ctr = impressions > 0 ? (clicks / impressions) * 100 : Number(data.ctr) || 0;
  const roas = Number(data.roas) || 0;

  return await prisma.marketingCampaign.create({
    data: {
      name,
      platform,
      status: (data.status || 'active').toLowerCase(),
      targetRegion: data.targetRegion || 'GCC / Middle East',
      dailyBudget,
      spendAmount,
      impressions,
      clicks,
      ctr,
      conversions,
      roas,
    },
  });
}

export async function updateMarketingCampaign(id: string, data: any) {
  if (!id) throw new Error('Campaign ID is required.');
  const updateData: any = {};

  if (data.name !== undefined) updateData.name = String(data.name).trim();
  if (data.platform !== undefined) updateData.platform = String(data.platform).trim();
  if (data.status !== undefined) updateData.status = String(data.status).toLowerCase();
  if (data.targetRegion !== undefined) updateData.targetRegion = String(data.targetRegion);
  if (data.dailyBudget !== undefined) updateData.dailyBudget = Number(data.dailyBudget);
  if (data.spendAmount !== undefined || data.spent !== undefined) {
    updateData.spendAmount = Number(data.spendAmount || data.spent);
  }
  if (data.impressions !== undefined) updateData.impressions = Number(data.impressions);
  if (data.clicks !== undefined) updateData.clicks = Number(data.clicks);
  if (data.conversions !== undefined) updateData.conversions = Number(data.conversions);
  if (data.ctr !== undefined) updateData.ctr = Number(data.ctr);
  if (data.roas !== undefined) updateData.roas = Number(data.roas);

  return await prisma.marketingCampaign.update({
    where: { id },
    data: updateData,
  });
}

export async function deleteMarketingCampaign(id: string) {
  if (!id) throw new Error('Campaign ID is required.');
  const deleted = await prisma.marketingCampaign.delete({
    where: { id },
  });
  return { success: true, deletedId: deleted.id };
}

// --- MARKETING POST ADS (COMPOSER) ---
export async function getAllMarketingPosts() {
  return await prisma.marketingPostAd.findMany({
    orderBy: { createdAt: 'desc' },
  });
}

export async function createMarketingPost(data: any) {
  const title = String(data.title || data.headline || 'New Post').trim();
  const content = String(data.content || data.copy || '').trim();

  let targetNetworks: string[] = [];
  if (Array.isArray(data.targetNetworks)) {
    targetNetworks = data.targetNetworks.map(String).filter(Boolean);
  } else if (Array.isArray(data.platforms)) {
    targetNetworks = data.platforms.map(String).filter(Boolean);
  } else if (typeof data.targetNetworks === 'string') {
    targetNetworks = data.targetNetworks.split(',').map((s: string) => s.trim()).filter(Boolean);
  }

  const created = await prisma.marketingPostAd.create({
    data: {
      title,
      headline: data.headline || null,
      content,
      mediaUrl: data.mediaUrl || null,
      ctaLabel: data.ctaLabel || data.ctaText || null,
      ctaUrl: data.ctaUrl || data.targetUrl || null,
      targetNetworks,
      status: (data.status || 'draft').toLowerCase(),
      scheduledAt: data.scheduledAt ? new Date(data.scheduledAt) : null,
      publishedAt: data.publishedAt ? new Date(data.publishedAt) : (data.status === 'published' ? new Date() : null),
    },
  });
  if (created.status === 'published') {
    await emitN8nEvent('marketing.post_published', created);
  }
  return created;
}

export async function updateMarketingPost(id: string, data: any) {
  if (!id) throw new Error('Post ID is required.');
  const updateData: any = {};

  if (data.title !== undefined) updateData.title = String(data.title).trim();
  if (data.headline !== undefined) updateData.headline = data.headline;
  if (data.content !== undefined || data.copy !== undefined) {
    updateData.content = String(data.content || data.copy).trim();
  }
  if (data.mediaUrl !== undefined) updateData.mediaUrl = data.mediaUrl;
  if (data.ctaLabel !== undefined || data.ctaText !== undefined) {
    updateData.ctaLabel = data.ctaLabel || data.ctaText;
  }
  if (data.ctaUrl !== undefined || data.targetUrl !== undefined) {
    updateData.ctaUrl = data.ctaUrl || data.targetUrl;
  }
  if (data.status !== undefined) updateData.status = String(data.status).toLowerCase();
  if (data.scheduledAt !== undefined) {
    updateData.scheduledAt = data.scheduledAt ? new Date(data.scheduledAt) : null;
  }
  if (data.publishedAt !== undefined) {
    updateData.publishedAt = data.publishedAt ? new Date(data.publishedAt) : null;
  }

  const updated = await prisma.marketingPostAd.update({
    where: { id },
    data: updateData,
  });
  if (updateData.status === 'published') {
    await emitN8nEvent('marketing.post_published', updated);
  }
  return updated;
}

export async function deleteMarketingPost(id: string) {
  if (!id) throw new Error('Post ID is required.');
  const deleted = await prisma.marketingPostAd.delete({
    where: { id },
  });
  return { success: true, deletedId: deleted.id };
}

// --- MARKETING ACCOUNT CONNECTIONS ---
export async function getAllAccountConnections() {
  const connections = await prisma.marketingAccountConnection.findMany({
    orderBy: { platform: 'asc' },
  });

  return connections;
}

export async function updateAccountConnection(platform: string, data: any) {
  return await prisma.marketingAccountConnection.upsert({
    where: { platform },
    update: {
      accountName: data.accountName,
      accountId: data.accountId,
      status: data.status,
      webhookUrl: data.webhookUrl,
      apiKeyMasked: data.apiKeyMasked,
      developerToken: data.developerToken,
      lastSyncedAt: new Date(),
    },
    create: {
      platform,
      accountName: data.accountName,
      accountId: data.accountId,
      status: data.status || 'connected',
      webhookUrl: data.webhookUrl,
      apiKeyMasked: data.apiKeyMasked,
      developerToken: data.developerToken,
      lastSyncedAt: new Date(),
    },
  });
}

// --- MARKETING BANNER & PIXEL SETTINGS ---
export async function getMarketingBannerPixel() {
  return await prisma.marketingBannerPixel.findFirst();
}

export async function updateMarketingBannerPixel(data: any) {
  const existing = await getMarketingBannerPixel();
  const updateData: any = {};

  if (data.bannerActive !== undefined) updateData.bannerActive = Boolean(data.bannerActive);
  if (data.bannerText !== undefined) updateData.bannerText = String(data.bannerText);
  if (data.bannerCtaLabel !== undefined) updateData.bannerCtaLabel = String(data.bannerCtaLabel);
  if (data.bannerCtaUrl !== undefined) updateData.bannerCtaUrl = String(data.bannerCtaUrl);
  if (data.googleAdsPixel !== undefined) updateData.googleAdsPixel = data.googleAdsPixel;
  if (data.metaPixel !== undefined) updateData.metaPixel = data.metaPixel;
  if (data.linkedinPixel !== undefined) updateData.linkedinPixel = data.linkedinPixel;
  if (data.xPixel !== undefined) updateData.xPixel = data.xPixel;

  if (!existing) {
    return await prisma.marketingBannerPixel.create({
      data: { bannerActive: Boolean(data.bannerActive), ...updateData },
    });
  }

  return await prisma.marketingBannerPixel.update({
    where: { id: existing.id },
    data: updateData,
  });
}
