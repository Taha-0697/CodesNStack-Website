import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const repoRoot = fileURLToPath(new URL('..', import.meta.url));
const scriptPath = path.join(repoRoot, 'scripts/social-daily.mjs');
const mockPath = path.join(repoRoot, 'tests/mock-social-api.mjs');

function findFiles(directory, pattern) {
  if (!fs.existsSync(directory)) return [];
  return fs.readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const entryPath = path.join(directory, entry.name);
    return entry.isDirectory()
      ? findFiles(entryPath, pattern)
      : pattern.test(entry.name) ? [entryPath] : [];
  });
}

test('preserves all manual drafts when image API credits are exhausted', () => {
  const temporaryRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'social-daily-partial-'));
  try {
    const mockBin = path.join(temporaryRoot, 'mock-bin');
    const requestLog = path.join(temporaryRoot, 'requests.log');
    fs.mkdirSync(mockBin);
    fs.writeFileSync(path.join(mockBin, 'convert'), '#!/bin/sh\nexit 0\n', { mode: 0o755 });

    const result = spawnSync(
      process.execPath,
      ['--import', mockPath, scriptPath],
      {
        cwd: temporaryRoot,
        encoding: 'utf8',
        env: {
          ...process.env,
          OPENAI_API_KEY: 'test-image-key',
          OPENROUTER_API_KEY: 'test-copy-key',
          SOCIAL_AUTO_PUBLISH: 'true',
          SOCIAL_DRY_RUN: 'false',
          SOCIAL_MOCK_REQUEST_LOG: requestLog,
          LINKEDIN_ACCESS_TOKEN: 'test-linkedin-token',
          LINKEDIN_ORG_URN: 'urn:li:organization:1234',
          FACEBOOK_PAGE_ID: 'test-facebook-page',
          FACEBOOK_PAGE_ACCESS_TOKEN: 'test-facebook-token',
          INSTAGRAM_BUSINESS_ACCOUNT_ID: 'test-instagram-account',
          INSTAGRAM_ACCESS_TOKEN: 'test-instagram-token',
          SOCIAL_DEFAULT_IMAGE_URL: 'https://images.example.test/post-1.jpg',
          SOCIAL_DEFAULT_IMAGE_URL_2: 'https://images.example.test/post-2.jpg',
          WHATSAPP_ACCESS_TOKEN: '',
          WHATSAPP_PHONE_NUMBER_ID: '',
          WHATSAPP_ADMIN_NUMBER: '',
          PATH: `${mockBin}${path.delimiter}${process.env.PATH}`,
        },
      }
    );

    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /You have no credits remaining/);
    const outboundRequests = fs.readFileSync(requestLog, 'utf8');
    assert.doesNotMatch(outboundRequests, /api\.linkedin\.com|graph\.facebook\.com/);
    const drafts = findFiles(path.join(temporaryRoot, 'social-media'), /^post-.*\.json$/);
    assert.equal(drafts.length, 6);
    for (const draftPath of drafts) {
      const draft = JSON.parse(fs.readFileSync(draftPath, 'utf8'));
      assert.equal(draft.image, null);
      assert.equal(draft.imageSource, 'pending');
      assert.ok(draft.caption);
      assert.ok(draft.imagePrompt.includes(draft.hook));
    }
    assert.ok(fs.existsSync(path.join(temporaryRoot, 'docs', 'social-daily-posts.json')));
    assert.equal(findFiles(path.join(temporaryRoot, 'social-media'), /\.jpg$/).length, 0);
  } finally {
    fs.rmSync(temporaryRoot, { recursive: true, force: true });
  }
});

test('writes a failure report when every copy provider is unavailable', () => {
  const temporaryRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'social-daily-providers-'));
  try {
    const mockBin = path.join(temporaryRoot, 'mock-bin');
    fs.mkdirSync(mockBin);
    fs.writeFileSync(path.join(mockBin, 'convert'), '#!/bin/sh\nexit 0\n', { mode: 0o755 });

    const result = spawnSync(
      process.execPath,
      ['--import', mockPath, scriptPath],
      {
        cwd: temporaryRoot,
        encoding: 'utf8',
        env: {
          ...process.env,
          OPENAI_API_KEY: 'test-image-key',
          OPENROUTER_API_KEY: 'test-copy-key',
          GEMINI_API_KEY: 'test-gemini-key',
          SOCIAL_MOCK_TEXT_FAILURE: 'true',
          PATH: `${mockBin}${path.delimiter}${process.env.PATH}`,
        },
      }
    );

    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /OpenAI: HTTP 503; OpenRouter: HTTP 503; Gemini: HTTP 503/);
    const failure = JSON.parse(fs.readFileSync(path.join(temporaryRoot, 'docs', 'social-daily-posts.json'), 'utf8'));
    assert.equal(failure.status, 'generation_failed');
    assert.match(failure.note, /No captions were generated/);
    assert.equal(findFiles(path.join(temporaryRoot, 'social-media'), /^post-.*\.json$/).length, 0);
    assert.equal(findFiles(path.join(temporaryRoot, 'docs', 'social-daily-posts'), /\.json$/).length, 1);
  } finally {
    fs.rmSync(temporaryRoot, { recursive: true, force: true });
  }
});

test('free mode saves six manual-image drafts without paid APIs or publishing', () => {
  const temporaryRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'social-daily-free-'));
  try {
    const requestLog = path.join(temporaryRoot, 'requests.log');
    const result = spawnSync(
      process.execPath,
      ['--import', mockPath, scriptPath],
      {
        cwd: temporaryRoot,
        encoding: 'utf8',
        env: {
          ...process.env,
          OPENAI_API_KEY: '',
          OPENROUTER_API_KEY: 'test-copy-key',
          GEMINI_API_KEY: 'test-gemini-key',
          SOCIAL_FREE_MODE: 'false',
          SOCIAL_AUTO_PUBLISH: 'true',
          SOCIAL_MOCK_REQUEST_LOG: requestLog,
          LINKEDIN_ACCESS_TOKEN: 'test-linkedin-token',
          LINKEDIN_ORG_URN: 'urn:li:organization:1234',
          FACEBOOK_PAGE_ID: 'test-facebook-page',
          FACEBOOK_PAGE_ACCESS_TOKEN: 'test-facebook-token',
          INSTAGRAM_BUSINESS_ACCOUNT_ID: 'test-instagram-account',
          INSTAGRAM_ACCESS_TOKEN: 'test-instagram-token',
          WHATSAPP_ACCESS_TOKEN: 'test-whatsapp-token',
          WHATSAPP_PHONE_NUMBER_ID: 'test-whatsapp-id',
          WHATSAPP_ADMIN_NUMBER: '96874198879',
        },
      }
    );

    assert.equal(result.status, 0, result.stderr);
    const outboundRequests = fs.readFileSync(requestLog, 'utf8');
    assert.match(outboundRequests, /openrouter\/free/);
    assert.match(outboundRequests, /"response_format":\{"type":"json_object"\}/);
    assert.doesNotMatch(outboundRequests, /api\.openai\.com|generativelanguage\.googleapis\.com|api\.linkedin\.com|graph\.facebook\.com/);
    const drafts = findFiles(path.join(temporaryRoot, 'social-media'), /^post-.*\.json$/);
    assert.equal(drafts.length, 6);
    for (const draftPath of drafts) {
      const draft = JSON.parse(fs.readFileSync(draftPath, 'utf8'));
      assert.equal(draft.status, 'manual_review');
      assert.equal(draft.image, null);
      assert.equal(draft.imageSource, 'manual_required');
      assert.equal(draft.mediaResult.source, 'manual');
      assert.ok(draft.caption);
      assert.ok(draft.imagePrompt.includes(draft.hook));
    }
    assert.equal(findFiles(path.join(temporaryRoot, 'social-media'), /\.jpg$/).length, 0);
    const campaign = JSON.parse(fs.readFileSync(path.join(temporaryRoot, 'docs', 'social-daily-posts.json'), 'utf8'));
    assert.equal(campaign.mediaResults.linkedin[0].source, 'manual');
    assert.equal(campaign.publishResults.facebook[0].status, 'manual_review');
  } finally {
    fs.rmSync(temporaryRoot, { recursive: true, force: true });
  }
});
