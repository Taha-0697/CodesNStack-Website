import assert from 'node:assert/strict';
import test from 'node:test';
import { callExpertAi } from '../lib/ai-router.mjs';

test('does not use paid-provider credentials when no free router key is configured', async () => {
  const originalFetch = globalThis.fetch;
  let requestCount = 0;
  globalThis.fetch = async () => {
    requestCount += 1;
    throw new Error('Unexpected provider request');
  };
  try {
    const result = await callExpertAi({
      prompt: 'test',
      env: {
        OPENAI_API_KEY: 'test-only',
        NVIDIA_API_KEY: 'test-only',
        GEMINI_API_KEY: 'test-only',
        GROQ_API_KEY: 'test-only',
      },
    });
    assert.equal(result.ok, false);
    assert.equal(requestCount, 0);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('ignores a paid custom model and selects only a free OpenRouter model', async () => {
  const originalFetch = globalThis.fetch;
  const requests = [];
  globalThis.fetch = async (url, init) => {
    requests.push({ url: String(url), body: JSON.parse(init.body) });
    return new Response(JSON.stringify({
      choices: [{ message: { content: 'Free-only response' } }],
    }), { status: 200, headers: { 'Content-Type': 'application/json' } });
  };
  try {
    const result = await callExpertAi({
      prompt: 'test',
      env: {
        OPENROUTER_API_KEY: 'test-only',
        OPENROUTER_CHAT_MODEL: 'openai/gpt-4o',
      },
    });
    assert.equal(result.ok, true);
    assert.equal(requests.length, 1);
    assert.equal(requests[0].url, 'https://openrouter.ai/api/v1/chat/completions');
    assert.ok(requests[0].body.model === 'openrouter/free' || requests[0].body.model.endsWith(':free'));
  } finally {
    globalThis.fetch = originalFetch;
  }
});
