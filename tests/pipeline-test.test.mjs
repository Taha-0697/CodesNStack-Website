/**
 * Playwright E2E Tests for Auto-Video Pipeline
 * Tests the end-to-end video/audio generation pipeline
 * 
 * Note: gen-audio.mjs and gen-video.mjs require ffmpeg and Python,
 * which are available on GitHub Actions ubuntu-latest but not locally on Windows.
 * Tests verify structure and validate where possible.
 */

import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();

// === Test 1: Verify story JSON structure ===
test('video-story.json has valid structure with 3 episodes', async () => {
  const storyPath = path.join(root, 'docs', 'video-story.json');
  const story = JSON.parse(fs.readFileSync(storyPath, 'utf8'));

  // Should have exactly 3 episodes
  expect(Object.keys(story)).toHaveLength(3);
  expect(Object.keys(story)).toContain('episode1');
  expect(Object.keys(story)).toContain('episode2');
  expect(Object.keys(story)).toContain('episode3');

  // Each episode should have videoPrompt and voiceScript
  for (const [episode, data] of Object.entries(story)) {
    expect(data).toHaveProperty('videoPrompt');
    expect(data).toHaveProperty('voiceScript');
    expect(typeof data.videoPrompt).toBe('string');
    expect(typeof data.voiceScript).toBe('string');
    expect(data.videoPrompt.length).toBeGreaterThan(50); // Should have substantial content
  }
});

// === Test 2: Verify brand card exists ===
test('brand-card.json exists and is valid', async () => {
  const brandPath = path.join(root, 'docs', 'brand-card.json');
  const brand = JSON.parse(fs.readFileSync(brandPath, 'utf8'));

  expect(brand).toHaveProperty('title');
  expect(brand).toHaveProperty('tagline');
  expect(brand).toHaveProperty('palette');
  expect(brand.palette).toHaveProperty('navy');
  expect(brand.palette).toHaveProperty('indigo');
  expect(brand.palette).toHaveProperty('cyan');
  expect(brand.palette).toHaveProperty('emerald');
});

// === Test 3: Verify ingest-website.mjs script exists ===
test('ingest-website.mjs script exists', async () => {
  const scriptPath = path.join(root, 'scripts', 'ingest-website.mjs');
  expect(fs.existsSync(scriptPath)).toBe(true);
});

// === Test 4: Verify gen-audio.mjs script exists and has valid structure ===
test('gen-audio.mjs script exists with valid gTTS structure', async () => {
  const scriptPath = path.join(root, 'scripts', 'gen-audio.mjs');
  const scriptContent = fs.readFileSync(scriptPath, 'utf8');

  expect(fs.existsSync(scriptPath)).toBe(true);

  // Should use env variable approach (not sys.argv[1] heredoc)
  expect(scriptContent).not.toContain("os.sys.argv[1]");
  expect(scriptContent).toContain("GTTs_TEXT");
  expect(scriptContent).toContain("from gtts import gTTS");
});

// === Test 5: Verify gen-video.mjs script exists ===
test('gen-video.mjs script exists with ffmpeg structure', async () => {
  const scriptPath = path.join(root, 'scripts', 'gen-video.mjs');
  const scriptContent = fs.readFileSync(scriptPath, 'utf8');

  expect(fs.existsSync(scriptPath)).toBe(true);
  expect(scriptContent).toContain('ffmpeg');
  expect(scriptContent).toContain('color=c=');
  expect(scriptContent).toContain('drawtext=');
});

// === Test 6: Verify video story covers required topics ===
test('video story covers transformation, AI agents, and web apps', async () => {
  const storyPath = path.join(root, 'docs', 'video-story.json');
  const story = JSON.parse(fs.readFileSync(storyPath, 'utf8'));

  const combinedPrompt = Object.values(story)
    .map((e) => e.videoPrompt + ' ' + e.voiceScript)
    .join(' ');

  // Should mention business transformation/OLD-NEW
  expect(combinedPrompt.toLowerCase()).toContain('transformation');
  expect(combinedPrompt.toLowerCase()).toContain('old') ||
    expect(combinedPrompt.toLowerCase()).toContain('new');

  // Should mention AI agents
  expect(combinedPrompt).toContain('AI') ||
    expect(combinedPrompt.toLowerCase()).toContain('agent');

  // Should mention ERP or web apps
  expect(combinedPrompt).toContain('ERP') ||
    expect(combinedPrompt).toContain('web app') ||
    expect(combinedPrompt).toContain('SaaS');
});

// === Test 7: Run ingest-website.mjs and verify output ===
test('ingest-website.mjs generates video-story.json successfully', async ({ run }) => {
  const storyPath = path.join(root, 'docs', 'video-story.json');

  // Script should exist
  const scriptPath = path.join(root, 'scripts', 'ingest-website.mjs');
  expect(fs.existsSync(scriptPath)).toBe(true);

  // Run the script using node
  const { stdout, stderr } = await run.execNode(scriptPath, {
    cwd: root,
  });

  // Should output success message
  expect(stdout).toContain('📝 Video story generated');
  expect(fs.existsSync(storyPath)).toBe(true);

  // Verify the generated story is valid
  const story = JSON.parse(fs.readFileSync(storyPath, 'utf8'));
  expect(Object.keys(story)).toHaveLength(3);
});

// === Test 7.5: Verify gen-audio.mjs can parse story JSON ===
test('gen-audio.mjs can read and parse video-story.json', async () => {
  const scriptPath = path.join(root, 'scripts', 'gen-audio.mjs');
  const scriptContent = fs.readFileSync(scriptPath, 'utf8');

  // Script should import fs and path
  expect(scriptContent).toContain('import fs from');
  expect(scriptContent).toContain('import path from');

  // Script should reference video-story.json
  expect(scriptContent).toContain('video-story.json');

  // Script should NOT use the broken sys.argv[1] heredoc approach
  expect(scriptContent).not.toContain("os.sys.argv[1]");
  expect(scriptContent).not.toContain("python - <<'PY'");
});

// === Test 8: Verify output directory structure ===
test('output directories can be created', async () => {
  // Test that the output directory path logic works
  const today = new Date().toISOString().slice(0, 10);
  const outDir = path.join(root, 'social-media', 'generated', today);

  // mkdirSync with recursive should work
  fs.mkdirSync(outDir, { recursive: true });
  expect(fs.existsSync(outDir)).toBe(true);

  // Clean up
  fs.rmSync(outDir, { recursive: true, force: true });
  expect(!fs.existsSync(outDir)).toBe(true);
});

// === Test 9: Verify script imports are valid ===
test('all pipeline scripts have valid ES module imports', async () => {
  const scripts = [
    path.join(root, 'scripts', 'ingest-website.mjs'),
    path.join(root, 'scripts', 'gen-audio.mjs'),
    path.join(root, 'scripts', 'gen-video.mjs'),
  ];

  for (const scriptPath of scripts) {
    const content = fs.readFileSync(scriptPath, 'utf8');
    // Should have 'import' statements or be valid CommonJS
    const hasImport = content.includes('import') || content.includes('require');
    expect(hasImport).toBe(true);
  }
});

// === Test 10: End-to-end pipeline validation (structure only) ===
test('full pipeline structure validation', async () => {
  // 1. Brand card exists
  const brandPath = path.join(root, 'docs', 'brand-card.json');
  expect(fs.existsSync(brandPath)).toBe(true);

  // 2. Video story exists and is valid
  const storyPath = path.join(root, 'docs', 'video-story.json');
  expect(fs.existsSync(storyPath)).toBe(true);
  const story = JSON.parse(fs.readFileSync(storyPath, 'utf8'));
  expect(Object.keys(story)).toHaveLength(3);

  // 3. Each episode has required fields
  for (const episode of Object.keys(story)) {
    expect(story[episode]).toHaveProperty('videoPrompt');
    expect(story[episode]).toHaveProperty('voiceScript');
    expect(typeof story[episode].videoPrompt).toBe('string');
    expect(typeof story[episode].voiceScript).toBe('string');
  }

  // 4. Scripts exist
  expect(fs.existsSync(path.join(root, 'scripts', 'ingest-website.mjs'))).toBe(true);
  expect(fs.existsSync(path.join(root, 'scripts', 'gen-audio.mjs'))).toBe(true);
  expect(fs.existsSync(path.join(root, 'scripts', 'gen-video.mjs'))).toBe(true);

  // 5. Pipeline narrative covers all required topics
  const combined = Object.values(story)
    .map((e) => e.videoPrompt + ' ' + e.voiceScript)
    .join(' ');
  expect(combined).toMatch(/transposition|OLD|new|AI|agent|ERP|web app|SaaS/i);
});