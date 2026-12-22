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
import { getOrCreateOwnerId } from "@/lib/ownerId";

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
  const [unlocking, setUnlocking] = useState(false);
  const [unlockError, setUnlockError] = useState("");
  const [copied, setCopied] = useState(false);
  const [gagIndex, setGagIndex] = useState(0);
  const [foundEndings, setFoundEndings] = useState<string[]>([]);

  const storageKey = `zine-endings-${zine.slug}`;
  const currentNode =
    zine.nodes.find((n) => n.id === currentId) || zine.nodes[0];

  const isGenerating = zine.status === "generating";
  const isFailed = zine.status === "failed";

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

    let cancelled = false;

    const gagTimer = setInterval(
      () => setGagIndex((i) => (i + 1) % LOADING_GAGS.length),
      1800
    );

    const pollTimer = setInterval(async () => {
      try {
        const res = await fetch(`${API}/api/stories/${zine.id}/status`);
        if (!res.ok || cancelled) return;
        const data = await res.json();

        if (data.status === "ready" || data.status === "failed") {
          const fullRes = await fetch(`${API}/api/stories/${zine.slug}`);
          if (fullRes.ok && !cancelled) {
            const fullData = await fullRes.json();
            setZine(fullData);
          }
          // If fullRes fails, leave status as "generating" so the next poll retries
          return;
        }

        if (!cancelled) {
          setZine((prev) => ({ ...prev, ...data }));
        }
      } catch {
        /* ignore transient poll error */
      }
    }, 2000);

    return () => {
      cancelled = true;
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
    if (!zine.unlocked) {
      setShowUnlockPrompt(true);
      return;
    }
    const targetReady = zine.nodes.some((n) => n.id === choice.nextNodeId);
    if (zine.status !== "ready" || !targetReady) return;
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

  async function handleUnlock() {
    if (unlocking) return;
    setUnlocking(true);
    setUnlockError("");

    try {
      // Free demo mode: swap this fetch for Razorpay order -> Checkout -> verify later
      const ownerId = getOrCreateOwnerId();
      const res = await fetch(`${API}/api/stories/${zine.id}/unlock-dev`, {
        method: "POST",
        headers: ownerId ? { "X-Owner-Id": ownerId } : undefined,
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(
          data.error ||
            "Could not unlock right now. Please try again in a minute."
        );
      }

      setShowUnlockPrompt(false);
      setZine((prev) => ({ ...prev, unlocked: true, status: "generating" }));
    } catch (err) {
      setUnlockError(
        err instanceof Error ? err.message : "Could not unlock this zine."
      );
    } finally {
      setUnlocking(false);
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
              {currentNode.choices.map((choice) => {
                const targetReady = zine.nodes.some(
                  (n) => n.id === choice.nextNodeId
                );
                const isWaiting =
                  zine.unlocked &&
                  (isGenerating || (zine.status === "ready" && !targetReady));
                const isUnavailable = zine.unlocked && isFailed;
                const isDisabled = isWaiting || isUnavailable;

                return (
                  <button
                    key={choice.nextNodeId}
                    type="button"
                    disabled={isDisabled}
                    aria-busy={isWaiting}
                    onClick={() => handleChoice(choice)}
                    className={
                      isDisabled
                        ? "flex w-full cursor-not-allowed items-center justify-between gap-2 rounded-2xl border-2 border-zinc-400 bg-zinc-100 px-4 py-3 text-left text-sm font-black text-zinc-500 opacity-75"
                        : "flex w-full items-center justify-between gap-2 rounded-2xl border-2 border-zinc-900 bg-yellow-200 px-4 py-3 text-left text-sm font-black shadow-[3px_3px_0_#18181b] transition hover:-translate-y-0.5 hover:bg-yellow-300"
                    }
                  >
                    <span>{choice.label}</span>
                    {!zine.unlocked ? (
                      <Lock className="h-4 w-4 shrink-0" />
                    ) : isWaiting ? (
                      <Loader2 className="h-4 w-4 shrink-0 animate-spin text-zinc-500" />
                    ) : null}
                  </button>
                );
              })}

              {zine.unlocked && isGenerating && (
                <p className="text-center text-xs font-bold text-zinc-500">
                  Finishing comic pages — options unlock automatically when
                  ready.
                </p>
              )}

              {zine.unlocked && isFailed && (
                <div className="space-y-2 rounded-2xl border-2 border-red-600 bg-red-50 p-3 text-xs font-bold text-red-800">
                  <p>
                    Some panels did not finish generating (
                    {zine.nodesCompleted}/{zine.totalNodes}).
                  </p>
                  {unlockError && (
                    <p className="text-red-700">{unlockError}</p>
                  )}
                  <button
                    type="button"
                    disabled={unlocking}
                    onClick={handleUnlock}
                    className="inline-flex items-center gap-1.5 rounded-xl border-2 border-zinc-900 bg-white px-3 py-1.5 text-xs font-black text-zinc-900 hover:bg-amber-100 disabled:opacity-60"
                  >
                    {unlocking ? (
                      <>
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        Retrying...
                      </>
                    ) : (
                      "Retry Missing Panels"
                    )}
                  </button>
                </div>
              )}
            </div>
          )}

          {zine.unlocked && zine.status === "ready" && (
            <Link
              href={`/z/${zine.slug}/print`}
              onClick={stopSpeech}
              className="inline-flex items-center gap-1.5 rounded-xl border-2 border-zinc-900 bg-white px-3 py-2 text-sm font-black hover:bg-amber-100"
            >
              <Printer className="h-4 w-4" /> Export PDF
            </Link>
          )}

          {showUnlockPrompt && !zine.unlocked && (
            <div className="space-y-2.5 rounded-2xl border-2 border-zinc-900 bg-orange-100 p-4">
              <p className="text-sm font-black">
                Unlock all 9 comic panels &amp; 3 playable endings
              </p>
              <p className="text-xs font-medium text-zinc-700">
                Currently free to try in demo mode. Remaining panels draw in the
                background (usually takes 20–40 seconds).
              </p>

              {unlockError && (
                <p className="rounded-xl border border-red-500 bg-red-50 px-3 py-2 text-xs font-bold text-red-700">
                  {unlockError}
                </p>
              )}

              <button
                onClick={handleUnlock}
                disabled={unlocking}
                className="flex w-full items-center justify-center gap-2 rounded-xl border-2 border-zinc-900 bg-orange-500 px-4 py-2.5 text-sm font-black text-white shadow-[3px_3px_0_#18181b] transition hover:bg-orange-600 disabled:opacity-60"
              >
                {unlocking ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Starting panel generation...
                  </>
                ) : (
                  "Unlock Full 9-Panel Comic (Free Demo)"
                )}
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