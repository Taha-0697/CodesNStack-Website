import { createHash, randomBytes } from 'node:crypto';
import { execFileSync } from 'node:child_process';

export const SOCIAL_IMAGE_SPECS = {
  linkedin: { width: 1200, height: 627, apiSize: '1536x1024' },
  instagram: { width: 1080, height: 1350, apiSize: '1024x1536' },
  facebook: { width: 1200, height: 630, apiSize: '1536x1024' },
};

const REQUIRED_VISUAL_FIELDS = [
  'subject',
  'composition',
  'lightingStyle',
  'focalPoint',
  'mood',
  'negativePrompt',
];

export function isValidCreativeBrief(brief, expectedAngleType) {
  return Boolean(
    brief &&
    typeof brief === 'object' &&
    brief.angleType === expectedAngleType &&
    ['pillar', 'audience', 'hook', 'takeaway'].every(
      (field) => typeof brief[field] === 'string' && brief[field].trim()
    ) &&
    brief.visual &&
    REQUIRED_VISUAL_FIELDS.every(
      (field) => typeof brief.visual[field] === 'string' && brief.visual[field].trim()
    )
  );
}

export function buildPostImagePrompt({ platform, caption, brief, theme, attempt, nonce }) {
  const spec = SOCIAL_IMAGE_SPECS[platform];
  if (!spec) throw new Error(`Unsupported social image platform: ${platform}`);
  if (!isValidCreativeBrief(brief, brief.angleType)) {
    throw new Error(`Incomplete art direction for ${platform} post`);
  }

  const token = nonce || randomBytes(16).toString('hex');
  return [
    `Post-specific hook: ${JSON.stringify(brief.hook)}.`,
    `Create one original ${platform} campaign image for CodesNStack software engineering services.`,
    `Campaign context: ${theme}.`,
    `This exact post's hook: ${JSON.stringify(brief.hook)}.`,
    `This exact post's takeaway: ${JSON.stringify(brief.takeaway)}.`,
    `Intended audience: ${JSON.stringify(brief.audience)}.`,
    `Visual subject: ${JSON.stringify(brief.visual.subject)}.`,
    `Composition and layout: ${JSON.stringify(brief.visual.composition)}.`,
    `Lighting and style: ${JSON.stringify(brief.visual.lightingStyle)}.`,
    `Focal point: ${JSON.stringify(brief.visual.focalPoint)}.`,
    `Mood: ${JSON.stringify(brief.visual.mood)}.`,
    `Negative prompt: ${JSON.stringify(brief.visual.negativePrompt)}.`,
    `Post copy context, for visual meaning only; never render it as text: ${JSON.stringify(caption.slice(0, 500))}.`,
    `Brand palette: Obsidian Navy #060913, Indigo #4F46E5, Cyan #06B6D4, restrained Emerald #10B981.`,
    `Art-direct a polished modern software-engineering editorial image. No text, letters, numbers, logos, generic robots, stock-photo people, or circuit-board backgrounds.`,
    `Create a new composition, not a variation of another post. Unique generation nonce: ${token}. Attempt ${attempt} of 3; if this is a retry, alter the camera, geometry, object placement, and lighting while preserving this post's meaning.`,
    `Compose for ${spec.width}x${spec.height}; the image will be center-cropped to that exact canvas.`,
  ].join('\n');
}

export function resizeImageToPlatform(buffer, platform) {
  const spec = SOCIAL_IMAGE_SPECS[platform];
  if (!spec) throw new Error(`Unsupported social image platform: ${platform}`);
  const { width, height } = spec;
  try {
    const output = execFileSync(
      'convert',
      [
        '-',
        '-auto-orient',
        '-resize',
        `${width}x${height}^`,
        '-gravity',
        'center',
        '-extent',
        `${width}x${height}`,
        '-strip',
        '-quality',
        '90',
        'jpeg:-',
      ],
      { input: buffer, maxBuffer: 25 * 1024 * 1024 }
    );
    if (!output.length) throw new Error('ImageMagick returned an empty image');
    return output;
  } catch (error) {
    throw new Error(`Could not resize ${platform} image to ${width}x${height}: ${error.message}`);
  }
}

export function ensureImageMagickAvailable() {
  try {
    execFileSync('convert', ['-version'], { stdio: 'ignore' });
  } catch (error) {
    throw new Error(`ImageMagick (convert) is required to format generated social images: ${error.message}`);
  }
}

export function imageSha256(buffer) {
  return createHash('sha256').update(buffer).digest('hex');
}

export async function generateUniqueImage({ platform, promptForAttempt, generate, usedHashes }) {
  let lastError;
  for (let attempt = 1; attempt <= 3; attempt += 1) {
    try {
      const prompt = promptForAttempt(attempt, randomBytes(16).toString('hex'));
      const source = await generate({ attempt, prompt });
      if (!Buffer.isBuffer(source) || source.length === 0) {
        throw new Error('Image provider returned no image bytes');
      }
      const buffer = resizeImageToPlatform(source, platform);
      const sha256 = imageSha256(buffer);
      if (usedHashes.has(sha256)) {
        lastError = new Error(`SHA-256 ${sha256} duplicates an image already used this run or in recent history`);
        continue;
      }
      usedHashes.add(sha256);
      return { buffer, sha256, prompt, attempt, ...SOCIAL_IMAGE_SPECS[platform] };
    } catch (error) {
      lastError = error;
    }
  }

  throw new Error(
    `Image generation failed for ${platform} after 3 attempts: ${lastError?.message || 'unknown error'}`
  );
}
