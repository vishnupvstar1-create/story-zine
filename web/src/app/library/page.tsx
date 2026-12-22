"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  BookOpen,
  Printer,
  Plus,
  Loader2,
  Link2,
  Check,
  MessageCircle,
} from "lucide-react";
import { getOrCreateOwnerId } from "@/lib/ownerId";

const API = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

interface StorySummary {
  id: string;
  slug: string;
  zineTitle: string;
  heroName: string;
  genre: string;
  status: string;
  unlocked: boolean;
  nodesCompleted: number;
  totalNodes: number;
  createdAt: string | null;
  coverImage: string | null;
}

export default function LibraryPage() {
  const [items, setItems] = useState<StorySummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    const ownerId = getOrCreateOwnerId();

    fetch(`${API}/api/stories`, {
      headers: ownerId ? { "X-Owner-Id": ownerId } : undefined,
    })
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Could not load library");
        setItems(data.items || []);
      })
      .catch((err) =>
        setError(err instanceof Error ? err.message : "Failed to load library")
      )
      .finally(() => setLoading(false));
  }, []);

  async function handleCopyLink(slug: string, id: string) {
    const url = `${window.location.origin}/z/${slug}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedId(id);
      setTimeout(() => {
        setCopiedId((prev) => (prev === id ? null : prev));
      }, 1800);
    } catch {
      window.prompt("Copy this zine link:", url);
    }
  }

  function handleWhatsAppShare(slug: string, zineTitle: string) {
    const url = `${window.location.origin}/z/${slug}`;
    const message = `Check out my comic "${zineTitle}" on Story Zine!\n${url}`;
    const waUrl = `https://wa.me/?text=${encodeURIComponent(message)}`;
    window.open(waUrl, "_blank", "noopener,noreferrer");
  }

  return (
    <main className="min-h-screen bg-amber-50 px-4 py-10 text-zinc-900">
      <div className="mx-auto max-w-5xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-black tracking-tight">Saved Zines</h1>
            <p className="text-sm font-bold text-zinc-700">
              Reopen any comic you generated, share its link, or export unlocked
              issues as PDF.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-xl border-2 border-zinc-900 bg-white px-4 py-2.5 text-sm font-black shadow-[4px_4px_0_#18181b] transition hover:translate-x-[1px] hover:translate-y-[1px] hover:bg-amber-100 hover:shadow-[3px_3px_0_#18181b]"
            >
              <ArrowLeft className="h-4 w-4" /> Home
            </Link>

            <Link
              href="/create"
              className="inline-flex items-center gap-2 rounded-xl border-2 border-zinc-900 bg-orange-400 px-4 py-2.5 text-sm font-black shadow-[4px_4px_0_#18181b] transition hover:translate-x-[1px] hover:translate-y-[1px] hover:shadow-[3px_3px_0_#18181b]"
            >
              <Plus className="h-4 w-4" /> Create New Zine
            </Link>
          </div>
        </div>

        {loading && (
          <div className="flex items-center gap-2 rounded-2xl border-2 border-zinc-900 bg-white p-6 font-bold">
            <Loader2 className="h-5 w-5 animate-spin" /> Loading saved zines...
          </div>
        )}

        {error && (
          <div className="rounded-2xl border-2 border-red-600 bg-red-50 p-4 font-bold text-red-700">
            {error}
          </div>
        )}

        {!loading && !error && items.length === 0 && (
          <div className="rounded-3xl border-4 border-zinc-900 bg-white p-8 text-center shadow-[6px_6px_0_#18181b]">
            <p className="font-black">No comics created yet.</p>
            <Link
              href="/create"
              className="mt-4 inline-flex items-center gap-2 rounded-xl border-2 border-zinc-900 bg-yellow-300 px-4 py-2 text-sm font-black"
            >
              Generate Your First Zine
            </Link>
          </div>
        )}

        <section className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => (
            <article
              key={item.id}
              className="flex flex-col overflow-hidden rounded-3xl border-4 border-zinc-900 bg-white shadow-[6px_6px_0_#18181b]"
            >
              <div className="relative aspect-square border-b-4 border-zinc-900 bg-zinc-100">
                {item.coverImage ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={item.coverImage}
                    alt={item.zineTitle}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full items-center justify-center text-sm font-bold text-zinc-500">
                    No cover
                  </div>
                )}
                <span className="absolute left-3 top-3 rounded-full border-2 border-zinc-900 bg-yellow-300 px-2.5 py-0.5 text-[11px] font-black uppercase">
                  {item.genre}
                </span>
                <span
                  className={`absolute right-3 top-3 rounded-full border-2 border-zinc-900 px-2.5 py-0.5 text-[11px] font-black ${
                    item.unlocked ? "bg-emerald-300" : "bg-white"
                  }`}
                >
                  {item.unlocked
                    ? `${item.nodesCompleted}/${item.totalNodes} Ready`
                    : "Preview"}
                </span>
              </div>

              <div className="flex flex-1 flex-col justify-between gap-4 p-4">
                <div>
                  <h2 className="text-lg font-black leading-snug">
                    {item.zineTitle}
                  </h2>
                  <p className="mt-0.5 text-xs font-bold text-zinc-600">
                    Hero: {item.heroName}
                  </p>
                </div>

                <div className="space-y-2">
                  <div className="flex gap-2">
                    <Link
                      href={`/z/${item.slug}`}
                      className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border-2 border-zinc-900 bg-yellow-200 px-3 py-2 text-xs font-black hover:bg-yellow-300"
                    >
                      <BookOpen className="h-3.5 w-3.5" /> Read
                    </Link>

                    {item.unlocked && (
                      <Link
                        href={`/z/${item.slug}/print`}
                        className="inline-flex items-center justify-center gap-1.5 rounded-xl border-2 border-zinc-900 bg-white px-3 py-2 text-xs font-black hover:bg-amber-100"
                      >
                        <Printer className="h-3.5 w-3.5" /> PDF
                      </Link>
                    )}
                  </div>

                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => handleCopyLink(item.slug, item.id)}
                      className="inline-flex flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border-2 border-zinc-900 bg-white px-3 py-2 text-xs font-black hover:bg-amber-100"
                    >
                      {copiedId === item.id ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-emerald-700" />{" "}
                          Copied
                        </>
                      ) : (
                        <>
                          <Link2 className="h-3.5 w-3.5" /> Copy Link
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        handleWhatsAppShare(item.slug, item.zineTitle)
                      }
                      className="inline-flex flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border-2 border-zinc-900 bg-emerald-300 px-3 py-2 text-xs font-black hover:bg-emerald-400"
                    >
                      <MessageCircle className="h-3.5 w-3.5" /> WhatsApp
                    </button>
                  </div>
                </div>
              </div>
            </article>
          ))}
        </section>
      </div>
    </main>
  );
}