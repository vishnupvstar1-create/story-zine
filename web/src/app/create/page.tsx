"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { Home, BookOpen, Sparkles, Loader2 } from "lucide-react";
import { getOrCreateOwnerId } from "@/lib/ownerId";

const API = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

const QUICK_IDEAS = [
  {
    label: "Office Chai Heist",
    heroName: "Arjun",
    heroLook: "curly hair, yellow hoodie, glasses, carrying a steel tumbler",
    premise:
      "Accidentally gets recruited into a secret midnight chai-smuggling ring during an office sprint",
    genre: "heist",
  },
  {
    label: "Detective Cat",
    heroName: "Captain Whiskers",
    heroLook: "chubby ginger tabby cat wearing a tiny trench coat and red bow tie",
    premise:
      "Investigates who stole the last pack of treats from the kitchen shelf at 2 AM",
    genre: "noir",
  },
  {
    label: "Goa Trip Roast",
    heroName: "Shanky",
    heroLook:
      "floral shirt, oversized sunglasses, flip-flops, holding a boarding pass",
    premise:
      "Promises everyone a perfectly planned Goa weekend and immediately loses the hotel address",
    genre: "roast",
  },
];

export default function CreateZinePage() {
  const router = useRouter();
  const [heroName, setHeroName] = useState("");
  const [heroLook, setHeroLook] = useState("");
  const [premise, setPremise] = useState("");
  const [genre, setGenre] = useState("roast");
  const [artStyle, setArtStyle] = useState("90s bold indie comic zine");
  const [language, setLanguage] = useState("en");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [wakingServer, setWakingServer] = useState(false);

  function applyIdea(idea: (typeof QUICK_IDEAS)[number]) {
    setHeroName(idea.heroName);
    setHeroLook(idea.heroLook);
    setPremise(idea.premise);
    setGenre(idea.genre);
    setError("");
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    setWakingServer(false);
    const wakeTimer = setTimeout(() => setWakingServer(true), 6000);

    try {
      const res = await fetch(`${API}/api/stories/preview`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Owner-Id": getOrCreateOwnerId(),
        },
        body: JSON.stringify({
          language,
          heroName,
          heroLook,
          premise,
          genre,
          artStyle,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not create preview");
      router.push(`/z/${data.slug}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      clearTimeout(wakeTimer);
      setWakingServer(false);
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-amber-50 px-4 py-10 text-zinc-900 sm:px-6 sm:py-12">
      <div className="mx-auto max-w-3xl space-y-6">
        <nav className="flex items-center justify-between gap-3">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-xl border-2 border-zinc-900 bg-white px-4 py-2 text-sm font-black shadow-[3px_3px_0_#18181b] transition hover:translate-x-[1px] hover:translate-y-[1px] hover:bg-amber-100 hover:shadow-[2px_2px_0_#18181b]"
          >
            <Home className="h-4 w-4" /> Home
          </Link>

          <Link
            href="/library"
            className="inline-flex items-center gap-1.5 rounded-xl border-2 border-zinc-900 bg-white px-4 py-2 text-sm font-black shadow-[3px_3px_0_#18181b] transition hover:translate-x-[1px] hover:translate-y-[1px] hover:bg-amber-100 hover:shadow-[2px_2px_0_#18181b]"
          >
            <BookOpen className="h-4 w-4" /> Library
          </Link>
        </nav>

        <section className="rounded-3xl border-4 border-zinc-900 bg-white p-6 shadow-[8px_8px_0_#18181b] sm:p-10">
          <div className="mb-8 space-y-3">
            <div className="inline-flex items-center gap-2 rounded-full border-2 border-zinc-900 bg-yellow-300 px-3 py-1 text-xs font-black uppercase tracking-wider">
              <Sparkles className="h-4 w-4" />
              Comic Builder
            </div>

            <h1 className="text-3xl font-black leading-tight tracking-tight sm:text-4xl">
              Create Your Interactive Story Zine
            </h1>

            <p className="max-w-2xl text-base font-medium leading-relaxed text-zinc-700">
              Describe your hero and a funny plot to generate a 9-panel talking
              comic with branching choices and 3 replayable endings.
            </p>

            <div className="flex flex-wrap items-center gap-2 pt-2">
              <span className="text-xs font-black uppercase tracking-wide text-zinc-500">
                Quick fill:
              </span>
              {QUICK_IDEAS.map((idea) => (
                <button
                  key={idea.label}
                  type="button"
                  onClick={() => applyIdea(idea)}
                  className="rounded-full border-2 border-zinc-900 bg-amber-100 px-3 py-1 text-xs font-black transition hover:bg-yellow-300"
                >
                  {idea.label}
                </button>
              ))}
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="grid gap-5 sm:grid-cols-2">
              <label className="block">
                <span className="mb-2 block text-base font-black">
                  Hero Name
                </span>
                <input
                  required
                  value={heroName}
                  onChange={(e) => setHeroName(e.target.value)}
                  placeholder="e.g., Arjun or Captain Whiskers"
                  className="w-full rounded-xl border-2 border-zinc-900 px-4 py-3 text-base font-medium focus:outline-none focus:ring-2 focus:ring-orange-400"
                />
              </label>

              <label className="block">
                <span className="mb-2 block text-base font-black">Vibe</span>
                <select
                  value={genre}
                  onChange={(e) => setGenre(e.target.value)}
                  className="w-full rounded-xl border-2 border-zinc-900 bg-white px-4 py-3 text-base font-medium focus:outline-none focus:ring-2 focus:ring-orange-400"
                >
                  <option value="roast">Friend Roast</option>
                  <option value="heist">Goofy Heist</option>
                  <option value="bedtime">Kids Bedtime</option>
                  <option value="noir">Pet / Mystery Noir</option>
                  <option value="scifi">Absurd Sci-Fi</option>
                </select>
              </label>
            </div>

            <label className="block">
              <span className="mb-2 block text-base font-black">
                What do they look like?
              </span>
              <input
                required
                value={heroLook}
                onChange={(e) => setHeroLook(e.target.value)}
                placeholder="e.g., curly hair, yellow hoodie, oversized sunglasses, holding a samosa"
                className="w-full rounded-xl border-2 border-zinc-900 px-4 py-3 text-base font-medium focus:outline-none focus:ring-2 focus:ring-orange-400"
              />
            </label>

            <label className="block">
              <span className="mb-2 block text-base font-black">
                Goofy Premise
              </span>
              <textarea
                required
                rows={4}
                value={premise}
                onChange={(e) => setPremise(e.target.value)}
                placeholder="e.g., Accidentally joins a secret midnight tea-smuggling ring during an office trip"
                className="w-full rounded-xl border-2 border-zinc-900 px-4 py-3 text-base font-medium focus:outline-none focus:ring-2 focus:ring-orange-400"
              />
            </label>

            <label className="block">
              <span className="mb-2 block text-base font-black">Art Style</span>
              <select
                value={artStyle}
                onChange={(e) => setArtStyle(e.target.value)}
                className="w-full rounded-xl border-2 border-zinc-900 bg-white px-4 py-3 text-base font-medium focus:outline-none focus:ring-2 focus:ring-orange-400"
              >
                <option value="90s bold indie comic zine">90s Comic Zine</option>
                <option value="warm watercolor storybook illustration">
                  Watercolor Storybook
                </option>
                <option value="retro halftone pop art manga">Pop Art Manga</option>
                <option value="charming hand-drawn crayon doodle">
                  Crayon Doodle
                </option>
              </select>
            </label>

            <label className="block">
              <span className="mb-2 block text-base font-black">
                Story Language
              </span>
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                className="w-full rounded-xl border-2 border-zinc-900 bg-white px-4 py-3 text-base font-medium focus:outline-none focus:ring-2 focus:ring-orange-400"
              >
                <option value="en">English</option>
                <option value="ml">Malayalam (മലയാളം)</option>
                <option value="ta">Tamil (தமிழ்)</option>
                <option value="kn">Kannada (ಕನ್ನಡ)</option>
                <option value="hi">Hindi (हिन्दी)</option>
                <option value="te">Telugu (తెలుగు)</option>
                <option value="bn">Bengali (বাংলা)</option>
                <option value="mr">Marathi (मराठी)</option>
              </select>
            </label>

            {error && (
              <p className="rounded-xl border-2 border-red-600 bg-red-50 px-4 py-3 text-sm font-bold text-red-700">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded-xl border-2 border-zinc-900 bg-orange-400 px-6 py-4 text-lg font-black shadow-[4px_4px_0_#18181b] transition hover:translate-x-[1px] hover:translate-y-[1px] hover:shadow-[3px_3px_0_#18181b] disabled:opacity-60"
            >
              {loading ? (
                <>
                  <Loader2 className="h-5 w-5 animate-spin" />
                  {wakingServer
                    ? "Waking free server & drawing Page 1..."
                    : "Writing 9 branches & drawing Page 1..."}
                </>
              ) : (
                "Generate Free Page 1 Preview"
              )}
            </button>

            <p className="text-center text-sm font-bold text-zinc-600">
              9 panels · 3 endings · Read-aloud ready · Printable PDF export
            </p>
            <p className="text-center text-xs font-medium text-zinc-500">
              First request after a pause may take ~1 minute while the free
              backend wakes up. Free AI art quota resets daily at 5:30 AM IST.
            </p>
          </form>
        </section>
      </div>
    </main>
  );
}