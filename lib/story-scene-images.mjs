import fs from 'node:fs';
import path from 'node:path';

async function fetchWithTimeout(url, init, timeoutMs = 90000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

async function writeImagePayload(image, outputPathBase, source) {
  const imageUrl = image?.b64_json
    ? `data:${image.mime_type || 'image/png'};base64,${image.b64_json}`
    : image?.url;
  if (typeof imageUrl !== 'string' || !imageUrl) {
    throw new Error(`${source} response did not contain image data.`);
  }

  let imageBuffer;
  let mimeType;
  if (imageUrl.startsWith('data:image/')) {
    const match = imageUrl.match(/^data:(image\/[a-z0-9.+-]+);base64,(.+)$/i);
    if (!match) throw new Error(`${source} returned an invalid image payload.`);
    mimeType = match[1].toLowerCase();
    imageBuffer = Buffer.from(match[2], 'base64');
  } else {
    const response = await fetchWithTimeout(imageUrl, {}, 30000);
    if (!response.ok) throw new Error(`${source} image download failed: HTTP ${response.status}`);
    mimeType = String(response.headers.get('content-type') || '').split(';')[0].toLowerCase();
    imageBuffer = Buffer.from(await response.arrayBuffer());
  }

  const extensions = { 'image/png': '.png', 'image/jpeg': '.jpg', 'image/webp': '.webp' };
  const extension = extensions[mimeType];
  if (!extension || imageBuffer.length < 1000) {
    throw new Error(`${source} returned an unsupported or empty image (${mimeType || 'unknown type'}).`);
  }

  const file = `${path.basename(outputPathBase)}${extension}`;
  const imagePath = `${outputPathBase}${extension}`;
  fs.writeFileSync(imagePath, imageBuffer);
  return { file, path: imagePath, mimeType };
}

async function requestOpenAiImage(apiKey, prompt, outputPathBase) {
  const response = await fetchWithTimeout('https://api.openai.com/v1/images/generations', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: process.env.OPENAI_IMAGE_MODEL || 'gpt-image-1',
      prompt,
      size: '1024x1536',
      quality: 'low',
      n: 1,
    }),
  });
  if (!response.ok) {
    const details = (await response.text()).slice(0, 240);
    throw new Error(`OpenAI story image request failed: HTTP ${response.status} ${details}`);
  }
  const payload = await response.json();
  return writeImagePayload(payload?.data?.[0], outputPathBase, 'OpenAI');
}

async function requestGeminiImage(apiKey, prompt, outputPathBase) {
  const model = process.env.GEMINI_IMAGE_MODEL || 'gemini-nano-banana-3';
  const response = await fetchWithTimeout(
    'https://generativelanguage.googleapis.com/v1beta/interactions',
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': apiKey,
        'Api-Revision': '2026-05-20',
      },
      body: JSON.stringify({
        model,
        input: [{ type: 'text', text: prompt }],
      }),
    }
  );
  if (!response.ok) {
    const details = (await response.text()).slice(0, 240);
    throw new Error(`Gemini story image request failed: HTTP ${response.status} ${details}`);
  }

  const payload = await response.json();
  const image = payload?.output_image;
  if (!image?.data) throw new Error('Gemini story image response did not include output_image data.');
  return {
    ...(await writeImagePayload({
      b64_json: image.data,
      mime_type: image.mime_type || image.mimeType || 'image/png',
    }, outputPathBase, 'Gemini')),
    model,
  };
}

async function requestNvidiaImage(apiKey, prompt, outputPathBase) {
  const model = 'black-forest-labs/flux.2-klein-4b';
  const response = await fetchWithTimeout(
    `https://ai.api.nvidia.com/v1/genai/${model}`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        prompt,
        width: 768,
        height: 1344,
        steps: 4,
      }),
    }
  );
  if (!response.ok) {
    const details = (await response.text()).slice(0, 240);
    throw new Error(`NVIDIA story image request failed: HTTP ${response.status} ${details}`);
  }

  const payload = await response.json();
  const artifact = payload?.artifacts?.[0];
  if (artifact?.finishReason !== 'SUCCESS') {
    throw new Error(`NVIDIA story image generation did not succeed (${artifact?.finishReason || 'no finish reason'}).`);
  }
  return {
    ...(await writeImagePayload({
      b64_json: artifact.base64,
      mime_type: 'image/jpeg',
    }, outputPathBase, 'NVIDIA')),
    model,
  };
}

async function requestOpenRouterImage(apiKey, prompt, outputPathBase) {
  const model = process.env.OPENROUTER_IMAGE_MODEL || 'google/gemini-2.5-flash-image';
  const response = await fetchWithTimeout('https://openrouter.ai/api/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
      'HTTP-Referer': 'https://codesnstack.com',
      'X-Title': 'CodesNStack Story Episodes',
    },
    body: JSON.stringify({
      model,
      messages: [{ role: 'user', content: prompt }],
      modalities: ['image', 'text'],
    }),
  });
  if (!response.ok) {
    const details = (await response.text()).slice(0, 240);
    throw new Error(`OpenRouter story image request failed: HTTP ${response.status} ${details}`);
  }

  const payload = await response.json();
  const message = payload?.choices?.[0]?.message;
  const imageUrl =
    message?.images?.[0]?.image_url?.url ||
    message?.images?.[0]?.url ||
    (Array.isArray(message?.content)
      ? message.content.find((item) => item?.type === 'image_url')?.image_url?.url
      : '');
  return {
    ...(await writeImagePayload({ url: imageUrl }, outputPathBase, 'OpenRouter')),
    model,
  };
}

function scenePrompt(storyboard, act, index) {
  const protagonist = storyboard.protagonist;
  const engineer = storyboard.engineer;
  const people = `Recurring fictional characters; keep their hairstyles and clothing consistent, without depicting real people: ${protagonist.name} (${protagonist.visualDescription.slice(0, 100)}); ${engineer.name} (${engineer.visualDescription.slice(0, 100)}).`;
  const castDirection = {
    'stressed-owner': `${protagonist.name} notices the issue during ordinary work.`,
    architect: `${engineer.name} investigates the workflow with ${protagonist.name}.`,
    'system-workflow': `Both test the practical workflow together.`,
    'winner-team': `The pair review the next step with a small team.`,
  }[act.cast] || `${protagonist.name} and ${engineer.name} work through this step together.`;

  return [
    'Photoreal candid vertical 9:16 documentary photo of fictional adults in a small-business workspace. Natural expressions and body language, lifelike lighting, subtle navy/cyan accents. No cartoons, text, logos, or watermarks.',
    people,
    `Series ${storyboard.seriesTitle.slice(0, 32)}; episode ${storyboard.episodeTitle.slice(0, 32)}. Scene ${index + 1}: ${act.headline.slice(0, 42)}. Action: ${act.subtitle.slice(0, 85)}.`,
    castDirection,
  ].join(' ').slice(0, 780);
}

export async function generateStorySceneImages({ storyboard, outputDirectory, filePrefix }) {
  const nvidiaKey = (process.env.NVIDIA_API_KEY || process.env.NVDIA_API_KEY || '').trim();
  const geminiKey = (process.env.GEMINI_API_KEY || '').trim();
  const openAiKey = (process.env.OPENAI_API_KEY || '').trim();
  const openRouterKey = (process.env.OPENROUTER_API_KEY || '').trim();
  if (!nvidiaKey && !geminiKey && !openAiKey && !openRouterKey) {
    throw new Error('NVIDIA_API_KEY, GEMINI_API_KEY, OPENAI_API_KEY, or OPENROUTER_API_KEY is required for photorealistic story scenes.');
  }
  if (!Array.isArray(storyboard?.acts) || storyboard.acts.length !== 6) {
    throw new Error('Six story acts are required to generate scene images.');
  }

  fs.mkdirSync(outputDirectory, { recursive: true });
  const generated = [];
  const unavailableProviders = new Set();
  let selectedProvider = null;
  try {
    for (const [index, act] of storyboard.acts.entries()) {
      const filePrefixWithAct = path.join(
        outputDirectory,
        `${filePrefix}-scene-${String(index + 1).padStart(2, '0')}`
      );
      const prompt = scenePrompt(storyboard, act, index);
      let scene = null;
      const errors = [];

      if (nvidiaKey) {
        try {
          scene = await requestNvidiaImage(nvidiaKey, prompt, filePrefixWithAct);
          scene.source = `nvidia:${scene.model}`;
          selectedProvider = 'nvidia';
        } catch (error) {
          errors.push(error?.message || 'NVIDIA image request failed');
        }
      }
      if (
        !nvidiaKey &&
        geminiKey &&
        (!selectedProvider || selectedProvider === 'gemini') &&
        !unavailableProviders.has('gemini')
      ) {
        try {
          scene = await requestGeminiImage(geminiKey, prompt, filePrefixWithAct);
          scene.source = `gemini:${scene.model}`;
          selectedProvider = 'gemini';
        } catch (error) {
          unavailableProviders.add('gemini');
          errors.push(error?.message || 'Gemini image request failed');
        }
      }
      if (!nvidiaKey && openRouterKey && (!selectedProvider || selectedProvider === 'openrouter')) {
        if (!scene && !unavailableProviders.has('openrouter')) {
          try {
            scene = await requestOpenRouterImage(openRouterKey, prompt, filePrefixWithAct);
            scene.source = `openrouter:${scene.model}`;
            selectedProvider = 'openrouter';
          } catch (error) {
            unavailableProviders.add('openrouter');
            errors.push(error?.message || 'OpenRouter image request failed');
          }
        }
      }
      if (
        !scene &&
        !nvidiaKey &&
        openAiKey &&
        (!selectedProvider || selectedProvider === 'openai') &&
        !unavailableProviders.has('openai')
      ) {
        try {
          scene = await requestOpenAiImage(openAiKey, prompt, filePrefixWithAct);
          scene.source = `openai:${process.env.OPENAI_IMAGE_MODEL || 'gpt-image-1'}`;
          selectedProvider = 'openai';
        } catch (error) {
          unavailableProviders.add('openai');
          errors.push(error?.message || 'OpenAI image request failed');
        }
      }
      if (!scene) {
        throw new Error(`Could not generate story scene ${index + 1}: ${errors.join('; ')}`);
      }
      generated.push(scene);
    }
  } catch (error) {
    for (const image of generated) {
      if (fs.existsSync(image.path)) fs.rmSync(image.path, { force: true });
    }
    throw error;
  }

  return generated;
}
