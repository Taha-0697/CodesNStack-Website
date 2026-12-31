import assert from 'node:assert/strict';
import test from 'node:test';
import { buildFallbackStoryboard } from '../lib/ai-video-director.mjs';
import { postsAreDistinct } from '../lib/social-content.mjs';
import {
  createEmptyStoryState,
  getNextStoryContext,
  recordStoryEpisode,
} from '../lib/social-story-series.mjs';

const generatedReel = {
  'reels-9x16': { generated: true, audio: 'edge-tts:en-US-AndrewNeural', durationSeconds: 24 },
};

function makeEpisode(number, script = `Episode ${number} introduces a distinct operational change and a careful team review.`) {
  return {
    episodeNumber: number,
    storyboard: {
      seriesTitle: 'A Careful Integration',
      premise: 'A shop team improves one order workflow at a time.',
      protagonist: { name: 'Maya', role: 'shop owner' },
      engineer: { name: 'Alex', role: 'software engineer' },
      episodeTitle: `Episode ${number}`,
      episodeSummary: script,
      endingHook: 'The team agrees on a measured next step.',
      voiceoverScript: script,
      acts: Array.from({ length: 6 }, (_, index) => ({ subtitle: `Act ${index + 1}` })),
    },
  };
}

test('fallback stories have six distinct, short narrated episodes with recurring characters', () => {
  const episodes = [];
  let series = null;
  for (let episodeNumber = 1; episodeNumber <= 6; episodeNumber += 1) {
    const episode = buildFallbackStoryboard('Odoo inventory sync', 'Custom ERP', {
      episodeNumber,
      seriesNumber: 1,
      series,
    });
    episodes.push(episode);
    if (episodeNumber === 1) {
      series = {
        title: episode.seriesTitle,
        premise: episode.premise,
        protagonist: episode.protagonist,
        engineer: episode.engineer,
      };
    }
  }
  const wordCount = (script) => script.match(/\b[\w’'-]+\b/g)?.length || 0;

  assert.ok(episodes.every((episode) => episode.acts.length === 6));
  assert.ok(episodes.every((episode) => wordCount(episode.voiceoverScript) >= 48 && wordCount(episode.voiceoverScript) <= 58));
  assert.ok(postsAreDistinct(episodes.map((episode) => episode.voiceoverScript)));
  assert.ok(episodes.every((episode) => episode.protagonist.name === episodes[0].protagonist.name));
  assert.ok(episodes.every((episode) => episode.engineer.name === episodes[0].engineer.name));
  assert.match(episodes[0].voiceoverScript, /unusual orders still go to a person/i);
});

test('story state advances episode by episode, completes the arc, then starts a new one', () => {
  const scripts = [
    'Maya checks inventory discrepancies while Alex maps online orders and warehouse records.',
    'Alex traces cancellation notifications through payment processing and staff review queues.',
    'Maya approves a staged design that isolates customer accounts from reporting data.',
    'The engineer builds retry handling and logs each integration event for operations.',
    'The team tests duplicate callbacks, expired permissions, and delayed supplier updates.',
    'Maya reviews reconciled results before staff schedule a reversible production rollout.',
  ];
  let state = createEmptyStoryState();
  for (let episodeNumber = 1; episodeNumber <= 6; episodeNumber += 1) {
    const context = getNextStoryContext(state);
    assert.equal(context.episodeNumber, episodeNumber);
    state = recordStoryEpisode(state, {
      ...makeEpisode(episodeNumber, scripts[episodeNumber - 1]),
      date: `2026-12-${String(episodeNumber).padStart(2, '0')}`,
      pillar: 'Custom ERP integrations',
      videoResults: generatedReel,
    });
  }

  assert.equal(state.currentSeries, null);
  assert.equal(state.completedSeries.length, 1);
  const next = getNextStoryContext(state);
  assert.equal(next.episodeNumber, 1);
  assert.equal(next.seriesNumber, 2);
});

test('story state refuses duplicate narration and does not advance', () => {
  const firstEpisode = makeEpisode(1, 'Maya reviews order handoffs and Alex tests a careful stock update.');
  let state = recordStoryEpisode(createEmptyStoryState(), {
    ...firstEpisode,
    date: '2026-12-31',
    pillar: 'Custom ERP integrations',
    videoResults: generatedReel,
  });

  assert.throws(
    () =>
      recordStoryEpisode(state, {
        ...makeEpisode(2, firstEpisode.storyboard.voiceoverScript),
        date: '2027-01-01',
        pillar: 'Custom ERP integrations',
        videoResults: generatedReel,
      }),
    /too similar/
  );
  assert.equal(state.currentSeries.nextEpisodeNumber, 2);
  assert.equal(state.currentSeries.episodes.length, 1);
});

test('story state only advances after a narrated primary Reel is generated', () => {
  assert.throws(
    () =>
      recordStoryEpisode(createEmptyStoryState(), {
        ...makeEpisode(1),
        date: '2026-12-31',
        pillar: 'Custom ERP integrations',
        videoResults: { 'reels-9x16': { generated: true, audio: 'none' } },
      }),
    /audio track is required/
  );
});
