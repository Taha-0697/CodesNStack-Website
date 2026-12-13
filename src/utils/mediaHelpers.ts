/**
 * Shared media upload and website preview extraction helpers.
 * Keeps file validation, Neon S3 upload + Data URL fallback, and website cover
 * extraction DRY across Admin Dashboard modules.
 */

export const DEFAULT_REVIEW_AVATAR =
  'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=200&q=80';

export const DEFAULT_CASE_STUDY_COVER =
  'https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&w=1200&q=80';

const ALLOWED_IMAGE_MIME_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
]);

const ALLOWED_IMAGE_EXTENSIONS = /\.(jpe?g|png|webp)$/i;
const MAX_IMAGE_BYTES = 2 * 1024 * 1024; // 2MB

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (event) => {
      if (typeof event.target?.result === 'string') {
        resolve(event.target.result);
      } else {
        reject(new Error('Failed to read image file.'));
      }
    };
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.readAsDataURL(file);
  });
}

/**
 * Validates an image file (.jpg, .jpeg, .png, .webp, max 2MB),
 * uploads to Neon Storage (/api/admin/upload) when configured,
 * and falls back cleanly to a Data URL if object storage is unavailable.
 */
export async function uploadImageAsset(
  file: File,
  folderPrefix = 'avatars'
): Promise<string> {
  const isAllowedType =
    ALLOWED_IMAGE_MIME_TYPES.has(file.type.toLowerCase()) ||
    ALLOWED_IMAGE_EXTENSIONS.test(file.name);

  if (!isAllowedType) {
    throw new Error('Please select a valid image file (.jpg, .jpeg, .png, or .webp).');
  }

  if (file.size > MAX_IMAGE_BYTES) {
    throw new Error(
      `Image size (${(file.size / 1024 / 1024).toFixed(1)}MB) exceeds the 2MB limit.`
    );
  }

  const dataUrl = await readFileAsDataUrl(file);
  const base64Match = dataUrl.match(/^data:([^;]+);base64,(.+)$/);

  if (base64Match) {
    const contentType = base64Match[1] || file.type || 'image/png';
    const fileBase64 = base64Match[2];
    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '-').slice(0, 48) || 'upload.png';
    const key = `${folderPrefix}/${Date.now()}-${safeName}`;

    try {
      const res = await fetch('/api/admin/upload', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fileBase64, fileName: key, contentType }),
      });
      if (res.ok) {
        const uploadedUrl = await res.json();
        if (typeof uploadedUrl === 'string' && uploadedUrl.trim()) {
          return uploadedUrl;
        }
      }
    } catch {
      // Storage bucket not configured or unreachable in local dev; fall back to Data URL
    }
  }

  return dataUrl;
}

export function normalizeWebsiteUrl(rawUrl: string): string {
  const trimmed = rawUrl.trim();
  if (!trimmed) return '';
  return /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
}

export function isValidHttpUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return (
      (parsed.protocol === 'http:' || parsed.protocol === 'https:') &&
      Boolean(parsed.hostname) &&
      parsed.hostname.includes('.')
    );
  } catch {
    return false;
  }
}

export interface WebsiteCoverPreviewResult {
  url: string;
  coverImage: string;
  galleryImages: string[];
  title?: string;
  description?: string;
  source?: string;
}

/**
 * Calls the backend screenshot & metadata extractor (/api/projects/capture-screenshot)
 * to retrieve the highest-resolution preview image (og:image, twitter:image, icon, or screenshot).
 */
export async function fetchWebsiteCoverPreview(
  rawUrl: string
): Promise<WebsiteCoverPreviewResult> {
  const target = normalizeWebsiteUrl(rawUrl);
  if (!target || !isValidHttpUrl(target)) {
    throw new Error('Please enter a valid website URL (e.g. https://example.com).');
  }

  const res = await fetch('/api/projects/capture-screenshot', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ url: target }),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data?.success || !data?.coverImage) {
    throw new Error(
      data?.error ||
        'Could not extract a cover image from this URL. You can upload or paste an image manually.'
    );
  }

  return {
    url: data.url || target,
    coverImage: data.coverImage,
    galleryImages: Array.isArray(data.galleryImages) ? data.galleryImages : [data.coverImage],
    title: data.title,
    description: data.description,
    source: data.source,
  };
}
