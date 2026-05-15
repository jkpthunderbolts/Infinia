"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { AuthModal } from "@/components/AuthModal";
import { api } from "@/lib/api";

const CATEGORIES = ["Wallet", "ID Card", "Electronics", "Keys", "Bag", "Other"];

export default function PostPage() {
  const router = useRouter();
  const [user, setUser] = useState<{ id: string; name: string } | null>(null);
  const [authOpen, setAuthOpen] = useState(false);
  const [type, setType] = useState<"LOST" | "FOUND">("LOST");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("Wallet");
  const [location, setLocation] = useState("");
  const [eventDate, setEventDate] = useState(new Date().toISOString().slice(0, 10));
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [matches, setMatches] = useState<Array<{ id: string; title: string; score: number }>>([]);

  useEffect(() => {
    api<{ user: { id: string; name: string } | null }>("/api/auth/me")
      .then((d) => setUser(d.user))
      .catch(() => setUser(null));
  }, []);

  function onImage(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2_000_000) {
      setError("Image must be under 2MB");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => setImageUrl(String(reader.result));
    reader.readAsDataURL(file);
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!user) {
      setAuthOpen(true);
      return;
    }
    setError("");
    setLoading(true);
    try {
      const data = await api<{
        item: { id: string };
        matches: Array<{ id: string; title: string; score: number }>;
      }>("/api/items", {
        method: "POST",
        body: JSON.stringify({
          type,
          title,
          description,
          category,
          location,
          eventDate,
          imageUrl,
        }),
      });
      setMatches(data.matches);
      if (data.matches.length === 0) {
        router.push(`/items/${data.item.id}`);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to post");
    } finally {
      setLoading(false);
    }
  }

  if (matches.length > 0) {
    return (
      <div className="space-y-4">
        <h1 className="text-2xl font-bold">Possible matches 🎯</h1>
        <p className="text-zinc-400">We found items that might be yours. Tap to compare.</p>
        <ul className="space-y-3">
          {matches.map((m) => (
            <li key={m.id}>
              <button
                type="button"
                className="w-full rounded-2xl border border-violet-500/30 bg-violet-500/10 p-4 text-left"
                onClick={() => router.push(`/items/${m.id}`)}
              >
                <span className="text-violet-300">{m.score}% match</span>
                <p className="font-semibold text-white">{m.title}</p>
              </button>
            </li>
          ))}
        </ul>
        <button type="button" className="btn-ghost w-full" onClick={() => router.push("/")}>
          Back to feed
        </button>
      </div>
    );
  }

  return (
    <div>
      <h1 className="text-2xl font-bold">New post</h1>
      <p className="mt-1 text-sm text-zinc-400">Photo + details — takes under a minute</p>

      <div className="mt-4 flex gap-2">
        {(["LOST", "FOUND"] as const).map((t) => (
          <button
            key={t}
            type="button"
            className={`chip flex-1 ${type === t ? "chip-active" : "text-zinc-400"}`}
            onClick={() => setType(t)}
          >
            {t === "LOST" ? "I lost something" : "I found something"}
          </button>
        ))}
      </div>

      <form onSubmit={submit} className="mt-6 space-y-4">
        <label className="block">
          <span className="text-sm text-zinc-400">Photo</span>
          <input type="file" accept="image/*" className="mt-1 block w-full text-sm" onChange={onImage} />
          {imageUrl && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={imageUrl} alt="Preview" className="mt-2 max-h-48 rounded-xl object-cover" />
          )}
        </label>
        <input className="input" placeholder="Short title (e.g. Black wallet)" value={title} onChange={(e) => setTitle(e.target.value)} required />
        <textarea
          className="input min-h-[100px]"
          placeholder="Description — color, brand, what's inside..."
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          required
        />
        <select className="input" value={category} onChange={(e) => setCategory(e.target.value)}>
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
        <input className="input" placeholder="Where? (Library 2nd floor, Cafeteria...)" value={location} onChange={(e) => setLocation(e.target.value)} required />
        <label className="block text-sm text-zinc-400">
          Date lost/found
          <input type="date" className="input mt-1" value={eventDate} onChange={(e) => setEventDate(e.target.value)} required />
        </label>
        {error && <p className="text-sm text-rose-400">{error}</p>}
        <button type="submit" className="btn-primary w-full" disabled={loading}>
          {loading ? "Posting..." : user ? "Share to campus" : "Sign in & post"}
        </button>
      </form>

      <AuthModal
        open={authOpen}
        onClose={() => setAuthOpen(false)}
        onSuccess={() => api<{ user: { id: string; name: string } }>("/api/auth/me").then((d) => setUser(d.user))}
      />
    </div>
  );
}
