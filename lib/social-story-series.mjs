import { postsAreDistinct } from './social-content.mjs';

export const EPISODES_PER_STORY = 6;

export function createEmptyStoryState() {
  return { version: 1, currentSeries: null, completedSeries: [] };
}

function allEpisodes(state) {
  return [
    ...(state.completedSeries || []).flatMap((series) => series.episodes || []),
    ...(state.currentSeries?.episodes || []),
  ];
}

export function getNextStoryContext(state = createEmptyStoryState()) {
  const episodes = allEpisodes(state);
  if (state.currentSeries) {
    return {
      series: state.currentSeries,
      episodeNumber: state.currentSeries.nextEpisodeNumber,
      episodeCount: state.currentSeries.episodeCount,
      previousEpisodes: state.currentSeries.episodes,
      recentScripts: episodes.slice(-12).map((episode) => episode.voiceoverScript),
    };
  }

  return {
    series: null,
    episodeNumber: 1,
    episodeCount: EPISODES_PER_STORY,
    seriesNumber: (state.completedSeries || []).length + 1,
    previousEpisodes: [],
    recentScripts: episodes.slice(-12).map((episode) => episode.voiceoverScript),
    recentSeries: (state.completedSeries || []).slice(-4).map(({ title, premise }) => ({ title, premise })),
  };
}

export function recordStoryEpisode(state, {
  storyboard,
  episodeNumber,
  date,
  pillar,
  sceneImages = [],
  videoResults,
}) {
  const next = state || createEmptyStoryState();
  if (episodeNumber < 1 || episodeNumber > EPISODES_PER_STORY) {
    throw new Error(`Story episode number must be between 1 and ${EPISODES_PER_STORY}.`);
  }
  if (!Array.isArray(storyboard?.acts) || storyboard.acts.length !== 6) {
    throw new Error('A complete six-act storyboard is required to save a story episode.');
  }
  const audioSource = videoResults?.['reels-9x16']?.audio;
  if (!videoResults?.['reels-9x16']?.generated || !audioSource || audioSource === 'none') {
    throw new Error('A generated Reels video with an audio track is required to save a story episode.');
  }

  const recentScripts = allEpisodes(next).map((episode) => episode.voiceoverScript);
  if (!postsAreDistinct([storyboard.voiceoverScript], recentScripts)) {
    throw new Error('This voiceover is too similar to a previous episode; the story was not advanced.');
  }

  let series = next.currentSeries;
  if (!series) {
    if (episodeNumber !== 1) {
      throw new Error('A new story must begin with episode 1.');
    }
    if (!storyboard.seriesTitle || !storyboard.premise || !storyboard.protagonist || !storyboard.engineer) {
      throw new Error('A new story requires a title, premise, protagonist, and engineer.');
    }
    const seriesNumber = (next.completedSeries || []).length + 1;
    series = {
      id: `series-${String(seriesNumber).padStart(4, '0')}`,
      title: storyboard.seriesTitle,
      premise: storyboard.premise,
      protagonist: storyboard.protagonist,
      engineer: storyboard.engineer,
      episodeCount: EPISODES_PER_STORY,
      nextEpisodeNumber: 1,
      status: 'active',
      episodes: [],
    };
    next.currentSeries = series;
  }

  if (series.nextEpisodeNumber !== episodeNumber) {
    throw new Error(`Expected story episode ${series.nextEpisodeNumber}, received ${episodeNumber}.`);
  }

  series.episodes.push({
    episodeNumber,
    title: storyboard.episodeTitle,
    summary: storyboard.episodeSummary,
    endingHook: storyboard.endingHook,
    pillar,
    date,
    voiceoverScript: storyboard.voiceoverScript,
    acts: storyboard.acts,
    sceneImages,
    videoResults,
  });
  series.nextEpisodeNumber += 1;

  if (episodeNumber === series.episodeCount) {
    series.status = 'completed';
    series.completedAt = date;
    next.completedSeries = [...(next.completedSeries || []), series];
    next.currentSeries = null;
  }

  return next;
}
