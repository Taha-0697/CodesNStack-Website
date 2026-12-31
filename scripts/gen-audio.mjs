import { execSync } from 'child_process';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import tmp from 'tmp';

// Input story JSON
const storyPath = path.join('docs', 'video-story.json');
const story = JSON.parse(fs.readFileSync(storyPath, 'utf8'));

const outDir = path.join('social-media', 'generated', new Date().toISOString().slice(0,10));
fs.mkdirSync(outDir, { recursive: true });

// Create a temporary Python script file to avoid env variable and heredoc issues
for (const [episode, data] of Object.entries(story)) {
  const wavPath = path.join(outDir, `${episode}.wav`);
  const mp3Path = path.join(outDir, `${episode}.mp3`);
  const script = data.voiceScript;

  // Write a temporary Python script that uses the text directly
  const tmpFile = tmp.fileSync({ postfix: '.py', delete: true });
  fs.writeFileSync(tmpFile.fd, `
import sys
from gtts import gTTS

# Read text from stdin or command line
if len(sys.argv) > 1:
    text = sys.argv[1]
else:
    text = sys.stdin.read().strip()

tts = gTTS(text=text, lang='en')
tts.save('${mp3Path}')
print(f'🔊 Audio generated: {mp3Path}')
`);
  
  // Run the temporary Python script with the voice script as argument
  const pythonCmd = `python3 "${tmpFile.name}" "${script.replace(/'/g, '\\\\'")}"`;
  try {
    execSync(pythonCmd, { maxBuffer: 10 * 1024 * 1024 });
    console.log(`🔊 Audio generated: ${mp3Path}`);
  } catch (err) {
    console.warn(`⚠️ Audio generation failed for ${episode}, trying alternative method:`, err.message || err);
    // Fallback: try with environment variable approach
    try {
      const envCmd = `python3 -c "import sys; from gtts import gTTS; text = sys.argv[1]; tts = gTTS(text=text, lang='en'); tts.save('${mp3Path}')"`;
      execSync(envCmd, { maxBuffer: 10 * 1024 * 1024 });
      console.log(`🔊 Audio generated (fallback): ${mp3Path}`);
    } catch (err2) {
      console.error(`❌ Audio generation failed for ${episode}:`, err2.message || err2);
    }
  }

  // Clean up temp file
  try {
    fs.unlinkSync(tmpFile.name);
  } catch (e) {
    // Ignore cleanup errors
  }

  // Convert mp3 to wav for ffmpeg compatibility (optional)
  try {
    const wavCmd = `ffmpeg -y -i "${mp3Path}" -vn -acodec pcm_s16le -ar 16000 -ac 1 "${wavPath}"`;
    execSync(wavCmd, { maxBuffer: 10 * 1024 * 1024 });
    console.log(`🔊 Converted to wav: ${wavPath}`);
  } catch (err) {
    console.warn(`⚠️ WAV conversion failed for ${episode}:`, err.message || err);
  }
}

console.log('✅ All audio files ready');