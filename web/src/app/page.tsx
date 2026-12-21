import Link from "next/link";
import { Sparkles, ArrowRight, GitBranch, Volume2, BookOpen } from "lucide-react";

export default function HomePage() {
  return (
    <main className="min-h-screen bg-amber-50 px-4 py-12 text-zinc-900">
      <div className="mx-auto max-w-3xl space-y-10">
        <section className="rounded-3xl border-4 border-zinc-900 bg-white p-8 shadow-[8px_8px_0_#18181b] sm:p-12">
          <div className="mb-5 inline-flex items-center gap-2 rounded-full border-2 border-zinc-900 bg-yellow-300 px-3 py-1 text-xs font-black uppercase tracking-wider">
            <Sparkles className="h-4 w-4" />
            Interactive Mini-Comics
          </div>

          <h1 className="text-4xl font-black leading-tight tracking-tight sm:text-5xl">
            Turn any goofy idea into a{" "}
            <span className="bg-orange-300 px-2">choose-your-own-ending</span>{" "}
            story zine.
          </h1>

          <p className="mt-4 max-w-xl text-base font-medium leading-relaxed text-zinc-700 sm:text-lg">
            Type a friend roast, pet mystery, or kids bedtime plot. Get a
            9-panel talking comic with branching choices and 3 replayable
            endings—preview Page 1 free in seconds.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-4">
            <Link
              href="/create"
              className="inline-flex items-center gap-2 rounded-xl border-2 border-zinc-900 bg-orange-400 px-6 py-3.5 text-base font-black shadow-[4px_4px_0_#18181b] transition hover:translate-x-[1px] hover:translate-y-[1px] hover:shadow-[3px_3px_0_#18181b]"
            >
              Create Your Free Page 1
              <ArrowRight className="h-5 w-5" />
            </Link>
            <Link
  href="/library"
  className="inline-flex items-center gap-2 rounded-xl border-2 border-zinc-900 bg-yellow-200 px-5 py-3.5 text-base font-black shadow-[4px_4px_0_#18181b] transition hover:translate-x-[1px] hover:translate-y-[1px]"
>
  Browse Saved Zines
</Link>
            <span className="text-sm font-bold text-zinc-600">
              No login needed · Shareable link
            </span>
          </div>
        </section>

        <section className="grid gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border-4 border-zinc-900 bg-sky-100 p-5 shadow-[5px_5px_0_#18181b]">
            <GitBranch className="mb-3 h-6 w-6" />
            <h2 className="text-base font-black">3 Playable Endings</h2>
            <p className="mt-1 text-sm font-medium text-zinc-800">
              Every choice shifts the plot—unlock chaotic, heroic, and
              plot-twist finales.
            </p>
          </div>

          <div className="rounded-2xl border-4 border-zinc-900 bg-yellow-100 p-5 shadow-[5px_5px_0_#18181b]">
            <Volume2 className="mb-3 h-6 w-6" />
            <h2 className="text-base font-black">Read-Aloud Mode</h2>
            <p className="mt-1 text-sm font-medium text-zinc-800">
              Tap once to hear every panel caption and speech bubble narrated
              live in the browser.
            </p>
          </div>

          <div className="rounded-2xl border-4 border-zinc-900 bg-emerald-100 p-5 shadow-[5px_5px_0_#18181b]">
            <BookOpen className="mb-3 h-6 w-6" />
            <h2 className="text-base font-black">One-Link Sharing</h2>
            <p className="mt-1 text-sm font-medium text-zinc-800">
              Drop your zine link in any WhatsApp group and see which ending
              friends reach first.
            </p>
          </div>
        </section>
      </div>
    </main>
  );
}