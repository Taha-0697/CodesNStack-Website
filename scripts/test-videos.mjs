import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { generateVideoReportPdf } from './generate-video-report-pdf.mjs';

const root = process.cwd();
const videosRoot = path.join(root, 'social-media', 'videos');
const EXPECTED_WIDTH = 1080;
const EXPECTED_HEIGHT = 1080;

function findLatestReport(dir) {
  if (!fs.existsSync(dir)) return '';
  const hits = [];
  const walk = (cur) => {
    for (const entry of fs.readdirSync(cur, { withFileTypes: true })) {
      const full = path.join(cur, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (entry.name === 'story-video-report.json') {
        hits.push({ file: full, mtime: fs.statSync(full).mtimeMs });
      }
    }
  };
  walk(dir);
  hits.sort((a, b) => b.mtime - a.mtime);
  return hits[0]?.file || '';
}

function probeVideo(filePath) {
  const out = execFileSync(
    'ffprobe',
    ['-v', 'error', '-show_format', '-show_streams', '-of', 'json', filePath],
    { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }
  );
  return JSON.parse(out);
}

function validateMp4(relFile, label, expectedDurationSec = null) {
  const absPath = path.join(root, relFile);
  const errors = [];
  if (!fs.existsSync(absPath)) {
    return { label, file: relFile, ok: false, errors: ['File missing'] };
  }
  const sizeBytes = fs.statSync(absPath).size;
  if (sizeBytes < 100_000) errors.push(`File too small (${sizeBytes} bytes)`);

  let meta;
  try {
    meta = probeVideo(absPath);
  } catch (err) {
    return { label, file: relFile, ok: false, errors: [`ffprobe failed: ${err?.message || err}`] };
  }

  const vStream = (meta.streams || []).find((s) => s.codec_type === 'video');
  const aStream = (meta.streams || []).find((s) => s.codec_type === 'audio');
  const duration = Number(meta.format?.duration || 0);

  if (!vStream) errors.push('Missing video stream');
  else {
    if (vStream.codec_name !== 'h264') errors.push(`Video codec ${vStream.codec_name} != h264`);
    if (vStream.pix_fmt !== 'yuv420p') errors.push(`Pixel format ${vStream.pix_fmt} != yuv420p`);
    if (Number(vStream.width) !== EXPECTED_WIDTH || Number(vStream.height) !== EXPECTED_HEIGHT) {
      errors.push(`Resolution ${vStream.width}x${vStream.height} != ${EXPECTED_WIDTH}x${EXPECTED_HEIGHT}`);
    }
  }

  if (!aStream) errors.push('Missing audio stream');
  else if (aStream.codec_name !== 'aac') errors.push(`Audio codec ${aStream.codec_name} != aac`);

  if (!Number.isFinite(duration) || duration < 10) errors.push(`Duration too short (${duration}s)`);
  if (expectedDurationSec && Math.abs(duration - expectedDurationSec) > 4.0) {
    errors.push(`Duration drift: actual ${duration.toFixed(2)}s vs reported ${expectedDurationSec.toFixed(2)}s`);
  }

  return {
    label,
    file: relFile,
    ok: errors.length === 0,
    sizeKB: Math.round(sizeBytes / 1024),
    resolution: vStream ? `${vStream.width}x${vStream.height}` : 'none',
    videoCodec: vStream?.codec_name || 'none',
    pixFmt: vStream?.pix_fmt || 'none',
    audioCodec: aStream?.codec_name || 'none',
    durationSeconds: Number(duration.toFixed(2)),
    errors,
  };
}

function validateSrt(relFile, label) {
  const absPath = path.join(root, relFile);
  if (!fs.existsSync(absPath)) return { label, file: relFile, ok: false, errors: ['SRT missing'] };
  const text = fs.readFileSync(absPath, 'utf8').trim();
  const cues = (text.match(/-->/g) || []).length;
  const ok = text.length > 20 && cues >= 2;
  return { label, file: relFile, ok, cues, errors: ok ? [] : [`Invalid SRT (cues=${cues})`] };
}

function resolveFfprobe() {
  const candidates = [
    process.env.FFPROBE_PATH,
    'ffprobe',
    '/usr/bin/ffprobe',
    '/usr/local/bin/ffprobe',
  ].filter(Boolean);

  for (const bin of candidates) {
    try {
      execFileSync(bin, ['-version'], { stdio: 'ignore' });
      return bin;
    } catch {
      // try next candidate
    }
  }
  return null;
}

const FFPROBE_BIN = resolveFfprobe();

function probeVideo(filePath) {
  if (!FFPROBE_BIN) {
    throw new Error('ffprobe not found on PATH (install ffmpeg via apt-get install -y ffmpeg or set FFPROBE_PATH)');
  }
  const out = execFileSync(
    FFPROBE_BIN,
    ['-v', 'error', '-show_format', '-show_streams', '-of', 'json', filePath],
    { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }
  );
  return JSON.parse(out);
}

const explicitReport = process.argv.find((a) => a.startsWith('--report='))?.split('=')[1];
const reportPath = explicitReport ? path.resolve(explicitReport) : findLatestReport(videosRoot);

if (!reportPath || !fs.existsSync(reportPath)) {
  console.error('[video-qa-agent] No story-video-report.json found under social-media/videos/.');
  process.exit(1);
}

const report = JSON.parse(fs.readFileSync(reportPath, 'utf8'));
const episodes = Array.isArray(report.episodes) ? report.episodes : report.file ? [report] : [];
const videoChecks = episodes.map((ep) => validateMp4(ep.file, `ep${ep.episode}`, ep.durationSeconds));
const srtChecks = episodes.filter((ep) => ep.captions).map((ep) => validateSrt(ep.captions, `ep${ep.episode}.srt`));

if (report.fullVideo?.file) {
  videoChecks.push(validateMp4(report.fullVideo.file, 'full-video', report.fullVideo.durationSeconds));
}

const allChecks = [...videoChecks, ...srtChecks];
const passed = allChecks.every((c) => c.ok);
const qaReport = {
  checkedAt: new Date().toISOString(),
  storyTitle: report.storyTitle || report.title || 'Unknown',
  market: report.market || 'Unknown',
  sourceReport: path.relative(root, reportPath).split(path.sep).join('/'),
  expectedFormat: `${EXPECTED_WIDTH}x${EXPECTED_HEIGHT} h264 yuv420p + aac`,
  passed,
  videos: videoChecks,
  captions: srtChecks,
};

const reportDir = path.dirname(reportPath);
const pdfPath = await generateVideoReportPdf({ reportDir, storyReport: report, qaReport });
console.log(`[video-qa-agent] ${passed ? 'PASS' : 'FAIL'} — ${videoChecks.length} videos, ${srtChecks.length} captions -> ${path.relative(root, pdfPath)}`);

if (!passed) {
  for (const c of allChecks.filter((x) => !x.ok)) {
    console.error(`  [FAIL] ${c.label}: ${c.errors.join('; ')}`);
  }
  process.exit(1);
}
