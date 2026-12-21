"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, Printer } from "lucide-react";

const API = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";
const PANEL_ORDER = ["1", "2a", "2b", "3", "4a", "4b", "5a", "5b", "5c"];

interface PrintNode {
  id: string;
  title: string;
  caption: string;
  dialogue?: string;
  imageUrl?: string;
  choices: { label: string; nextNodeId: string }[];
  isEnding: boolean;
  endingTag?: string;
}

interface PrintZine {
  slug: string;
  zineTitle: string;
  heroName: string;
  genre: string;
  unlocked: boolean;
  nodes: PrintNode[];
}

function PrintZineContent() {
  const params = useParams<{ slug: string }>();
  const [zine, setZine] = useState<PrintZine | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
  if (!zine?.zineTitle) return;
  const previousTitle = document.title;
  document.title = zine.zineTitle;

  return () => {
    document.title = previousTitle;
  };
}, [zine?.zineTitle]);

  useEffect(() => {
    if (!params?.slug) return;
    fetch(`${API}/api/stories/${params.slug}`)
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Zine not found");
        setZine(data);
      })
      .catch((err) =>
        setError(err instanceof Error ? err.message : "Failed to load zine")
      );
  }, [params?.slug]);

  if (error) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-amber-50 p-6 font-bold text-red-700">
        {error}
      </main>
    );
  }

  if (!zine) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-amber-50 p-6 font-black">
        Preparing printable zine...
      </main>
    );
  }

  const orderedNodes = [...zine.nodes].sort(
    (a, b) => PANEL_ORDER.indexOf(a.id) - PANEL_ORDER.indexOf(b.id)
  );

  function handlePrint() {
  const safeTitle =
    (zine?.zineTitle || "")
      .replace(/[<>:"/\\|?*]/g, "")
      .trim()
      .slice(0, 80) || "story-zine";

  document.title = safeTitle;

  setTimeout(() => {
    window.print();
  }, 100);
}

  return (
    <main className="min-h-screen bg-amber-50 px-4 py-8 text-zinc-900 print:min-h-0 print:bg-white print:p-0">
      <style>{`
        @page {
          size: A4;
          margin: 12mm;
        }
        @media print {
          body {
            -webkit-print-color-adjust: exact;
            print-color-adjust: exact;
            background: #ffffff;
          }
        }
      `}</style>

      {/* Toolbar — hidden in exported PDF */}
      <div className="mx-auto mb-6 flex max-w-4xl flex-wrap items-center justify-between gap-3 print:hidden">
        <Link
          href={`/z/${zine.slug}`}
          className="inline-flex items-center gap-1.5 rounded-xl border-2 border-zinc-900 bg-white px-3.5 py-2 text-sm font-black shadow-[3px_3px_0_#18181b]"
        >
          <ArrowLeft className="h-4 w-4" /> Back to Reader
        </Link>

        <button
  type="button"
  onClick={handlePrint}
  disabled={!zine.unlocked}
  className="inline-flex items-center gap-2 rounded-xl border-2 border-zinc-900 bg-orange-400 px-4 py-2 text-sm font-black shadow-[3px_3px_0_#18181b] disabled:opacity-50"
>
  <Printer className="h-4 w-4" /> Save / Print as PDF
</button>
      </div>

      {!zine.unlocked && (
        <div className="mx-auto mb-6 max-w-4xl rounded-2xl border-2 border-zinc-900 bg-orange-100 p-4 text-sm font-bold print:hidden">
          This zine is still on Page 1 preview. Open the reader and unlock all 9
          panels before exporting the full PDF.
        </div>
      )}

      {/* Printable Comic Book */}
      <div className="mx-auto max-w-4xl space-y-6">
        <header className="rounded-3xl border-4 border-zinc-900 bg-yellow-300 p-6 text-center shadow-[6px_6px_0_#18181b] print:rounded-2xl print:p-4 print:shadow-none">
          <p className="text-xs font-black uppercase tracking-widest">
            Interactive Story Zine · {zine.genre}
          </p>
          <h1 className="mt-1 text-3xl font-black leading-tight print:text-2xl">
            {zine.zineTitle}
          </h1>
          <p className="mt-1 text-sm font-bold text-zinc-800">
            Starring {zine.heroName} · Follow each choice marker to read all 3
            endings
          </p>
        </header>

        <section className="grid gap-5 sm:grid-cols-2 print:grid-cols-2 print:gap-3">
          {orderedNodes.map((node) => (
            <article
              key={node.id}
              className="flex break-inside-avoid flex-col overflow-hidden rounded-2xl border-3 border-zinc-900 bg-white print:rounded-xl print:border-2"
            >
              <div className="relative aspect-square w-full border-b-2 border-zinc-900 bg-zinc-100 print:aspect-[4/3]">
                {node.imageUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={node.imageUrl}
                    alt={node.title}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full items-center justify-center text-xs font-bold text-zinc-500">
                    No artwork
                  </div>
                )}

                <span className="absolute left-2 top-2 rounded-full border-2 border-zinc-900 bg-yellow-300 px-2.5 py-0.5 text-[11px] font-black uppercase">
                  Panel {node.id.toUpperCase()}
                </span>

                {node.dialogue && (
                  <div className="absolute bottom-2 left-2 right-2 rounded-xl border-2 border-zinc-900 bg-white/95 px-2.5 py-1 text-xs font-bold">
                    &ldquo;{node.dialogue}&rdquo;
                  </div>
                )}
              </div>

              <div className="flex flex-1 flex-col justify-between gap-2 p-3 print:p-2.5">
                <div>
                  <h2 className="text-sm font-black">{node.title}</h2>
                  <p className="mt-1 text-xs leading-relaxed font-medium text-zinc-800">
                    {node.caption}
                  </p>
                </div>

                {node.isEnding ? (
                  <div className="rounded-lg border border-zinc-900 bg-emerald-100 px-2.5 py-1 text-[11px] font-black text-emerald-900">
                    Ending: {node.endingTag || "The End"}
                  </div>
                ) : (
                  <ul className="space-y-1 border-t border-dashed border-zinc-300 pt-2">
                    {node.choices.map((c) => (
                      <li
                        key={c.nextNodeId}
                        className="flex items-center justify-between gap-2 text-[11px] font-bold"
                      >
                        <span>{c.label}</span>
                        <span className="shrink-0 rounded border border-zinc-900 bg-amber-100 px-1.5 py-0.5 font-black uppercase">
                          &rarr; {c.nextNodeId.toUpperCase()}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </article>
          ))}
        </section>
      </div>
    </main>
  );
}

export default function PrintZinePage() {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-screen items-center justify-center bg-amber-50 p-6 font-black">
          Preparing printable zine...
        </main>
      }
    >
      <PrintZineContent />
    </Suspense>
  );
}