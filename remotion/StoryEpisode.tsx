import React from 'react';
import { AbsoluteFill, Sequence, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';

export interface StoryScene {
  label: string;
  speaker: 'owner' | 'architect';
  headline: string;
  line: string;
  uiTag: string;
}

export interface StoryEpisodeProps {
  episode: number;
  arc: string;
  title: string;
  hook: string;
  scenes: StoryScene[];
}

const SceneCard: React.FC<{ scene: StoryScene; arc: string }> = ({ scene, arc }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const enter = spring({ frame, fps, config: { damping: 14, stiffness: 120 } });
  const floatY = Math.sin(frame / 9) * 8;
  const mouthOpen = Math.abs(Math.sin(frame / 3)) * 10 + 3;
  const isOwner = scene.speaker === 'owner';

  return (
    <AbsoluteFill
      style={{
        background: 'radial-gradient(circle at 20% 20%, #1e293b 0%, #090d16 70%)',
        color: '#f8fafc',
        fontFamily: 'Inter, system-ui, sans-serif',
        padding: 56,
        justifyContent: 'space-between',
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span
          style={{
            background: 'rgba(14, 165, 233, 0.18)',
            border: '1px solid rgba(56, 189, 248, 0.45)',
            color: '#7dd3fc',
            padding: '10px 20px',
            borderRadius: 999,
            fontSize: 22,
            fontWeight: 700,
          }}
        >
          {arc}
        </span>
        <span style={{ color: '#94a3b8', fontSize: 22, fontWeight: 600 }}>{scene.label}</span>
      </div>

      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 40,
          transform: `translateY(${interpolate(enter, [0, 1], [36, 0])}px)`,
          opacity: enter,
        }}
      >
        <div
          style={{
            width: 320,
            height: 360,
            borderRadius: 32,
            background: isOwner
              ? 'linear-gradient(145deg, #1e293b, #0f172a)'
              : 'linear-gradient(145deg, #0c4a6e, #0f172a)',
            border: '1px solid rgba(148, 163, 184, 0.25)',
            boxShadow: '0 30px 60px rgba(0,0,0,0.55)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            transform: `translateY(${floatY}px)`,
          }}
        >
          <svg viewBox="0 0 220 240" width="240" height="260">
            <ellipse cx="110" cy="218" rx="68" ry="12" fill="rgba(0,0,0,0.35)" />
            <path d="M44 210 C48 158 172 158 176 210 Z" fill={isOwner ? '#334155' : '#0284c7'} />
            <rect x="96" y="136" width="28" height="28" rx="10" fill="#e6b89c" />
            <circle cx="110" cy="96" r="46" fill="#f1c7ad" />
            <path d="M64 88 C68 42 152 42 156 88 C142 64 78 64 64 88 Z" fill="#1e293b" />
            <circle cx="92" cy="92" r="5" fill="#0f172a" />
            <circle cx="128" cy="92" r="5" fill="#0f172a" />
            <ellipse cx="110" cy="118" rx="12" ry={mouthOpen} fill="#7f1d1d" />
          </svg>
        </div>

        <div
          style={{
            flex: 1,
            background: 'rgba(15, 23, 42, 0.85)',
            border: '1px solid rgba(56, 189, 248, 0.35)',
            borderRadius: 28,
            padding: 36,
            boxShadow: '0 28px 55px rgba(2, 132, 199, 0.22)',
          }}
        >
          <div style={{ color: '#38bdf8', fontSize: 20, fontWeight: 700, marginBottom: 12 }}>
            {scene.uiTag}
          </div>
          <div style={{ fontSize: 40, fontWeight: 800, lineHeight: 1.15, marginBottom: 18 }}>
            {scene.headline}
          </div>
          <div style={{ fontSize: 26, color: '#cbd5e1', lineHeight: 1.45 }}>{scene.line}</div>
        </div>
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', color: '#94a3b8', fontSize: 22 }}>
        <span>CodesNStack • Custom ERPs, Web & Mobile Apps, AI Agents</span>
        <span style={{ color: '#38bdf8', fontWeight: 700 }}>codesnstack.com</span>
      </div>
    </AbsoluteFill>
  );
};

export const StoryEpisode: React.FC<StoryEpisodeProps> = ({ arc, scenes }) => {
  const { durationInFrames } = useVideoConfig();
  const perScene = Math.max(1, Math.floor(durationInFrames / Math.max(1, scenes.length)));

  return (
    <AbsoluteFill>
      {scenes.map((scene, idx) => (
        <Sequence key={scene.label} from={idx * perScene} durationInFrames={perScene}>
          <SceneCard scene={scene} arc={arc} />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};
