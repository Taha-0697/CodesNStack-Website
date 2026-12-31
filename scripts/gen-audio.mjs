import { execSync } from 'child_process';
import fs from 'node:fs';
import path from 'node:path';

// Input story JSON
const storyPath = path.join('docs', 'video-story.json');
const story = JSON.parse(fs.readFileSync(storyPath, 'utf8'));

const outDir = path.join('social-media', 'generated', new Date().toISOString().slice(0,10));
fs.mkdirSync(outDir, { recursive: true });

for (const [episode, data] of Object.entries(story)) {
  const wavPath = path.join(outDir, `${episode}.wav`);
  const mp3Path = path.join(outDir, `${episode}.mp3`);
  const script = data.voiceScript;

  // Use python -m gTTS to generate mp3
  const cmdMp3 = `python - <<'PY'\nfrom gtts import gTTS\nimport sys, os\ntext = os.sys.argv[1]\ntts = gTTS(text=text, lang='en')\ntts.save('${mp3Path}')\nPY`;
  execSync(cmdMp3.replace('${mp3Path}', wavPath).replace('${script}', script.replace(/'/g, "\\'")), { maxBuffer: 10 * 1024 * 1024 });
  console.log(`🔊 Audio generated: ${mp3Path}`);

  // Convert mp3 to wav for ffmpeg compatibility (optional)
  const wavCmd = `ffmpeg -y -i "${mp3Path}" -vn -acodec pcm_s16le -ar 16000 -ac 1 "${wavPath}"`;
  execSync(wavCmd, { maxBuffer: 10 * 1024 * 1024 });
  console.log(`🔊 Converted to wav: ${wavPath}`);
}

console.log('✅ All audio files ready');