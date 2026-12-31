import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { buildFallbackStoryboard } from '../lib/ai-video-director.mjs';
import { generateStorySceneImages } from '../lib/story-scene-images.mjs';

test('NVIDIA image requests use the configured key and never fall through to paid providers', async (t) => {
  const previousEnvironment = {
    NVIDIA_API_KEY: process.env.NVIDIA_API_KEY,
    NVDIA_API_KEY: process.env.NVDIA_API_KEY,
    GEMINI_API_KEY: process.env.GEMINI_API_KEY,
    OPENAI_API_KEY: process.env.OPENAI_API_KEY,
    OPENROUTER_API_KEY: process.env.OPENROUTER_API_KEY,
  };
  process.env.NVIDIA_API_KEY = 'test-nvidia-key';
  delete process.env.NVDIA_API_KEY;
  process.env.GEMINI_API_KEY = 'test-gemini-key';
  delete process.env.OPENAI_API_KEY;
  process.env.OPENROUTER_API_KEY = 'test-openrouter-key';
  t.after(() => {
    for (const [name, value] of Object.entries(previousEnvironment)) {
      if (value === undefined) delete process.env[name];
      else process.env[name] = value;
    }
  });

  let request;
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    request = { url, options };
    return new Response(JSON.stringify({ error: { message: 'quota exhausted' } }), { status: 429 });
  });
  const outputDirectory = fs.mkdtempSync(path.join(os.tmpdir(), 'story-scenes-'));
  t.after(() => fs.rmSync(outputDirectory, { recursive: true, force: true }));

  const storyboard = buildFallbackStoryboard('Odoo inventory sync', 'Custom ERP', {
    episodeNumber: 1,
    seriesNumber: 1,
  });
  await assert.rejects(
    generateStorySceneImages({
      storyboard,
      outputDirectory,
      filePrefix: 'quota-test',
    }),
    /NVIDIA story image request failed: HTTP 429/
  );

  assert.equal(request.url, 'https://ai.api.nvidia.com/v1/genai/black-forest-labs/flux.2-klein-4b');
  assert.equal(request.options.headers.Authorization, 'Bearer test-nvidia-key');
  const { prompt, ...requestBody } = JSON.parse(request.options.body);
  assert.match(prompt, /Photoreal candid/);
  assert.ok(prompt.length <= 800);
  assert.deepEqual(requestBody, {
    width: 768,
    height: 1344,
    steps: 4,
  });
  assert.deepEqual(fs.readdirSync(outputDirectory), []);
});
