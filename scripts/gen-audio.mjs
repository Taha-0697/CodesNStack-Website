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

  // Write the text to a temporary file, then have Python read from it
  // This avoids env variable issues and sys.argv[1] heredoc problems
  const tmpTxt = path.join(outDir, `.tmp_${episode}.txt`);
  fs.writeFileSync(tmpTxt, script);

  // Use Python3 -c with the text passed via command substitution approach
  // Read from the temp file using sys.stdin redirection
  const pythonCmd = `python3 -c "import sys; from gtts import gTTS; text = open('${tmpTxt}').read().strip(); tts = gTTS(text=text, lang='en'); tts.save('${mp3Path}'); print(f'🔊 Audio generated: {mp3Path}')"`;
  
  try {
    execSync(pythonCmd, { maxBuffer: 10 * 1024 * 1024 });
    console.log(`🔊 Audio generated: ${mp3Path}`);
  } catch (err) {
    console.error(`❌ Audio generation failed for ${episode}:`, err.message || err);
    continue; // Skip to next episode
  }

  // Clean up temp text file
  try {
    fs.unlinkSync(tmpTxt);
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