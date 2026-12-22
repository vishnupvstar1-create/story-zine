// api/src/schema.ts
import { z } from "zod";

export const NODE_IDS = [
  "1",
  "2a",
  "2b",
  "3",
  "4a",
  "4b",
  "5a",
  "5b",
  "5c",
] as const;

export type NodeId = (typeof NODE_IDS)[number];

const EXPECTED_NEXT: Record<NodeId, NodeId[]> = {
  "1": ["2a", "2b"],
  "2a": ["3"],
  "2b": ["3"],
  "3": ["4a", "4b"],
  "4a": ["5a", "5b"],
  "4b": ["5c"],
  "5a": [],
  "5b": [],
  "5c": [],
};

export const SUPPORTED_LANGUAGES = [
  "en",
  "ml",
  "ta",
  "kn",
  "hi",
  "te",
  "bn",
  "mr",
] as const;

export type StoryLanguage = (typeof SUPPORTED_LANGUAGES)[number];

export const CreateStoryInputSchema = z.object({
  // keep your existing heroName, heroLook, premise, genre, artStyle rules
  heroName: z.string().min(1).max(60),
  heroLook: z.string().min(1).max(300),
  premise: z.string().min(1).max(500),
  genre: z.enum(["roast", "heist", "bedtime", "noir", "scifi"]),
  artStyle: z.string().min(1).max(120),
  language: z.enum(SUPPORTED_LANGUAGES).default("en"), // <-- make sure this is here
});

export type CreateStoryInput = z.infer<typeof CreateStoryInputSchema>;

export const StoryNodeSchema = z.object({
  id: z.enum(NODE_IDS),
  title: z.string().min(1).max(60),
  caption: z.string().min(1).max(280),
  dialogue: z.string().max(140).optional(),
  language: z.enum(SUPPORTED_LANGUAGES).default("en"),
  imagePrompt: z.string().min(10).max(320),
  choices: z.array(
    z.object({
      label: z.string().min(1).max(70),
      nextNodeId: z.enum(NODE_IDS),
    })
  ),
  isEnding: z.boolean(),
  endingTag: z.string().max(50).optional(),
});

export const StoryGraphSchema = z.object({
  zineTitle: z.string().min(1).max(80),
  characterBible: z.string().min(10).max(300),
  nodes: z.array(StoryNodeSchema).length(9),
});

export type StoryGraph = z.infer<typeof StoryGraphSchema>;

export function validateStoryGraph(
  raw: unknown
): { ok: true; data: StoryGraph } | { ok: false; reason: string } {
  const parsed = StoryGraphSchema.safeParse(raw);
  if (!parsed.success) {
    const reason = parsed.error.issues
      .map((i) => `${i.path.join(".")}: ${i.message}`)
      .join("; ");
    return { ok: false, reason };
  }

  const seen = new Set<string>();
  for (const node of parsed.data.nodes) {
    if (seen.has(node.id)) {
      return { ok: false, reason: `Duplicate node id: ${node.id}` };
    }
    seen.add(node.id);

    const expected = EXPECTED_NEXT[node.id];
    const actual = node.choices.map((c) => c.nextNodeId);
    const matches =
      expected.length === actual.length &&
      expected.every((target) => actual.includes(target));

    if (!matches) {
      return {
        ok: false,
        reason: `Node "${node.id}" must link to [${expected.join(", ")}], got [${actual.join(", ")}]`,
      };
    }

    const shouldEnd = expected.length === 0;
    if (node.isEnding !== shouldEnd) {
      return {
        ok: false,
        reason: `Node "${node.id}" has isEnding=${node.isEnding}, expected ${shouldEnd}`,
      };
    }
  }

  return { ok: true, data: parsed.data };
}

