import React from 'react';
import { Composition } from 'remotion';
import { StoryEpisode, StoryEpisodeProps } from './StoryEpisode';
import { STORY_EPISODES } from '../lib/video-episodes.mjs';

export const RemotionRoot: React.FC = () => {
  return (
    <>
      {STORY_EPISODES.map((ep) => {
        const id = `CodesNStack-Ep${ep.episode}`;
        const props: StoryEpisodeProps = {
          episode: ep.episode,
          arc: ep.arc,
          title: ep.title,
          hook: ep.scenes[0]?.headline || ep.title,
          scenes: ep.scenes.map((s) => ({
            label: s.badge,
            speaker: s.cast === 'architect' || s.cast === 'winner' ? 'architect' : 'owner',
            headline: s.headline,
            line: s.speech,
            uiTag: s.kicker,
          })),
        };
        return (
          <Composition
            key={id}
            id={id}
            component={StoryEpisode}
            durationInFrames={750}
            fps={25}
            width={1080}
            height={1080}
            defaultProps={props}
          />
        );
      })}
    </>
  );
};
