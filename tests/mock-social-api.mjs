import fs from 'node:fs';

const platformPosts = {
  linkedin: [
    'A schema rollout needs an observable rollback boundary.\n\nEngineering teams should map writes, compatibility, and validation before moving production traffic.',
    'A migration business case begins with a baseline, not a savings promise.\n\nOperations leaders can compare the current maintenance burden with a clearly scoped alternative.',
  ],
  instagram: [
    'A database change needs a safe path back. 🧭\n\n• Track writes\n• Validate records\n• Test rollback\n\nSave this architecture checklist.',
    'Measure the manual work before buying an automation. 📊\n\n• Set a baseline\n• Pick one workflow\n• Review the evidence\n\nWhat would you measure first?',
  ],
  facebook: [
    'When inventory and checkout disagree, the problem reaches the customer.\n\nA small integration check can reveal where records drift between systems. Which handoff causes your team the most trouble?',
    'What software task would you fix first if you had one focused sprint?\n\nChoose a workflow, count the repeated steps, and define what better looks like before changing tools. What is top of your list?',
  ],
};

const creativeBriefs = Object.fromEntries(
  Object.entries(platformPosts).map(([platform, captions]) => [
    platform,
    captions.map((caption, index) => {
      const hook = caption.split(/[.!?\n]/)[0].trim();
      const number = index + 1;
      return {
        angleType: index === 0 ? 'technical_insight' : 'business_strategy',
        pillar: `${platform} sample pillar ${number}`,
        audience: `${platform} sample audience ${number}`,
        hook,
        takeaway: `${platform} sample takeaway ${number}`,
        visual: {
          subject: `${platform} sample visual subject ${number}`,
          composition: `${platform} sample composition ${number}`,
          lightingStyle: `${platform} sample lighting ${number}`,
          focalPoint: `${platform} sample focal point ${number}`,
          mood: `${platform} sample mood ${number}`,
          negativePrompt: 'No robot, circuit board, readable text, or stock photography',
        },
      };
    }),
  ])
);

globalThis.fetch = async (input, init) => {
  const url = String(input);
  if (process.env.SOCIAL_MOCK_REQUEST_LOG) {
    fs.appendFileSync(process.env.SOCIAL_MOCK_REQUEST_LOG, `${url}\n${init?.body || ''}\n`);
  }
  if (url.startsWith('https://codesnstack.com/')) {
    return new Response('<title>CodesNStack services</title><p>Software engineering and integration services for businesses.</p>', { status: 200 });
  }
  if (process.env.SOCIAL_MOCK_TEXT_FAILURE === 'true') {
    if (
      url === 'https://api.openai.com/v1/chat/completions' ||
      url === 'https://openrouter.ai/api/v1/chat/completions' ||
      url.startsWith('https://generativelanguage.googleapis.com/')
    ) {
      return new Response('{}', { status: 503 });
    }
  }
  if (url === 'https://openrouter.ai/api/v1/chat/completions') {
    return new Response(JSON.stringify({
      choices: [{
        message: {
          content: JSON.stringify({
            theme: 'Distinct systems, better decisions',
            keyDataPoints: ['Validate before rollout'],
            ...platformPosts,
            creativeBriefs,
          }),
        },
      }],
    }), { status: 200 });
  }
  if (url === 'https://api.openai.com/v1/images/generations') {
    return new Response(JSON.stringify({ error: { message: 'You have no credits remaining.' } }), { status: 402 });
  }
  throw new Error(`Unexpected outbound request in mock test: ${url}`);
};
