"use client";

import { Suspense, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { ComicReader, ZinePayload } from "@/components/ComicReader";

const API = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

function ZineContent() {
  const params = useParams<{ slug: string }>();
  const [zine, setZine] = useState<ZinePayload | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!params?.slug) return;
    fetch(`${API}/api/stories/${params.slug}`)
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Zine not found");
        setZine(data);
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : "Failed to load zine");
      });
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
        Opening comic zine...
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-amber-50">
      <ComicReader initialZine={zine} />
    </main>
  );
}

export default function ZinePage() {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-screen items-center justify-center bg-amber-50 p-6 font-black">
          Opening comic zine...
        </main>
      }
    >
      <ZineContent />
    </Suspense>
  );
}