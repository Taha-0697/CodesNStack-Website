import fs from 'node:fs';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);

/**
 * Free-first cloud + local routing. Never silently switches to paid providers or models.
 * Claude (Anthropic API or local `claude` CLI) is only enabled when explicitly configured by the user.
 */

const DEFAULT_OPENROUTER_FREE_MODELS = [
  'openrouter/free',
  'meta-llama/llama-3.3-70b-instruct:free',
  'deepseek/deepseek-chat-v3-0324:free',
  'qwen/qwen-2.5-72b-instruct:free',
  'google/gemma-3-27b-it:free',
  'mistralai/mistral-small-3.1-24b-instruct:free',
];

const DEFAULT_CLAUDE_MODELS = [
  'claude-3-5-haiku-latest',
  'claude-sonnet-4-20250514',
];

async function fetchWithTimeout(url, init = {}, timeoutMs = 22000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

function logFreeFailover(fromModel, toModel, reason) {
  const historyPath = path.join(process.cwd(), '.graph', 'history.jsonl');
  try {
    fs.appendFileSync(
      historyPath,
      `${JSON.stringify({
        ts: new Date().toISOString(),
        agent: 'free-ai-router',
        role: 'developer',
        runtime: process.env.GITHUB_ACTIONS ? 'github-actions' : 'copilot',
        from_model: fromModel,
        to_model: toModel,
        reason,
        tier: 'free',
      })}\n`,
      'utf8',
    );
  } catch {
    console.warn('[ai-router] Could not record free-model failover in .graph/history.jsonl.');
  }
}

function buildCandidates(env = process.env) {
  const candidates = [];

  // Optional local Claude CLI (uses user's existing claude.ai / Claude Code login when explicitly enabled)
  if (String(env.CLAUDE_CLI_ENABLED || '').toLowerCase() === 'true') {
    candidates.push({
      provider: 'claude-cli',
      type: 'claude-cli',
      model: (env.CLAUDE_CHAT_MODEL || 'claude-3-5-haiku-latest').trim(),
    });
  }

  // Optional direct Anthropic Claude API (only when user explicitly provides ANTHROPIC_API_KEY)
  const anthropicKey = (env.ANTHROPIC_API_KEY || '').trim();
  if (anthropicKey) {
    const customClaude = (env.CLAUDE_CHAT_MODEL || '').trim();
    const claudePool = Array.from(new Set([customClaude, ...DEFAULT_CLAUDE_MODELS].filter(Boolean)));
    for (const model of claudePool) {
      candidates.push({
        provider: 'anthropic',
        type: 'anthropic',
        url: 'https://api.anthropic.com/v1/messages',
        apiKey: anthropicKey,
        model,
      });
    }
  }

  // Free OpenRouter pool
  const openrouterKey = (env.OPENROUTER_API_KEY || '').trim();
  if (openrouterKey) {
    const firstModel = (env.OPENROUTER_CHAT_MODEL || '').trim();
    const permittedCustomModel =
      firstModel === 'openrouter/free' || firstModel.endsWith(':free') ? firstModel : '';
    const pool = Array.from(new Set([permittedCustomModel, ...DEFAULT_OPENROUTER_FREE_MODELS].filter(Boolean)));
    for (const model of pool) {
      candidates.push({
        provider: 'openrouter',
        type: 'openai-compat',
        url: 'https://openrouter.ai/api/v1/chat/completions',
        apiKey: openrouterKey,
        model,
        extraHeaders: {
          'HTTP-Referer': 'https://codesnstack.com',
          'X-Title': 'CodesNStack AI Engine',
        },
      });
    }
  }

  // Free Groq tier (when GROQ_API_KEY is set)
  const groqKey = (env.GROQ_API_KEY || '').trim();
  if (groqKey) {
    candidates.push({
      provider: 'groq',
      type: 'openai-compat',
      url: 'https://api.groq.com/openai/v1/chat/completions',
      apiKey: groqKey,
      model: (env.GROQ_CHAT_MODEL || 'llama-3.3-70b-versatile').trim(),
    });
  }

  // Free Gemini tier (when GEMINI_API_KEY is set)
  const geminiKey = (env.GEMINI_API_KEY || '').trim();
  if (geminiKey) {
    const geminiModel = (env.GEMINI_CHAT_MODEL || 'gemini-2.5-flash').trim();
    candidates.push({
      provider: 'gemini',
      type: 'gemini',
      url: `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(geminiModel)}:generateContent?key=${encodeURIComponent(geminiKey)}`,
      model: geminiModel,
    });
  }

  // Free NVIDIA NIM tier (when NVDIA_API_KEY or OPENCODE_API_KEY_NVDIA is set)
  const nvidiaKey = (env.NVDIA_API_KEY || env.OPENCODE_API_KEY_NVDIA || '').trim();
  if (nvidiaKey) {
    candidates.push({
      provider: 'nvidia-nim',
      type: 'openai-compat',
      url: 'https://integrate.api.nvidia.com/v1/chat/completions',
      apiKey: nvidiaKey,
      model: (env.NVIDIA_CHAT_MODEL || 'meta/llama-3.3-70b-instruct').trim(),
    });
  }

  return candidates;
}

async function invokeCandidate(c, prompt, temperature, maxTokens) {
  if (c.type === 'claude-cli') {
    const { stdout } = await execFileAsync('claude', ['-p', prompt, '--output-format', 'text'], {
      timeout: 30000,
      maxBuffer: 1024 * 1024,
    });
    return { ok: true, text: String(stdout || '').trim() };
  }

  if (c.type === 'anthropic') {
    const res = await fetchWithTimeout(c.url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': c.apiKey,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: c.model,
        max_tokens: maxTokens,
        temperature,
        messages: [{ role: 'user', content: prompt }],
      }),
    });
    if (!res.ok) return { ok: false, reason: `HTTP ${res.status}` };
    const json = await res.json();
    const text = Array.isArray(json?.content)
      ? json.content.map((b) => (b?.type === 'text' ? b.text : '')).join('\n').trim()
      : '';
    return { ok: Boolean(text), text, reason: text ? undefined : 'Empty response' };
  }

  if (c.type === 'gemini') {
    const res = await fetchWithTimeout(c.url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: { temperature, maxOutputTokens: maxTokens },
      }),
    });
    if (!res.ok) return { ok: false, reason: `HTTP ${res.status}` };
    const json = await res.json();
    const text = String(json?.candidates?.[0]?.content?.parts?.[0]?.text || '').trim();
    return { ok: Boolean(text), text, reason: text ? undefined : 'Empty response' };
  }

  const res = await fetchWithTimeout(c.url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${c.apiKey}`,
      ...(c.extraHeaders || {}),
    },
    body: JSON.stringify({
      model: c.model,
      messages: [{ role: 'user', content: prompt }],
      temperature,
      max_tokens: maxTokens,
    }),
  });
  if (!res.ok) return { ok: false, reason: `HTTP ${res.status}` };
  const json = await res.json();
  const text = String(json?.choices?.[0]?.message?.content || '').trim();
  return { ok: Boolean(text), text, reason: text ? undefined : 'Empty response' };
}

export async function callExpertAi({
  prompt,
  temperature = 0.78,
  maxTokens = 1400,
  parseJson = null,
  env = process.env,
}) {
  const candidates = buildCandidates(env);
  const attempts = [];
  let previousFailure = null;

  for (const [index, c] of candidates.entries()) {
    if (index > 0 && previousFailure) {
      logFreeFailover(candidates[index - 1].model, c.model, previousFailure);
    }
    try {
      const result = await invokeCandidate(c, prompt, temperature, maxTokens);
      if (!result.ok) {
        previousFailure = result.reason || 'Provider failed';
        attempts.push({ provider: c.provider, model: c.model, ok: false, reason: previousFailure });
        continue;
      }
      const text = result.text;

      if (typeof parseJson === 'function') {
        const parsed = parseJson(text);
        if (!parsed) {
          previousFailure = 'Invalid JSON schema';
          attempts.push({ provider: c.provider, model: c.model, ok: false, reason: previousFailure });
          continue;
        }
        attempts.push({ provider: c.provider, model: c.model, ok: true });
        return { ok: true, provider: `${c.provider}:${c.model}`, model: c.model, parsed, text, attempts };
      }

      attempts.push({ provider: c.provider, model: c.model, ok: true });
      return { ok: true, provider: `${c.provider}:${c.model}`, model: c.model, text, attempts };
    } catch (err) {
      previousFailure = err?.name || 'Network error';
      attempts.push({ provider: c.provider, model: c.model, ok: false, reason: previousFailure });
    }
  }

  return { ok: false, provider: 'none', model: null, text: '', parsed: null, attempts };
}
