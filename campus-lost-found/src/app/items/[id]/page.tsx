"use client";

import { format } from "date-fns";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { AuthModal } from "@/components/AuthModal";
import { api } from "@/lib/api";

type Claim = {
  id: string;
  message: string;
  status: string;
  claimer: { id: string; name: string; email: string };
};

type ItemDetail = {
  id: string;
  type: "LOST" | "FOUND";
  title: string;
  description: string;
  category: string;
  location: string;
  eventDate: string;
  imageUrl: string | null;
  status: string;
  poster: { id: string; name: string; email: string };
  claims: Claim[];
};

type Match = {
  id: string;
  title: string;
  type: string;
  score: number;
  reasons: string[];
  imageUrl: string | null;
};

export default function ItemDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [item, setItem] = useState<ItemDetail | null>(null);
  const [matches, setMatches] = useState<Match[]>([]);
  const [user, setUser] = useState<{ id: string } | null>(null);
  const [authOpen, setAuthOpen] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [detail, me] = await Promise.all([
        api<{ item: ItemDetail; matches: Match[] }>(`/api/items/${id}`),
        api<{ user: { id: string } | null }>("/api/auth/me"),
      ]);
      setItem(detail.item);
      setMatches(detail.matches);
      setUser(me.user);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  async function claim() {
    if (!user) {
      setAuthOpen(true);
      return;
    }
    setError("");
    try {
      await api(`/api/items/${id}/claims`, {
        method: "POST",
        body: JSON.stringify({ message }),
      });
      setMessage("");
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Claim failed");
    }
  }

  async function respond(claimId: string, action: "approve" | "reject") {
    await api(`/api/claims/${claimId}`, {
      method: "PATCH",
      body: JSON.stringify({ action }),
    });
    await load();
  }

  if (loading) return <p className="text-zinc-500">Loading...</p>;
  if (!item) return <p className="text-rose-400">Item not found</p>;

  const isOwner = user?.id === item.poster.id;
  const canClaim = user && !isOwner && item.status !== "RESOLVED";

  return (
    <div className="space-y-6">
      <Link href="/" className="text-sm text-violet-400">
        ← Feed
      </Link>

      {item.imageUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={item.imageUrl} alt={item.title} className="w-full rounded-2xl object-cover" />
      ) : (
        <div className="flex aspect-video items-center justify-center rounded-2xl bg-zinc-800 text-6xl">
          {item.type === "LOST" ? "🔍" : "📦"}
        </div>
      )}

      <div>
        <span
          className={`rounded-full px-3 py-1 text-xs font-semibold ${
            item.type === "LOST" ? "bg-rose-500/20 text-rose-300" : "bg-emerald-500/20 text-emerald-300"
          }`}
        >
          {item.type}
        </span>
        <h1 className="mt-2 text-2xl font-bold">{item.title}</h1>
        <p className="mt-2 text-zinc-300">{item.description}</p>
        <p className="mt-3 text-sm text-zinc-500">
          {item.category} · 📍 {item.location} · {format(new Date(item.eventDate), "PPP")}
        </p>
        <p className="mt-1 text-sm text-zinc-500">Posted by {item.poster.name}</p>
        {item.status === "RESOLVED" && (
          <p className="mt-2 rounded-lg bg-emerald-500/20 px-3 py-2 text-sm text-emerald-300">
            ✓ Returned to owner
          </p>
        )}
      </div>

      {matches.length > 0 && (
        <section>
          <h2 className="text-lg font-semibold">Suggested matches</h2>
          <ul className="mt-3 space-y-2">
            {matches.map((m) => (
              <li key={m.id}>
                <Link
                  href={`/items/${m.id}`}
                  className="block rounded-xl border border-white/10 p-3 hover:border-violet-500/40"
                >
                  <span className="text-sm text-violet-400">{m.score}% · {m.type}</span>
                  <p className="font-medium">{m.title}</p>
                  <p className="text-xs text-zinc-500">{m.reasons.join(" · ")}</p>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {canClaim && (
        <section className="rounded-2xl border border-white/10 p-4">
          <h2 className="font-semibold">
            {item.type === "FOUND" ? "Is this yours?" : "Can you return this?"}
          </h2>
          <p className="mt-1 text-sm text-zinc-400">
            Submit a claim. The poster approves one person — others are auto-declined if yours wins.
          </p>
          <textarea
            className="input mt-3 min-h-[80px]"
            placeholder="How can you prove it's yours? (color, contents, ID number...)"
            value={message}
            onChange={(e) => setMessage(e.target.value)}
          />
          {error && <p className="mt-2 text-sm text-rose-400">{error}</p>}
          <button type="button" className="btn-primary mt-3 w-full" onClick={claim}>
            Submit claim
          </button>
        </section>
      )}

      {isOwner && item.claims.length > 0 && (
        <section>
          <h2 className="text-lg font-semibold">Claims on your post</h2>
          <ul className="mt-3 space-y-3">
            {item.claims.map((c) => (
              <li key={c.id} className="rounded-xl border border-white/10 p-4">
                <p className="font-medium">{c.claimer.name}</p>
                <p className="text-sm text-zinc-400">{c.message}</p>
                <p className="mt-1 text-xs text-zinc-500">{c.claimer.email}</p>
                {c.status === "PENDING" && item.status !== "RESOLVED" && (
                  <div className="mt-3 flex gap-2">
                    <button type="button" className="btn-primary flex-1" onClick={() => respond(c.id, "approve")}>
                      Approve ✓
                    </button>
                    <button type="button" className="btn-ghost flex-1" onClick={() => respond(c.id, "reject")}>
                      Decline
                    </button>
                  </div>
                )}
                {c.status !== "PENDING" && (
                  <p className="mt-2 text-sm text-zinc-500">Status: {c.status}</p>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}

      <AuthModal open={authOpen} onClose={() => setAuthOpen(false)} onSuccess={load} />
    </div>
  );
}
