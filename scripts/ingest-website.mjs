import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const docsDir = path.join(root, 'docs');
const brandPath = path.join(docsDir, 'brand-card.json');

// Ensure docs directory exists
fs.mkdirSync(docsDir, { recursive: true });

// Load brand card if available
let brand = {};
if (fs.existsSync(brandPath)) {
  brand = JSON.parse(fs.readFileSync(brandPath, 'utf8'));
} else {
  // Default brand fallback
  brand = {
    title: 'CodesNStack',
    description: 'Software services and freelancing platform',
    keywords: 'software, services, freelancing, web, mobile, AI, automation',
    tagline: 'SOFTWARE SERVICES',
    website: 'https://codesnstack.com',
    palette: {
      navy: '#060913',
      indigo: '#4F46E5',
      cyan: '#06B6D4',
      emerald: '#10B981',
    },
  };
}

// **ENHANCED: Comprehensive video story covering ALL SaaS transformation elements**
const episodes = {
  episode1: {
    videoPrompt: `Vertical 9:16 cinematic video: dark navy background ${brand.palette.navy}, transitional scene showing OLD business: cluttered desk, paperwork, isolated computer screens, manual processes. Transition effect: glowing energy beam splits the frame. NEW business: on the other side, sleek modern workspace, holographic dashboards, connected IoT devices, AI automation symbols floating in air. Color contrast: navy left, indigo #4F46E5 and cyan #06B6D4 tech accents right. No text, motion-only storytelling of digital transformation.`,
    voiceScript: `Chapter 1: Every business starts somewhere. But today's outdated processes don't have to define tomorrow. We see a traditional office—piles of paperwork, disconnected systems, manual repetition. The moment of change. A digital transformation awakening. CodesNStack exists to bridge the gap between where you are and where you could be.`,
  },
  episode2: {
    videoPrompt: `Vertical 9:16 cinematic video: dark navy background ${brand.palette.navy}, left side: AI agent interface with conversational chat bubbles, knowledge base retrieval visualizations, data flowing into intelligent automation layer. Right side: ERP dashboard display - inventory graphs, financial KPIs, supply chain metrics, real-time business analytics. Center: connecting line showing AI agents integrating with ERP data. Subtle particle effects representing data flow. Indigo #4F46E5 and emerald #10B981 accents. Professional, trustworthy, tech-forward visual style.`,
    voiceScript: `Chapter 2: Intelligent AI agents don't just chat—they connect. Imagine a customer query instantly accessing your ERP inventory, checking real-time stock, processing orders, and updating financial records—all through natural conversation. CodesNStack integrates LLM intelligence with your existing business systems. No more context switching. No more data silos. Just seamless automation from conversation to execution.`,
  },
  episode3: {
    videoPrompt: `Vertical 9:16 cinematic video: dark navy background ${brand.palette.navy}, center stage: smartphone and web app interface showing modern SaaS application—clean dashboard, user analytics, subscription management. Left: legacy system comparison, outdated clunky interface fading. Right: glowing futuristic UI with fluid animations, touch gestures, real-time data updates. Cyan #06B6D4 and emerald #10B981 highlight pulses on active elements. Smooth camera movement from left (old) to right (new). No text, pure visual narrative of modern software experience.`,
    voiceScript: `Chapter 3: Your business deserves a digital experience that feels as modern as your ambitions. From custom web applications that streamline operations to mobile-first experiences your customers love—we build the digital interfaces that power growth. Scalable. Secure. Built to transform. CodesNStack doesn't just write code—we build the future of your business.`,
  },
};

const videoStoryPath = path.join(docsDir, 'video-story.json');
fs.writeFileSync(videoStoryPath, JSON.stringify(episodes, null, 2), 'utf8');
console.log(`📝 Enhanced video story generated: ${videoStoryPath}`);

console.log(`🏷️ Brand: ${brand.title} | ${brand.tagline}`);
console.log(`🌐 Website: ${brand.website}`);
console.log(`\n📋 Story coverage:`);
console.log(`   Episode 1: Business transformation (OLD → NEW)`);
console.log(`   Episode 2: AI agents + ERP integration`);
console.log(`   Episode 3: Modern web apps & digital experience`);