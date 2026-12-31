import { withCodesNStackAiPersona } from './ai-marketing-persona.mjs';
import { callExpertAi } from './ai-router.mjs';
import { postsAreDistinct } from './social-content.mjs';

const VALID_CAST = ['stressed-owner', 'architect', 'system-workflow', 'winner-team'];
const OWNER_NAMES = ['Maya', 'Sam', 'Nadia', 'Omar', 'Lina', 'Ethan'];
const ENGINEER_NAMES = ['Alex', 'Ravi', 'Noor', 'Zara', 'Leo', 'Aisha'];

export function buildFallbackStoryboard(theme, pillar, storyContext = {}) {
  const shortTopic = String(theme || pillar || 'AI & Software Modernization').slice(0, 72);
  const episodeNumber = Math.max(1, Math.min(6, Number(storyContext.episodeNumber) || 1));
  const seriesNumber = Math.max(1, Number(storyContext.seriesNumber) || 1);
  const protagonist = storyContext.series?.protagonist || {
    name: OWNER_NAMES[(seriesNumber - 1) % OWNER_NAMES.length],
    role: 'owner of a growing online shop',
    visualDescription: 'Early-30s woman with medium olive skin, shoulder-length dark brown hair, wearing a simple navy blouse.',
  };
  const engineer = storyContext.series?.engineer || {
    name: ENGINEER_NAMES[(seriesNumber - 1) % ENGINEER_NAMES.length],
    role: 'software engineer',
    visualDescription: 'Early-30s man with warm brown skin, short curly black hair, wearing a charcoal overshirt over a light shirt.',
  };
  const name = protagonist.name;
  const engineerName = engineer.name;
  const scripts = [
    [
      `${name} runs an online shop; inventory lives in a spreadsheet.`,
      'After a busy weekend, two orders claim the same item.',
      `${engineerName} maps order, stock, and staff handoffs first.`,
      'They connect the right systems and test one real order.',
      'Routine updates sync; unusual orders still go to a person.',
      `${name} reviews the workflow with the team before launch.`,
    ],
    [
      `${name} and ${engineerName} trace a recent order across three tools.`,
      'A delayed spreadsheet export explains the stock mismatch.',
      'They agree which system owns inventory and order status.',
      `${engineerName} sketches a small sync; staff keep exception control.`,
      `${name} checks the design against a return and cancellation.`,
      'Next, they test safely before touching live orders.',
    ],
    [
      `${name} reviews a small integration plan with ${engineerName}.`,
      `${engineerName} tests a copy without interrupting the live store.`,
      'Inventory updates include retries and a human review queue.',
      'Accounting rules wait for the team’s approval.',
      'They check one order, return, and out-of-stock item.',
      'One question remains: what happens if the connection drops?',
    ],
    [
      `${engineerName} builds the approved sync in a test environment.`,
      'Orders update stock and show clear status to staff.',
      `${name} reconciles records, not just a green indicator.`,
      'Retries handle outages without creating another order.',
      'The team checks permissions and logs before live traffic.',
      'Next, they test unusual cases with the staff.',
    ],
    [
      'They test duplicate events, cancellations, and slow responses.',
      `${engineerName} adds a safeguard after duplicate events appear.`,
      'Staff confirm the warning explains what needs attention.',
      `${name} reruns tests and reconciles each sample record.`,
      'Customers see no change during this staged review.',
      'Now the team can plan a careful limited rollout.',
    ],
    [
      `${name} and ${engineerName} review the test results with staff.`,
      'The new flow handles routine orders and flags exceptions.',
      'They plan a limited rollout with a rollback path.',
      'Staff watch stock levels and report anything unexpected.',
      'The team expands only after reviewing early results.',
      'This story ends; another business brings a different challenge.',
    ],
  ];
  const headlines = [
    ['Inventory in a spreadsheet', 'Two orders claim one item', 'Map the real workflow', 'Test one practical change', 'Keep people in the loop', 'Review before launch'],
    ['Trace one real order', 'Find the delayed handoff', 'Agree on trusted records', 'Keep exceptions visible', 'Check returns and cancellations', 'Test before live changes'],
    ['Review a scoped plan', 'Use a safe test copy', 'Plan retries and review', 'Keep accounting rules intact', 'Test real edge cases', 'Investigate dropped connections'],
    ['Build outside production', 'Show clear order status', 'Reconcile actual records', 'Prevent duplicate orders', 'Check access and logs', 'Test unusual cases'],
    ['Test failure scenarios', 'Prevent duplicate processing', 'Make warnings useful', 'Reconcile each sample', 'Keep the review staged', 'Plan a limited rollout'],
    ['Review results together', 'Handle routine orders safely', 'Prepare a rollback plan', 'Watch for unexpected changes', 'Expand only with evidence', 'Close this story arc'],
  ];
  const subtitles = scripts[episodeNumber - 1];
  const acts = subtitles.map((subtitle, index) => ({
    badge: `ACT ${index + 1} • ${['THE PROBLEM', 'INVESTIGATE', 'PLAN', 'BUILD', 'TEST', 'REVIEW'][index]}`,
    kicker: `${name} and ${engineerName}`,
    headline: headlines[episodeNumber - 1][index],
    subtitle,
    cast: ['stressed-owner', 'stressed-owner', 'architect', 'architect', 'system-workflow', 'winner-team'][index],
  }));
  return {
    provider: 'director-fallback',
    title: shortTopic,
    voiceStyle: 'warm-conversational',
    seriesTitle: storyContext.series?.title || `${shortTopic}: A Practical Build`,
    premise: storyContext.series?.premise || `An illustrative online-shop story about ${shortTopic}, careful integration, and human-reviewed exceptions.`,
    protagonist,
    engineer,
    episodeTitle: `Episode ${episodeNumber}: ${headlines[episodeNumber - 1][0]}`,
    episodeSummary: subtitles.join(' '),
    endingHook: episodeNumber < 6 ? subtitles[5] : 'This story is resolved; the next series follows a different business.',
    voiceoverScript: subtitles.join(' '),
    acts,
  };
}

function parseStoryboard(raw) {
  try {
    const cleaned = String(raw || '').replace(/^```json\s*/i, '').replace(/```$/i, '').trim();
    const match = cleaned.match(/\{[\s\S]*\}/);
    const parsed = JSON.parse(match ? match[0] : cleaned);
    if (!Array.isArray(parsed?.acts) || parsed.acts.length !== 6) return null;
    const acts = parsed.acts.map((act, index) => ({
      badge: String(act?.badge || `ACT ${index + 1}`).slice(0, 40),
      kicker: String(act?.kicker || 'CodesNStack').slice(0, 48),
      headline: String(act?.headline || 'A practical next step').slice(0, 72),
      subtitle: String(act?.subtitle || '').slice(0, 140),
      cast: VALID_CAST.includes(act?.cast) ? act.cast : VALID_CAST[index % VALID_CAST.length],
    }));
    if (acts.some((act) => !act.subtitle)) return null;

    const script = String(parsed?.voiceoverScript || acts.map((act) => act.subtitle).join(' ')).trim();
    const wordCount = script.match(/\b[\w’'-]+\b/g)?.length || 0;
    if (wordCount < 48 || wordCount > 58) return null;
    if (script !== acts.map((act) => act.subtitle).join(' ')) return null;

    const protagonist = {
      name: String(parsed?.protagonist?.name || '').trim().slice(0, 32),
      role: String(parsed?.protagonist?.role || '').trim().slice(0, 64),
      visualDescription: String(parsed?.protagonist?.visualDescription || '').trim().slice(0, 220),
    };
    const engineer = {
      name: String(parsed?.engineer?.name || '').trim().slice(0, 32),
      role: String(parsed?.engineer?.role || '').trim().slice(0, 64),
      visualDescription: String(parsed?.engineer?.visualDescription || '').trim().slice(0, 220),
    };
    if (
      !parsed?.seriesTitle ||
      !parsed?.premise ||
      !protagonist.name ||
      !protagonist.visualDescription ||
      !engineer.name ||
      !engineer.visualDescription
    ) return null;

    return {
      title: String(parsed?.title || parsed.episodeTitle || 'CodesNStack Story').slice(0, 72),
      voiceStyle: String(parsed?.voiceStyle || 'warm-conversational').slice(0, 40),
      seriesTitle: String(parsed.seriesTitle).slice(0, 80),
      premise: String(parsed.premise).slice(0, 240),
      protagonist,
      engineer,
      episodeTitle: String(parsed?.episodeTitle || 'A Practical Step').slice(0, 80),
      episodeSummary: String(parsed?.episodeSummary || script).slice(0, 400),
      endingHook: String(parsed?.endingHook || '').slice(0, 180),
      voiceoverScript: script,
      acts,
    };
  } catch {
    return null;
  }
}

export async function directVideoStoryboard({
  theme,
  pillar,
  keyDataPoints = [],
  recentThemes = [],
  storyContext = {},
}) {
  const avoid = recentThemes.length ? `\nAvoid repeating recent topics: ${recentThemes.slice(0, 8).join('; ')}` : '';
  const episodeNumber = storyContext.episodeNumber || 1;
  const previousEpisodes = (storyContext.previousEpisodes || [])
    .slice(-3)
    .map((episode) => `- Episode ${episode.episodeNumber}: ${episode.title}. ${episode.summary}`)
    .join('\n');
  const recentScripts = (storyContext.recentScripts || []).slice(-8);
  const seriesContext = storyContext.series
    ? `Continue this saved series:
- Title: ${storyContext.series.title}
- Premise: ${storyContext.series.premise}
- Protagonist: ${storyContext.series.protagonist.name}, ${storyContext.series.protagonist.role}
- Protagonist appearance: ${storyContext.series.protagonist.visualDescription}
- Engineer: ${storyContext.series.engineer.name}, ${storyContext.series.engineer.role}
- Engineer appearance: ${storyContext.series.engineer.visualDescription}
- Prior episodes:
${previousEpisodes || '- None'}`
    : `Start a new series (#${storyContext.seriesNumber || 1}). Do not reuse these completed series:
${(storyContext.recentSeries || []).map((series) => `- ${series.title}: ${series.premise}`).join('\n') || '- None'}`;
  const prompt = withCodesNStackAiPersona(
    `You are the AI Video Director, Storyboarder & Voiceover Writer for CodesNStack's serialized, character-led business stories.
Today's campaign topic: ${theme}
Service pillar: ${pillar}
Grounded points: ${(keyDataPoints || []).join(' | ')}${avoid}

${seriesContext}
Create episode ${episodeNumber} of ${storyContext.episodeCount || 6}. This is one short installment in a six-episode arc:
1. Introduce the operational problem.
2. Investigate the actual workflow and agree on requirements.
3. Design a scoped solution and discuss tradeoffs.
4. Build or integrate safely.
5. Test edge cases, failures, permissions, and human escalation.
6. Review evidence, plan a careful rollout, resolve this story, and leave room for a different business story next.

Create exactly six visual acts for this episode. Advance the plot; never retell the same episode or reuse prior narration. Make it a realistic illustrative scenario related to the service pillar, not a claimed CodesNStack client case. Keep the same named business owner and engineer throughout this series, with unchanged visual descriptions in later episodes. Show how the engineer investigates before changing systems, one practical implementation detail, and testing or human review. Avoid miraculous results, invented metrics, testimonials, guarantees, and sales slogans. The generated scene images will be photorealistic: use respectful, consistent human appearances and credible work environments, never cartoon, anime, or mascot styles.
Write 48-58 spoken words total for a natural read under 30 seconds. Each act subtitle must be one short spoken line; voiceoverScript must be exactly all six subtitles joined with a single space.

Recent voiceovers that must not be reused or closely paraphrased:
${recentScripts.map((script) => `- ${script}`).join('\n') || '- None'}

Return STRICT JSON (no markdown fences):
{
  "title": "Short episode title",
  "seriesTitle": "Distinct title for this six-episode story",
  "premise": "One-sentence illustrative premise grounded in the service pillar",
  "protagonist": {"name": "Business owner's first name", "role": "Specific business role", "visualDescription": "Photorealistic appearance description to reuse unchanged"},
  "engineer": {"name": "Engineer's first name", "role": "Specific engineering role", "visualDescription": "Photorealistic appearance description to reuse unchanged"},
  "episodeTitle": "Short title for this episode",
  "episodeSummary": "Brief summary of this episode's new progress",
  "endingHook": "Measured next step; resolve the story in episode 6",
  "voiceStyle": "warm-conversational",
  "voiceoverScript": "Natural 48-58 word narration formed exactly from the six act subtitles",
  "acts": [
    {
      "badge": "ACT 1 • SHORT LABEL",
      "kicker": "Short context label",
      "headline": "Clear, readable headline",
      "subtitle": "Short spoken narration line",
      "cast": "stressed-owner | architect | system-workflow | winner-team"
    }
  ]
}`,
    'social-posts'
  );

  const routed = await callExpertAi({
    prompt,
    temperature: 0.82,
    maxTokens: 1400,
    parseJson: parseStoryboard,
  });

  if (routed.ok && routed.parsed) {
    if (postsAreDistinct([routed.parsed.voiceoverScript], recentScripts)) {
      const savedSeries = storyContext.series;
      return {
        provider: routed.provider,
        ...routed.parsed,
        ...(savedSeries
          ? {
              seriesTitle: savedSeries.title,
              premise: savedSeries.premise,
              protagonist: savedSeries.protagonist,
              engineer: savedSeries.engineer,
            }
          : {}),
      };
    }
    console.warn('[ai-video-director] Rejected a voiceover too similar to a previous episode.');
  }

  const fallback = buildFallbackStoryboard(theme, pillar, storyContext);
  if (!postsAreDistinct([fallback.voiceoverScript], recentScripts)) {
    throw new Error('Could not create a distinct story episode; refusing to reuse prior narration.');
  }
  return fallback;
}
