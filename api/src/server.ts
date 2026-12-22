// api/src/server.ts
import "dotenv/config";
import crypto from "crypto";
import express from "express";
import cors from "cors";
import mongoose, { Schema } from "mongoose";
import { CreateStoryInputSchema } from "./schema.js";
import { generatePanelImage, generateStoryScript } from "./storyGen.js";

const StoryNodeDbSchema = new Schema(
  {
    id: { type: String, required: true },
    title: { type: String, required: true },
    caption: { type: String, required: true },
    dialogue: String,
    imagePrompt: { type: String, required: true },
    imageUrl: String,
    choices: [{ label: String, nextNodeId: String }],
    isEnding: { type: Boolean, default: false },
    endingTag: String,
  },
  { _id: false }
);

const StorySchema = new Schema(
  {
    slug: { type: String, required: true, unique: true, index: true },
    zineTitle: { type: String, required: true },
    heroName: { type: String, required: true },
    genre: { type: String, required: true },
    artStyle: { type: String, required: true },
    characterBible: { type: String, required: true },
    status: {
      type: String,
      enum: ["preview", "generating", "ready", "failed"],
      default: "preview",
    },
    unlocked: { type: Boolean, default: false },
    nodesCompleted: { type: Number, default: 0 },
    totalNodes: { type: Number, default: 9 },
    nodes: [StoryNodeDbSchema],
  },
  { timestamps: true }
);

const Story = mongoose.models.Story || mongoose.model("Story", StorySchema);

const app = express();
app.use(cors({ origin: process.env.FRONTEND_URL || "http://localhost:3000" }));
app.use(express.json({ limit: "1mb" }));

async function runRemainingPanels(storyId: string) {
  try {
    const doc = await Story.findById(storyId);
    if (!doc) return;

    const pending = doc.nodes.filter((n: { imageUrl?: string }) => !n.imageUrl);
    const BATCH_SIZE = 2;

    for (let i = 0; i < pending.length; i += BATCH_SIZE) {
      const batch = pending.slice(i, i + BATCH_SIZE);
      const results = await Promise.allSettled(
        batch.map(async (node: {
          id: string;
          title: string;
          imagePrompt: string;
        }) => {
          const url = await generatePanelImage({
            nodeId: node.id,
            title: node.title,
            artStyle: doc.artStyle,
            characterBible: doc.characterBible,
            imagePrompt: node.imagePrompt,
          });
          return { id: node.id, url };
        })
      );

      for (const r of results) {
        if (r.status === "fulfilled") {
          const target = doc.nodes.find((n: { id: string }) => n.id === r.value.id);
          if (target) target.imageUrl = r.value.url;
        }
      }

      doc.nodesCompleted = doc.nodes.filter(
        (n: { imageUrl?: string }) => Boolean(n.imageUrl)
      ).length;
      doc.markModified("nodes");
      await doc.save();
    }

    doc.status = doc.nodesCompleted === doc.totalNodes ? "ready" : "failed";
    await doc.save();
  } catch (err) {
    console.error("Background generation error:", err);
    await Story.findByIdAndUpdate(storyId, { status: "failed" });
  }
}

app.post("/api/stories/preview", async (req, res) => {
  try {
    const parsed = CreateStoryInputSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message });
    }

    const input = parsed.data;
    const graph = await generateStoryScript(input);
    const firstNode = graph.nodes.find((n) => n.id === "1")!;
    const firstImage = await generatePanelImage({
      nodeId: "1",
      title: firstNode.title,
      artStyle: input.artStyle,
      characterBible: graph.characterBible,
      imagePrompt: firstNode.imagePrompt,
    });

    const slug = `${input.heroName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "") || "hero"}-${crypto.randomBytes(3).toString("hex")}`;

    const doc = await Story.create({
      slug,
      zineTitle: graph.zineTitle,
      heroName: input.heroName,
      genre: input.genre,
      artStyle: input.artStyle,
      characterBible: graph.characterBible,
      status: "preview",
      unlocked: false,
      nodesCompleted: 1,
      totalNodes: graph.nodes.length,
      nodes: graph.nodes.map((n) =>
        n.id === "1" ? { ...n, imageUrl: firstImage } : n
      ),
    });

    return res.status(201).json({ id: String(doc._id), slug: doc.slug });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Failed to build preview zine" });
  }
});

const allowedOrigins = (process.env.FRONTEND_URL || "http://localhost:3000")
  .split(",")
  .map((origin) => origin.trim().replace(/\/+$/, ""))
  .filter(Boolean);

app.use(
  cors({
    origin(origin, callback) {
      // Allow direct browser loads, curl, and server-to-server calls
      if (!origin) return callback(null, true);

      const normalized = origin.replace(/\/+$/, "");
      if (allowedOrigins.includes(normalized)) {
        return callback(null, true);
      }

      console.warn(`CORS blocked origin: ${normalized}`);
      return callback(null, false);
    },
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);

app.get("/api/stories", async (req, res) => {
  try {
    const rawLimit = Number(req.query.limit);
    const limit =
      Number.isFinite(rawLimit) && rawLimit > 0
        ? Math.min(50, Math.round(rawLimit))
        : 24;

    const rows = await Story.aggregate([
      { $sort: { createdAt: -1 } },
      { $limit: limit },
      {
        $project: {
          slug: 1,
          zineTitle: 1,
          heroName: 1,
          genre: 1,
          status: 1,
          unlocked: 1,
          nodesCompleted: 1,
          totalNodes: 1,
          createdAt: 1,
          coverImage: {
            $let: {
              vars: {
                firstPanel: {
                  $first: {
                    $filter: {
                      input: "$nodes",
                      as: "n",
                      cond: { $eq: ["$$n.id", "1"] },
                    },
                  },
                },
              },
              in: "$$firstPanel.imageUrl",
            },
          },
        },
      },
    ]);

    const items = rows.map(
      (r: {
        _id: unknown;
        slug: string;
        zineTitle: string;
        heroName: string;
        genre: string;
        status: string;
        unlocked: boolean;
        nodesCompleted: number;
        totalNodes: number;
        createdAt?: Date;
        coverImage?: string;
      }) => ({
        id: String(r._id),
        slug: r.slug,
        zineTitle: r.zineTitle,
        heroName: r.heroName,
        genre: r.genre,
        status: r.status,
        unlocked: r.unlocked,
        nodesCompleted: r.nodesCompleted,
        totalNodes: r.totalNodes,
        createdAt: r.createdAt ?? null,
        coverImage: r.coverImage ?? null,
      })
    );

    return res.json({ items });
  } catch (err) {
    console.error("Failed to list stories:", err);
    return res.status(500).json({ error: "Failed to load saved zines" });
  }
});

app.get("/api/stories/:slug", async (req, res) => {
  try {
    const doc = await Story.findOne({ slug: req.params.slug }).lean();
    if (!doc) return res.status(404).json({ error: "Zine not found" });

type RawStoryNode = {
      id: string;
      title: string;
      caption: string;
      dialogue?: string | null;
      imagePrompt?: string;
      imageUrl?: string | null;
      choices?: { label?: string | null; nextNodeId?: string | null }[];
      isEnding?: boolean;
      endingTag?: string | null;
    };

    const allNodes = (doc.nodes ?? []) as RawStoryNode[];
    const stripPrompt = ({ imagePrompt: _p, ...rest }: RawStoryNode) => rest;

    // Gate locked nodes server-side so unpaid users only see Panel 1 + choices
    const safeNodes = doc.unlocked
      ? allNodes.map(stripPrompt)
      : allNodes.filter((n) => n.id === "1").map(stripPrompt);

    return res.json({
      id: String(doc._id),
      slug: doc.slug,
      zineTitle: doc.zineTitle,
      heroName: doc.heroName,
      genre: doc.genre,
      status: doc.status,
      unlocked: doc.unlocked,
      nodesCompleted: doc.nodesCompleted,
      totalNodes: doc.totalNodes,
      nodes: safeNodes,
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Failed to load zine" });
  }
});

app.get("/api/stories/:id/status", async (req, res) => {
  try {
    const doc = await Story.findById(req.params.id)
      .select("status unlocked nodesCompleted totalNodes")
      .lean();
    if (!doc) return res.status(404).json({ error: "Zine not found" });
    return res.json(doc);
  } catch {
    return res.status(400).json({ error: "Invalid story id" });
  }
});

// Dev-only shortcut: replace with verified Razorpay/Dodo webhook before launch
app.post("/api/stories/:id/unlock-dev", async (req, res) => {
  if (process.env.ALLOW_DEV_UNLOCK !== "true") {
    return res.status(403).json({ error: "Dev unlock disabled" });
  }
  const updated = await Story.findOneAndUpdate(
    { _id: req.params.id },
    { $set: { unlocked: true, status: "generating" } },
    { new: true }
  );
  if (!updated) return res.status(404).json({ error: "Zine not found" });

  // Fire background panel generator without blocking HTTP response
  void runRemainingPanels(String(updated._id));
  return res.status(202).json({ ok: true, status: "generating" });
});

app.get("/health", (_req, res) => res.json({ ok: true }));

const PORT = Number(process.env.PORT) || 5000;
mongoose
  .connect(process.env.MONGODB_URI!)
  .then(() => {
    app.listen(PORT, "0.0.0.0", () => {
  console.log(`API running on http://0.0.0.0:${PORT}`);
});
  })
  .catch((err) => {
    console.error("MongoDB connection failed:", err);
    process.exit(1);
  });