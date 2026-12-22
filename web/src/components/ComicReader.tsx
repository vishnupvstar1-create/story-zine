"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Volume2,
  Square,
  RotateCcw,
  Share2,
  Lock,
  ArrowLeft,
  Loader2,
  Trophy,
  Check,
  Home,
  BookOpen,
  Printer,
} from "lucide-react";

const API = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

const LOADING_GAGS = [
  "Inking suspicious eyebrows...",
  "Arguing with the villain...",
  "Adding dramatic speed lines...",
  "Hiding the plot twist...",
];

const SPEECH_LOCALE_MAP: Record<string, string> = {
  en: "en-IN",
  ml: "ml-IN",
  ta: "ta-IN",
  kn: "kn-IN",
  hi: "hi-IN",
  te: "te-IN",
  bn: "bn-IN",
  mr: "mr-IN",
};

interface StoryChoice {
  label: string;
  nextNodeId: string;
}

interface StoryNode {
  id: string;
  title: string;
  caption: string;
  dialogue?: string;
  imageUrl?: string;
  choices: StoryChoice[];
  isEnding: boolean;
  endingTag?: string;
}

export interface ZinePayload {
  id: string;
  slug: string;
  zineTitle: string;
  heroName: string;
  language?: string;
  status: "preview" | "generating" | "ready" | "failed";
  unlocked: boolean;
  nodesCompleted: number;
  totalNodes: number;
  nodes: StoryNode[];
}

export function ComicReader({ initialZine }: { initialZine: ZinePayload }) {
  const [zine, setZine] = useState<ZinePayload>(initialZine);
  const [currentId, setCurrentId] = useState("1");
  const [history, setHistory] = useState<string[]>([]);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [showUnlockPrompt, setShowUnlockPrompt] = useState(false);
  const [copied, setCopied] = useState(false);
  const [gagIndex, setGagIndex] = useState(0);
  const [foundEndings, setFoundEndings] = useState<string[]>([]);

  const storageKey = `zine-endings-${zine.slug}`;
  const currentNode =
    zine.nodes.find((n) => n.id === currentId) || zine.nodes[0];

  const stopSpeech = useCallback(() => {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
  }, []);

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey) || "[]");
      if (Array.isArray(saved)) setFoundEndings(saved);
    } catch {
      /* ignore */
    }
    return () => stopSpeech();
  }, [storageKey, stopSpeech]);

  // Track unlocked endings locally for replay gamification
  useEffect(() => {
    if (!currentNode?.isEnding) return;
    setFoundEndings((prev) => {
      if (prev.includes(currentNode.id)) return prev;
      const next = [...prev, currentNode.id];
      localStorage.setItem(storageKey, JSON.stringify(next));
      return next;
    });
  }, [currentNode, storageKey]);

  // Poll backend while remaining panels generate
  useEffect(() => {
    if (zine.status !== "generating") return;

    const gagTimer = setInterval(
      () => setGagIndex((i) => (i + 1) % LOADING_GAGS.length),
      1800
    );

    const pollTimer = setInterval(async () => {
      const res = await fetch(`${API}/api/stories/${zine.id}/status`);
      if (!res.ok) return;
      const data = await res.json();
      setZine((prev) => ({ ...prev, ...data }));

      if (data.status === "ready" || data.status === "failed") {
        const fullRes = await fetch(`${API}/api/stories/${zine.slug}`);
        if (fullRes.ok) {
          const fullData = await fullRes.json();
          setZine(fullData);
        }
      }
    }, 2000);

    return () => {
      clearInterval(gagTimer);
      clearInterval(pollTimer);
    };
  }, [zine.status, zine.id, zine.slug]);

  function toggleNarration() {
    if (
      typeof window === "undefined" ||
      !("speechSynthesis" in window) ||
      !currentNode
    ) {
      return;
    }

    if (isSpeaking) {
      stopSpeech();
      return;
    }

    stopSpeech();

    const text = currentNode.dialogue
      ? `${currentNode.caption} "${currentNode.dialogue}"`
      : currentNode.caption;

    const langCode = zine.language || "en";
    const targetLang = SPEECH_LOCALE_MAP[langCode] || "en-IN";
    const shortLang = targetLang.split("-")[0];
    const voices = window.speechSynthesis.getVoices();

    const matchedVoice =
      voices.find((v) => v.lang.toLowerCase() === targetLang.toLowerCase()) ||
      voices.find((v) => v.lang.toLowerCase().startsWith(`${shortLang}-`)) ||
      voices.find((v) => v.lang.toLowerCase() === shortLang);

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = targetLang;
    if (matchedVoice) utterance.voice = matchedVoice;
    utterance.rate = langCode === "en" ? 1.02 : 0.95;
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);

    setIsSpeaking(true);
    window.speechSynthesis.speak(utterance);
  }

  function handleChoice(choice: StoryChoice) {
    stopSpeech();
    if (!zine.unlocked || zine.status !== "ready") {
      setShowUnlockPrompt(true);
      return;
    }
    setHistory((h) => [...h, currentId]);
    setCurrentId(choice.nextNodeId);
  }

  function handleBack() {
    stopSpeech();
    if (history.length === 0) return;
    const prevId = history[history.length - 1];
    setHistory((h) => h.slice(0, -1));
    setCurrentId(prevId);
  }

  function handleRestart() {
    stopSpeech();
    setHistory([]);
    setCurrentId("1");
  }

  async function handleDevUnlock() {
    const res = await fetch(`${API}/api/stories/${zine.id}/unlock-dev`, {
      method: "POST",
    });
    if (res.ok) {
      setShowUnlockPrompt(false);
      setZine((prev) => ({ ...prev, unlocked: true, status: "generating" }));
    }
  }

  async function copyShareLink() {
    await navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  if (!currentNode) return null;

  return (
    <div className="mx-auto max-w-lg px-4 py-8 text-zinc-900">
      <nav className="mb-4 flex items-center justify-between gap-2">
        <Link
          href="/"
          onClick={stopSpeech}
          className="inline-flex items-center gap-1.5 rounded-xl border-2 border-zinc-900 bg-white px-3 py-1.5 text-xs font-black shadow-[3px_3px_0_#18181b] transition hover:translate-x-[1px] hover:translate-y-[1px] hover:bg-amber-100 hover:shadow-[2px_2px_0_#18181b]"
        >
          <Home className="h-3.5 w-3.5" /> Home
        </Link>

        <Link
          href="/library"
          onClick={stopSpeech}
          className="inline-flex items-center gap-1.5 rounded-xl border-2 border-zinc-900 bg-white px-3 py-1.5 text-xs font-black shadow-[3px_3px_0_#18181b] transition hover:translate-x-[1px] hover:translate-y-[1px] hover:bg-amber-100 hover:shadow-[2px_2px_0_#18181b]"
        >
          <BookOpen className="h-3.5 w-3.5" /> Library
        </Link>
      </nav>

      <div className="mb-4 flex items-center justify-between gap-2">
        <h1 className="text-xl font-black leading-tight">{zine.zineTitle}</h1>
        <span className="shrink-0 rounded-full border-2 border-zinc-900 bg-yellow-300 px-3 py-1 text-xs font-black">
          {foundEndings.length}/3 Endings
        </span>
      </div>

      <article className="overflow-hidden rounded-3xl border-4 border-zinc-900 bg-white shadow-[8px_8px_0_#18181b]">
        <div className="relative aspect-square w-full border-b-4 border-zinc-900 bg-zinc-100">
          {currentNode.imageUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={currentNode.imageUrl}
              alt={currentNode.title}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full items-center justify-center p-6 text-center font-bold text-zinc-500">
              Panel artwork loading...
            </div>
          )}

          {currentNode.dialogue && (
            <div className="absolute bottom-3 left-3 right-3 rounded-2xl border-2 border-zinc-900 bg-white/95 px-4 py-2 text-sm font-bold shadow-[3px_3px_0_#18181b]">
              &ldquo;{currentNode.dialogue}&rdquo;
            </div>
          )}
        </div>

        <div className="space-y-4 p-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-black uppercase tracking-wider text-orange-600">
                Panel {currentNode.id.toUpperCase()}
              </p>
              <h2 className="text-lg font-black">{currentNode.title}</h2>
            </div>

            <button
              onClick={toggleNarration}
              className="flex shrink-0 items-center gap-1.5 rounded-xl border-2 border-zinc-900 bg-amber-100 px-3 py-1.5 text-xs font-black hover:bg-amber-200"
            >
              {isSpeaking ? (
                <>
                  <Square className="h-3.5 w-3.5 fill-current" /> Stop
                </>
              ) : (
                <>
                  <Volume2 className="h-4 w-4" /> Read Aloud
                </>
              )}
            </button>
          </div>

          <p className="text-base font-medium leading-relaxed text-zinc-800">
            {currentNode.caption}
          </p>

          {zine.status === "generating" && (
            <div className="rounded-2xl border-2 border-zinc-900 bg-sky-100 p-4 text-sm font-bold">
              <div className="mb-1 flex items-center gap-2">
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>
                  {LOADING_GAGS[gagIndex]} ({zine.nodesCompleted}/
                  {zine.totalNodes})
                </span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full border border-zinc-900 bg-white">
                <div
                  className="h-full bg-orange-400 transition-all"
                  style={{
                    width: `${Math.round(
                      (zine.nodesCompleted / zine.totalNodes) * 100
                    )}%`,
                  }}
                />
              </div>
            </div>
          )}

          {currentNode.isEnding ? (
            <div className="space-y-3 rounded-2xl border-2 border-zinc-900 bg-emerald-100 p-4">
              <div className="flex items-center gap-2 font-black text-emerald-900">
                <Trophy className="h-5 w-5" />
                <span>{currentNode.endingTag || "Ending Unlocked!"}</span>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  onClick={handleRestart}
                  className="flex items-center gap-1.5 rounded-xl border-2 border-zinc-900 bg-white px-3 py-2 text-sm font-black"
                >
                  <RotateCcw className="h-4 w-4" /> Find Another Ending
                </button>
                <button
                  onClick={copyShareLink}
                  className="flex items-center gap-1.5 rounded-xl border-2 border-zinc-900 bg-zinc-900 px-3 py-2 text-sm font-black text-white"
                >
                  {copied ? (
                    <>
                      <Check className="h-4 w-4" /> Link Copied!
                    </>
                  ) : (
                    <>
                      <Share2 className="h-4 w-4" /> Share Zine
                    </>
                  )}
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-2.5">
              {currentNode.choices.map((choice) => (
                <button
                  key={choice.nextNodeId}
                  onClick={() => handleChoice(choice)}
                  className="flex w-full items-center justify-between rounded-2xl border-2 border-zinc-900 bg-yellow-200 px-4 py-3 text-left text-sm font-black shadow-[3px_3px_0_#18181b] transition hover:-translate-y-0.5 hover:bg-yellow-300"
                >
                  <span>{choice.label}</span>
                  {!zine.unlocked && <Lock className="h-4 w-4 shrink-0" />}
                </button>
              ))}
            </div>
          )}

          {zine.unlocked && (
            <Link
              href={`/z/${zine.slug}/print`}
              onClick={stopSpeech}
              className="inline-flex items-center gap-1.5 rounded-xl border-2 border-zinc-900 bg-white px-3 py-2 text-sm font-black hover:bg-amber-100"
            >
              <Printer className="h-4 w-4" /> Export PDF
            </Link>
          )}

          {showUnlockPrompt && !zine.unlocked && (
            <div className="space-y-2 rounded-2xl border-2 border-zinc-900 bg-orange-100 p-4">
              <p className="text-sm font-black">
                Unlock all 9 comic panels &amp; 3 playable endings!
              </p>
              <button
                onClick={handleDevUnlock}
                className="w-full rounded-xl border-2 border-zinc-900 bg-orange-500 px-4 py-2.5 text-sm font-black text-white shadow-[3px_3px_0_#18181b]"
              >
                Unlock Now (Dev Test — Swap for Razorpay / Dodo)
              </button>
            </div>
          )}
        </div>
      </article>

      {history.length > 0 && (
        <button
          onClick={handleBack}
          className="mt-4 flex items-center gap-1.5 text-sm font-bold text-zinc-700 hover:text-zinc-950"
        >
          <ArrowLeft className="h-4 w-4" /> Previous Panel
        </button>
      )}
    </div>
  );
}