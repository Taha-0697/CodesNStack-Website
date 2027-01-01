import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

function hasGeneratedVideos() {
  const dir = path.join(process.cwd(), 'social-media', 'videos');
  if (!fs.existsSync(dir)) return false;
  let found = false;
  const walk = (cur) => {
    for (const entry of fs.readdirSync(cur, { withFileTypes: true })) {
      const full = path.join(cur, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (entry.name === 'story-video-report.json') found = true;
    }
  };
  walk(dir);
  return found;
}

test.describe('Video QA Agent — Pixel-Perfect & Audio/Sync Checks', () => {
  test('validates latest generated 1:1 MP4 episodes, full movie, codecs, audio, and SRT captions', async () => {
    test.skip(!hasGeneratedVideos(), 'No generated story videos found under social-media/videos/ in this environment.');
    const output = execFileSync('node', ['scripts/test-videos.mjs'], {
      cwd: process.cwd(),
      encoding: 'utf8',
    });
    expect(output).toContain('[video-qa-agent] PASS');
  });
});
