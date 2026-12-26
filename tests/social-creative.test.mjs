import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import test from 'node:test';
import { attemptSocialPublish } from '../lib/social-publish.mjs';
import {
  buildPostImagePrompt,
  generateUniqueImage,
  imageSha256,
  isValidCreativeBrief,
  resizeImageToPlatform,
  SOCIAL_IMAGE_SPECS,
} from '../lib/social-creative.mjs';

const brief = {
  angleType: 'technical_insight',
  pillar: 'Database architecture',
  audience: 'CTOs managing production data',
  hook: 'A database migration is an architecture decision.',
  takeaway: 'Validate compatibility and rollback before cutover.',
  visual: {
    subject: 'A database migration path with one validated checkpoint',
    composition: 'An editorial split layout with a single path across three system layers',
    lightingStyle: 'Navy studio background with restrained cyan edge lighting',
    focalPoint: 'The validated checkpoint between old and new schemas',
    mood: 'Precise and reassuring',
    negativePrompt: 'No robot, circuit board, readable text, logo, or stock photography',
  },
};

function fixtureImage(color) {
  return execFileSync('convert', ['-size', '48x48', `xc:${color}`, 'png:-']);
}

test('requires a complete post-specific art direction', () => {
  assert.equal(isValidCreativeBrief(brief, 'technical_insight'), true);
  assert.equal(isValidCreativeBrief(brief, 'business_strategy'), false);
  assert.equal(isValidCreativeBrief({ ...brief, visual: { subject: 'generic banner' } }, 'technical_insight'), false);
});

test('builds unique prompts from each post hook, takeaway, audience, and nonce', () => {
  const first = buildPostImagePrompt({
    platform: 'linkedin',
    caption: 'A database migration needs a rollback plan.',
    brief,
    theme: 'Reliable systems',
    attempt: 1,
    nonce: 'first-unique-nonce',
  });
  const second = buildPostImagePrompt({
    platform: 'linkedin',
    caption: 'A different post about deployment cost.',
    brief: { ...brief, hook: 'What does a risky migration cost?', takeaway: 'Choose a rollout with observable checkpoints.' },
    theme: 'Reliable systems',
    attempt: 1,
    nonce: 'second-unique-nonce',
  });

  assert.notEqual(first, second);
  assert.match(first, /A database migration is an architecture decision/);
  assert.match(first, /Validate compatibility and rollback/);
  assert.match(first, /CTOs managing production data/);
  assert.match(first, /first-unique-nonce/);
  assert.match(second, /What does a risky migration cost/);
});

test('retries duplicate image bytes and returns a unique exact-size image with its SHA-256', async () => {
  const usedHashes = new Set();
  const duplicate = fixtureImage('red');
  const expectedDuplicateHash = imageSha256(
    execFileSync('convert', [
      '-', '-auto-orient', '-resize', '1200x627^', '-gravity', 'center',
      '-extent', '1200x627', '-strip', '-quality', '90', 'jpeg:-',
    ], { input: duplicate, maxBuffer: 25 * 1024 * 1024 })
  );
  usedHashes.add(expectedDuplicateHash);
  const prompts = [];
  let generation = 0;
  const image = await generateUniqueImage({
    platform: 'linkedin',
    usedHashes,
    promptForAttempt: (attempt, nonce) => `Post hook and takeaway attempt ${attempt} ${nonce}`,
    generate: async ({ prompt }) => {
      prompts.push(prompt);
      generation += 1;
      return generation === 1 ? duplicate : fixtureImage('blue');
    },
  });

  const dimensions = execFileSync('identify', ['-format', '%wx%h', '-'], { input: image.buffer, encoding: 'utf8' });
  assert.equal(image.attempt, 2);
  assert.equal(dimensions, '1200x627');
  assert.equal(image.sha256, imageSha256(image.buffer));
  assert.notEqual(image.sha256, expectedDuplicateHash);
  assert.equal(prompts.length, 2);
  assert.notEqual(prompts[0], prompts[1]);
});

test('fails loudly after three provider errors instead of using a fallback image', async () => {
  let calls = 0;
  await assert.rejects(
    generateUniqueImage({
      platform: 'instagram',
      usedHashes: new Set(),
      promptForAttempt: (attempt, nonce) => `Instagram post ${attempt} ${nonce}`,
      generate: async () => {
        calls += 1;
        throw new Error('simulated provider outage');
      },
    }),
    /failed for instagram after 3 attempts: simulated provider outage/
  );
  assert.equal(calls, 3);
});

test('defines the requested export dimensions for all three platforms', () => {
  assert.deepEqual(
    Object.fromEntries(Object.entries(SOCIAL_IMAGE_SPECS).map(([platform, spec]) => [platform, [spec.width, spec.height]])),
    {
      linkedin: [1200, 627],
      instagram: [1080, 1350],
      facebook: [1200, 630],
    }
  );
});

test('resizes generated image bytes to every exact platform canvas', () => {
  const source = fixtureImage('teal');
  for (const [platform, spec] of Object.entries(SOCIAL_IMAGE_SPECS)) {
    const output = resizeImageToPlatform(source, platform);
    const dimensions = execFileSync('identify', ['-format', '%wx%h', '-'], { input: output, encoding: 'utf8' });
    assert.equal(dimensions, `${spec.width}x${spec.height}`);
  }
});

test('turns publish failures into logged statuses so drafts remain usable', async () => {
  const messages = [];
  const result = await attemptSocialPublish({
    platform: 'instagram',
    postNumber: 2,
    publish: async () => ({ status: 'failed', reason: 'Graph API unavailable' }),
    log: (message) => messages.push(message),
  });

  assert.deepEqual(result, { status: 'failed', reason: 'Graph API unavailable' });
  assert.match(messages[0], /draft is retained for manual posting/);
});

test('contains unexpected publisher exceptions and allows the run to continue', async () => {
  const messages = [];
  const result = await attemptSocialPublish({
    platform: 'linkedin',
    postNumber: 1,
    publish: async () => {
      throw new Error('simulated publish outage');
    },
    log: (message) => messages.push(message),
  });

  assert.deepEqual(result, { status: 'failed', reason: 'simulated publish outage' });
  assert.match(messages[0], /draft is retained for manual posting/);
});
