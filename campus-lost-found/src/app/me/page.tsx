"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import Link from "next/link";
import { AuthModal } from "@/components/AuthModal";
import { ItemCard, type ItemCardData } from "@/components/ItemCard";
import { api } from "@/lib/api";

export default function MePage() {
  const router = useRouter();
  const [user, setUser] = useState<{ id: string; name: string; email: string } | null>(null);
  const [items, setItems] = useState<ItemCardData[]>([]);
  const [authOpen, setAuthOpen] = useState(false);

  useEffect(() => {
    api<{ user: typeof user }>("/api/auth/me").then(async (d) => {
      setUser(d.user);
      if (d.user) {
        const all = await api<{ items: ItemCardData[] }>("/api/items");
        setItems(all.items.filter((i) => i.poster.id === d.user!.id));
      }
    });
  }, []);

  async function logout() {
    await api("/api/auth/logout", { method: "POST" });
    setUser(null);
    setItems([]);
    router.refresh();
  }

  if (!user) {
    return (
      <div className="text-center">
        <h1 className="text-2xl font-bold">Your posts</h1>
        <p className="mt-2 text-zinc-400">Sign in to manage claims and listings</p>
        <button type="button" className="btn-primary mt-6" onClick={() => setAuthOpen(true)}>
          Sign in
        </button>
        <AuthModal open={authOpen} onClose={() => setAuthOpen(false)} onSuccess={() => router.refresh()} />
      </div>
    );
  }

  return (
    <div>
      <h1 className="text-2xl font-bold">Hi, {user.name.split(" ")[0]}</h1>
      <p className="text-sm text-zinc-500">{user.email}</p>
      <button type="button" className="btn-ghost mt-4" onClick={logout}>
        Sign out
      </button>

      <h2 className="mt-8 text-lg font-semibold">Your listings ({items.length})</h2>
      {items.length === 0 ? (
        <p className="mt-4 text-zinc-500">
          No posts yet. <Link href="/post" className="text-violet-400">Create one</Link>
        </p>
      ) : (
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          {items.map((item) => (
            <ItemCard key={item.id} item={item} />
          ))}
        </div>
      )}
    </div>
  );
}
