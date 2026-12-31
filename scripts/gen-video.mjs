import { execSync } from 'child_process';
import fs from 'node:fs';
import path from 'node:path';

const storyPath = path.join('docs', 'video-story.json');
const story = JSON.parse(fs.readFileSync(storyPath, 'utf8'));

const outDir = path.join('social-media', 'generated', new Date().toISOString().slice(0,10));
fs.mkdirSync(outDir, { recursive: true });

const navy = '#060913';
const indigo = '#4F46E5';
const cyan = '#06B6D4';
const emerald = '#10B981';

for (const [episode, data] of Object.entries(story)) {
  const videoOut = path.join(outDir, `${episode}.mp4`);
  const audioIn = path.join('social-media', 'generated', new Date().toISOString().slice(0,10), `${episode}.wav`);
  const finalOut = path.join(outDir, `${episode}_final.mp4`);

  // Create a 1080x1920 solid navy background video (10 seconds)
  const colorFilter = `color=c=0x060913:s=1080x1920:d=10`;
  const ffmpegCmd = `
ffmpeg -y -f lavfi -i "${colorFilter}" \
-vf "drawtext=text:'${episode}':fontsize=48:fontcolor=white:x=(w-text_w)/2:y=(h-text_h)/2,format=yuv420p" \
-c:v libx264 -t 10 -pix_fmt yuv420p "${videoOut}"
`;
  try {
    execSync(ffmpegCmd.trim(), { maxBuffer: 10 * 1024 * 1024 });
    console.log(`🎞️ Video generated: ${videoOut}`);
  } catch (err) {
    console.error(`❌ Video generation failed for ${episode}:`, err.message || err);
    continue; // Skip to next episode if video generation fails
  }

  // Check if audio file exists before muxing
  if (fs.existsSync(audioIn)) {
    try {
      const muxCmd = `ffmpeg -y -i "${videoOut}" -i "${audioIn}" -c copy -map 0:v:0 -map 1:a:0 "${finalOut}"`;
      execSync(muxCmd, { maxBuffer: 10 * 1024 * 1024 });
      console.log(`📹 Final video with audio: ${finalOut}`);
    } catch (err) {
      console.error(`❌ Video mux failed for ${episode}:`, err.message || err);
      // Copy video without audio as fallback
      try {
        fs.copyFileSync(videoOut, finalOut);
        console.log(`📹 Video saved without audio (fallback): ${finalOut}`);
      } catch (err2) {
        console.error(`❌ Fallback save failed for ${episode}:`, err2.message || err2);
      }
    }
  } else {
    // No audio file available - create video without audio
    try {
      fs.copyFileSync(videoOut, finalOut);
      console.log(`📹 Video saved without audio (no audio file): ${finalOut}`);
    } catch (err) {
      console.error(`❌ Fallback save failed for ${episode}:`, err.message || err);
    }
  }
}

console.log('✅ All videos ready');