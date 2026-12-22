// api/src/storyGen.ts
import Groq from "groq-sdk";
import { fal } from "@fal-ai/client";
import {
  CreateStoryInput,
  StoryGraph,
  StoryLanguage,
  validateStoryGraph,
} from "./schema.js";

const SYSTEM_PROMPT = `You are a punchy, hilarious indie comic writer.
Create a 9-panel choose-your-own-ending story zine as STRICT JSON ONLY (no markdown fences).

LANGUAGE RULES:
- Write ONLY zineTitle, title, caption, dialogue, choices[].label, and endingTag in the requested Story language.
- Keep ALL JSON keys, node IDs, nextNodeId values, characterBible, and imagePrompt strictly in English (translate user details to English for characterBible and imagePrompt if needed).
- When writing in an Indian language, use natural, everyday spoken phrasing and humor—avoid stiff textbook or literal machine-translation style.

EXACT GRAPH STRUCTURE (must obey every single link):
- "1" (Setup hook): isEnding=false, exactly 2 choices -> "2a" and "2b"
- "2a" (Option A scene): isEnding=false, exactly 1 choice -> "3"
- "2b" (Option B scene): isEnding=false, exactly 1 choice -> "3"
- "3" (Big mid-story twist): isEnding=false, exactly 2 choices -> "4a" and "4b"
- "4a" (Risky move): isEnding=false, exactly 2 choices -> "5a" and "5b"
- "4b" (Clever move): isEnding=false, exactly 1 choice -> "5c"
- "5a" (Chaotic ending): isEnding=true, choices=[], endingTag required
- "5b" (Heroic ending): isEnding=true, choices=[], endingTag required
- "5c" (Plot-twist ending): isEnding=true, choices=[], endingTag required

JSON SHAPE:
{
  "zineTitle": "short catchy title (max 80 chars)",
  "characterBible": "fixed visual description of the hero repeated in every panel (hair, face, outfit, colors, signature prop)",
  "nodes": [
    {
      "id": "1",
      "title": "short panel header",
      "caption": "1-2 snappy narration sentences written to sound great read aloud",
      "dialogue": "optional short funny speech-bubble line",
      "imagePrompt": "describe subject, pose, setting, and lighting in natural sentences (pure illustration scene, keep free of text or speech bubbles)",
      "choices": [{ "label": "funny action button text", "nextNodeId": "2a" }],
      "isEnding": false,
      "endingTag": "only on 5a, 5b, 5c"
    }
  ]
}

Keep humor playful, family-friendly, and sharp. Keep all 9 nodes tight and readable.
Stay grounded in the user's premise without inserting unrelated random objects.
Never label a choice "Continue" — write a vivid 3-6 word action instead.`;

function getGroq(): Groq {
  return new Groq({ apiKey: process.env.GROQ_API_KEY });
}

const LANGUAGE_NAMES: Record<StoryLanguage, string> = {
  en: "English",
  ml: "Malayalam (in Malayalam script)",
  ta: "Tamil (in Tamil script)",
  kn: "Kannada (in Kannada script)",
  hi: "Hindi (in Devanagari script)",
  te: "Telugu (in Telugu script)",
  bn: "Bengali (in Bengali script)",
  mr: "Marathi (in Devanagari script)",
};

export async function generateStoryScript(
  input: CreateStoryInput
): Promise<StoryGraph> {
  const groq = getGroq();
  const model = process.env.GROQ_MODEL || "openai/gpt-oss-20b";
  const langCode: StoryLanguage = input.language || "en";
  const languageName = LANGUAGE_NAMES[langCode] || LANGUAGE_NAMES.en;

  const userPrompt = [
    `Story language: ${languageName}`,
    `Hero name: ${input.heroName}`,
    `Hero appearance: ${input.heroLook}`,
    `Premise: ${input.premise}`,
    `Genre / vibe: ${input.genre}`,
    `Art style: ${input.artStyle}`,
    langCode === "en"
      ? `Write all story text in natural English.`
      : `Write zineTitle, title, caption, dialogue, choices[].label, and endingTag in natural, everyday ${languageName}. Keep JSON keys, node IDs, nextNodeId values, characterBible, and imagePrompt strictly in English.`,
    `Return all 9 nodes matching the exact graph structure.`,
  ].join("\n");

  let lastError = "";
  let badDraft = "";

  for (let attempt = 0; attempt < 2; attempt++) {
    const messages: Groq.Chat.ChatCompletionMessageParam[] = [
      { role: "system", content: SYSTEM_PROMPT },
      { role: "user", content: userPrompt },
    ];

    if (attempt === 1 && lastError) {
      messages.push(
        { role: "assistant", content: badDraft },
        {
          role: "user",
          content: `Your JSON failed validation: ${lastError}. Fix it and return valid strict JSON with all 9 nodes. Keep story text in ${languageName}, and keep JSON keys, node IDs, nextNodeId values, characterBible, and imagePrompt in English.`,
        }
      );
    }

    const completion = await groq.chat.completions.create({
      model,
      messages,
      temperature: attempt === 0 ? 0.6 : 0.25,
      max_completion_tokens: 4096,
      response_format: { type: "json_object" },
    });

    const content = completion.choices[0]?.message?.content || "{}";
    badDraft = content;

    let parsedJson: unknown;
    try {
      parsedJson = JSON.parse(content);
    } catch {
      lastError = "Output was not valid JSON";
      continue;
    }

    const checked = validateStoryGraph(parsedJson);
    if (checked.ok) return checked.data;
    lastError = checked.reason;
  }

  throw new Error(`Story script generation failed: ${lastError}`);
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function makeMockPanelSvg(
  nodeId: string,
  title: string,
  subtitle = "Add CLOUDFLARE_ACCOUNT_ID & TOKEN in api/.env"
): string {
  const colors: Record<string, [string, string]> = {
    "1": ["#FDE047", "#F97316"],
    "2a": ["#67E8F9", "#3B82F6"],
    "2b": ["#C4B5FD", "#EC4899"],
    "3": ["#FCA5A5", "#EF4444"],
    "4a": ["#86EFAC", "#10B981"],
    "4b": ["#FCD34D", "#D97706"],
    "5a": ["#F9A8D4", "#9333EA"],
    "5b": ["#A7F3D0", "#0D9488"],
    "5c": ["#BFDBFE", "#4F46E5"],
  };
  const [c1, c2] = colors[nodeId] || ["#FDE047", "#F97316"];
  const safeTitle = escapeXml(title);
  const safeSubtitle = escapeXml(subtitle);

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="800" viewBox="0 0 800 800">
    <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="${c1}"/><stop offset="100%" stop-color="${c2}"/></linearGradient></defs>
    <rect width="800" height="800" fill="url(#g)"/>
    <rect x="28" y="28" width="744" height="744" rx="24" fill="none" stroke="#111" stroke-width="14"/>
    <text x="400" y="340" text-anchor="middle" font-family="Arial, sans-serif" font-weight="900" font-size="120" fill="#111" opacity="0.2">PANEL ${nodeId.toUpperCase()}</text>
    <text x="400" y="450" text-anchor="middle" font-family="Arial, sans-serif" font-weight="800" font-size="40" fill="#111">${safeTitle}</text>
    <text x="400" y="510" text-anchor="middle" font-family="Arial, sans-serif" font-size="22" fill="#222">${safeSubtitle}</text>
  </svg>`;

  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

function buildComicPrompt(params: {
  artStyle: string;
  characterBible: string;
  imagePrompt: string;
}): string {
  return [
    `${params.artStyle} comic panel illustration.`,
    `Main character: ${params.characterBible}.`,
    params.imagePrompt,
    `Bold expressive linework, vibrant palette, crisp focus, pure visual artwork without text or speech bubbles.`,
  ]
    .join(" ")
    .slice(0, 2000);
}

function getCloudflareSteps(): number {
  const parsed = Number(process.env.CLOUDFLARE_FLUX_STEPS);
  if (!Number.isFinite(parsed) || parsed <= 0) return 3;
  return Math.min(8, Math.max(1, Math.round(parsed)));
}

export async function generatePanelImage(params: {
  nodeId: string;
  title: string;
  artStyle: string;
  characterBible: string;
  imagePrompt: string;
}): Promise<string> {
  const prompt = buildComicPrompt(params);
  const accountId = process.env.CLOUDFLARE_ACCOUNT_ID;
  const apiToken = process.env.CLOUDFLARE_API_TOKEN;

  if (accountId && apiToken) {
    const steps = getCloudflareSteps();

    try {
      const res = await fetch(
        `https://api.cloudflare.com/client/v4/accounts/${accountId}/ai/run/@cf/black-forest-labs/flux-1-schnell`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${apiToken}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ prompt, steps }),
          signal: AbortSignal.timeout(30_000),
        }
      );

      if (!res.ok) {
        const errText = await res.text();
        if (
          res.status === 429 ||
          /quota|neuron|limit|exceeded/i.test(errText)
        ) {
          console.warn(
            `Cloudflare daily quota hit on panel ${params.nodeId}; using SVG fallback.`
          );
          return makeMockPanelSvg(
            params.nodeId,
            params.title,
            "Daily free art quota reached — resets 5:30 AM IST"
          );
        }
        throw new Error(
          `Cloudflare panel ${params.nodeId} failed (${res.status}): ${errText}`
        );
      }

      const json = (await res.json()) as {
        success?: boolean;
        result?: { image?: string };
        errors?: { message?: string }[];
      };

      const base64 = json.result?.image;
      if (!base64) {
        const detail = json.errors?.[0]?.message || "Empty result payload";
        throw new Error(`No image returned for panel ${params.nodeId}: ${detail}`);
      }

      return `data:image/jpeg;base64,${base64}`;
    } catch (err) {
      if (
        err instanceof Error &&
        (err.name === "TimeoutError" || err.name === "AbortError")
      ) {
        console.warn(
          `Cloudflare panel ${params.nodeId} timed out; using SVG fallback.`
        );
        return makeMockPanelSvg(
          params.nodeId,
          params.title,
          "Art request timed out — please try again shortly"
        );
      }
      throw err;
    }
  }

  if (!process.env.FAL_KEY) {
    return makeMockPanelSvg(params.nodeId, params.title);
  }

  fal.config({ credentials: process.env.FAL_KEY });

  const result = await fal.subscribe("fal-ai/flux/schnell", {
    input: {
      prompt,
      image_size: "square_hd",
      num_inference_steps: 4,
      num_images: 1,
      enable_safety_checker: true,
    },
  });

  const url = result.data.images?.[0]?.url;
  if (!url) throw new Error(`No image returned for panel ${params.nodeId}`);
  return url;
}