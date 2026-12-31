/**
 * Multi-Provider Free-Tier & Expert AI Router with Automatic Failover.
 * Tries OpenCode AI, NVIDIA NIM, OpenRouter (default + free models),
 * Groq, Gemini, Mistral, DeepSeek, and OpenAI in sequence.
 * Automatically switches to the next model/provider on HTTP errors,
 * quota/rate limits (402/429), retired models (404/410), timeouts, or bad output.
 */

const DEFAULT_OPENROUTER_FREE_MODELS = [
  'openrouter/free',
  'meta-llama/llama-3.3-70b-instruct:free',
  'deepseek/deepseek-chat-v3-0324:free',
  'qwen/qwen-2.5-72b-instruct:free',
  'google/gemma-3-27b-it:free',
  'mistralai/mistral-small-3.1-24b-instruct:free',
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

function buildCandidates(env = process.env) {
  const candidates = [];

  // 1. OpenCode AI (supports custom OPENCODE_BASE_URL or OpenCode Zen / NVIDIA key)
  const opencodeKey = (env.OPENCODE_API_KEY || env.OPENCODE_API_KEY_NVDIA || '').trim();
  if (opencodeKey) {
    const base = (env.OPENCODE_BASE_URL || 'https://opencode.ai/zen/v1').replace(/\/+$/, '');
    const model = (env.OPENCODE_CHAT_MODEL || 'opencode/big-pickle').trim();
    candidates.push({
      provider: 'opencode',
      type: 'openai-compat',
      url: `${base}/chat/completions`,
      apiKey: opencodeKey,
      model,
    });
    // Fallback if OPENCODE_API_KEY_NVDIA is actually an NVIDIA NIM key
    if (env.OPENCODE_API_KEY_NVDIA?.trim()) {
      candidates.push({
        provider: 'opencode-nvidia',
        type: 'openai-compat',
        url: 'https://integrate.api.nvidia.com/v1/chat/completions',
        apiKey: env.OPENCODE_API_KEY_NVDIA.trim(),
        model: (env.NVIDIA_CHAT_MODEL || 'nvidia/nemotron-3.5-lightning-30b-a3b').trim(),
        jsonMode: true,
      });
    }
  }

  // 2. NVIDIA NIM
  const nvidiaKey = (env.NVIDIA_API_KEY || env.NVDIA_API_KEY || '').trim();
  if (nvidiaKey) {
    candidates.push({
      provider: 'nvidia',
      type: 'openai-compat',
      url: 'https://integrate.api.nvidia.com/v1/chat/completions',
      apiKey: nvidiaKey,
      model: (env.NVIDIA_CHAT_MODEL || 'nvidia/nemotron-3.5-lightning-30b-a3b').trim(),
      jsonMode: true,
    });
  }

  // 3. Groq (generous free tier, ultra-fast)
  const groqKey = (env.GROQ_API_KEY || '').trim();
  if (groqKey) {
    for (const model of [env.GROQ_CHAT_MODEL || 'llama-3.3-70b-versatile', 'llama-3.1-8b-instant']) {
      candidates.push({
        provider: 'groq',
        type: 'openai-compat',
        url: 'https://api.groq.com/openai/v1/chat/completions',
        apiKey: groqKey,
        model,
      });
    }
  }

  // 4. OpenRouter (configured model first, then free-tier model pool)
  const openrouterKey = (env.OPENROUTER_API_KEY || '').trim();
  if (openrouterKey) {
    const firstModel = (env.OPENROUTER_CHAT_MODEL || '').trim();
    const pool = Array.from(new Set([firstModel, ...DEFAULT_OPENROUTER_FREE_MODELS].filter(Boolean)));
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

  // 5. Google Gemini (free tier flash models)
  const geminiKey = (env.GEMINI_API_KEY || '').trim();
  if (geminiKey) {
    for (const model of [env.GEMINI_CHAT_MODEL || 'gemini-2.5-flash', 'gemini-2.0-flash']) {
      candidates.push({
        provider: 'gemini',
        type: 'gemini',
        apiKey: geminiKey,
        model,
      });
    }
  }

  // 6. Mistral AI
  const mistralKey = (env.MISTRAL_API_KEY || '').trim();
  if (mistralKey) {
    candidates.push({
      provider: 'mistral',
      type: 'openai-compat',
      url: 'https://api.mistral.ai/v1/chat/completions',
      apiKey: mistralKey,
      model: (env.MISTRAL_CHAT_MODEL || 'mistral-small-latest').trim(),
    });
  }

  // 7. DeepSeek
  const deepseekKey = (env.DEEPSEEK_API_KEY || '').trim();
  if (deepseekKey) {
    candidates.push({
      provider: 'deepseek',
      type: 'openai-compat',
      url: 'https://api.deepseek.com/v1/chat/completions',
      apiKey: deepseekKey,
      model: (env.DEEPSEEK_CHAT_MODEL || 'deepseek-chat').trim(),
    });
  }

  // 8. OpenAI
  const openaiKey = (env.OPENAI_API_KEY || '').trim();
  if (openaiKey) {
    candidates.push({
      provider: 'openai',
      type: 'openai-compat',
      url: 'https://api.openai.com/v1/chat/completions',
      apiKey: openaiKey,
      model: (env.OPENAI_CHAT_MODEL || 'gpt-4o-mini').trim(),
    });
  }

  return candidates;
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

  for (const c of candidates) {
    try {
      let text = '';
      if (c.type === 'gemini') {
        const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(c.model)}:generateContent?key=${encodeURIComponent(c.apiKey)}`;
        const res = await fetchWithTimeout(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ role: 'user', parts: [{ text: prompt }] }],
            generationConfig: { temperature, maxOutputTokens: maxTokens },
          }),
        });
        if (!res.ok) {
          attempts.push({ provider: c.provider, model: c.model, ok: false, reason: `HTTP ${res.status}` });
          continue;
        }
        const json = await res.json();
        text = String(json?.candidates?.[0]?.content?.parts?.[0]?.text || '').trim();
      } else {
        const body = {
          model: c.model,
          messages: [{ role: 'user', content: prompt }],
          temperature,
          max_tokens: maxTokens,
        };
        if (c.jsonMode) body.response_format = { type: 'json_object' };
        const res = await fetchWithTimeout(c.url, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${c.apiKey}`,
            ...(c.extraHeaders || {}),
          },
          body: JSON.stringify(body),
        });
        if (!res.ok) {
          attempts.push({ provider: c.provider, model: c.model, ok: false, reason: `HTTP ${res.status}` });
          continue;
        }
        const json = await res.json();
        text = String(json?.choices?.[0]?.message?.content || '').trim();
      }

      if (!text) {
        attempts.push({ provider: c.provider, model: c.model, ok: false, reason: 'Empty response' });
        continue;
      }

      if (typeof parseJson === 'function') {
        const parsed = parseJson(text);
        if (!parsed) {
          attempts.push({ provider: c.provider, model: c.model, ok: false, reason: 'Invalid JSON schema' });
          continue;
        }
        attempts.push({ provider: c.provider, model: c.model, ok: true });
        return { ok: true, provider: `${c.provider}:${c.model}`, model: c.model, parsed, text, attempts };
      }

      attempts.push({ provider: c.provider, model: c.model, ok: true });
      return { ok: true, provider: `${c.provider}:${c.model}`, model: c.model, text, attempts };
    } catch (err) {
      attempts.push({ provider: c.provider, model: c.model, ok: false, reason: err?.message || 'Network error' });
    }
  }

  return { ok: false, provider: 'none', model: null, text: '', parsed: null, attempts };
}
