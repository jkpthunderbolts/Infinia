"use client";

import { useCallback, useEffect, useState } from "react";
import { ItemCard, type ItemCardData } from "@/components/ItemCard";
import { api } from "@/lib/api";

const CATEGORIES = ["All", "Wallet", "ID Card", "Electronics", "Keys", "Bag", "Other"];

export default function HomePage() {
  const [items, setItems] = useState<ItemCardData[]>([]);
  const [filter, setFilter] = useState<"ALL" | "LOST" | "FOUND">("ALL");
  const [category, setCategory] = useState("All");
  const [q, setQ] = useState("");
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (filter !== "ALL") params.set("type", filter);
      if (category !== "All") params.set("category", category);
      if (q.trim()) params.set("q", q.trim());
      const data = await api<{ items: ItemCardData[] }>(`/api/items?${params}`);
      setItems(data.items);
    } finally {
      setLoading(false);
    }
  }, [filter, category, q]);

  useEffect(() => {
    const t = setTimeout(load, 200);
    return () => clearTimeout(t);
  }, [load]);

  return (
    <div>
      <header className="mb-6 md:hidden">
        <h1 className="text-2xl font-bold">
          Found<span className="text-violet-400">U</span>
        </h1>
        <p className="text-sm text-zinc-400">Lost something? Found something? Post it in seconds.</p>
      </header>

      <input
        className="input mb-4"
        placeholder="Search title, place, description..."
        value={q}
        onChange={(e) => setQ(e.target.value)}
      />

      <div className="mb-4 flex gap-2">
        {(["ALL", "LOST", "FOUND"] as const).map((f) => (
          <button
            key={f}
            type="button"
            className={`chip ${filter === f ? "chip-active" : "text-zinc-400"}`}
            onClick={() => setFilter(f)}
          >
            {f === "ALL" ? "All" : f === "LOST" ? "Lost" : "Found"}
          </button>
        ))}
      </div>

      <div className="mb-6 flex gap-2 overflow-x-auto pb-1">
        {CATEGORIES.map((c) => (
          <button
            key={c}
            type="button"
            className={`chip shrink-0 ${category === c ? "chip-active" : "text-zinc-400"}`}
            onClick={() => setCategory(c)}
          >
            {c}
          </button>
        ))}
      </div>

      {loading ? (
        <p className="text-center text-zinc-500">Loading feed...</p>
      ) : items.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-white/10 p-12 text-center text-zinc-500">
          No items yet. Be the first to post!
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {items.map((item) => (
            <ItemCard key={item.id} item={item} />
          ))}
        </div>
      )}
    </div>
  );
}
