import Link from "next/link";
import { format } from "date-fns";

export type ItemCardData = {
  id: string;
  type: "LOST" | "FOUND";
  title: string;
  description: string;
  category: string;
  location: string;
  eventDate: string;
  imageUrl: string | null;
  status: string;
  poster: { id: string; name: string };
  _count?: { claims: number };
};

export function ItemCard({ item }: { item: ItemCardData }) {
  const isLost = item.type === "LOST";

  return (
    <Link
      href={`/items/${item.id}`}
      className="group block overflow-hidden rounded-2xl border border-white/10 bg-zinc-900/80 transition hover:border-violet-500/40 hover:shadow-lg hover:shadow-violet-500/10"
    >
      <div className="relative aspect-[4/3] bg-zinc-800">
        {item.imageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={item.imageUrl} alt={item.title} className="h-full w-full object-cover" />
        ) : (
          <div className="flex h-full items-center justify-center text-5xl opacity-40">
            {isLost ? "🔍" : "📦"}
          </div>
        )}
        <span
          className={`absolute left-3 top-3 rounded-full px-3 py-1 text-xs font-semibold ${
            isLost ? "bg-rose-500/90 text-white" : "bg-emerald-500/90 text-white"
          }`}
        >
          {isLost ? "Lost" : "Found"}
        </span>
        {item._count && item._count.claims > 0 && (
          <span className="absolute right-3 top-3 rounded-full bg-amber-500/90 px-2 py-1 text-xs font-medium text-black">
            {item._count.claims} claim{item._count.claims > 1 ? "s" : ""}
          </span>
        )}
      </div>
      <div className="p-4">
        <p className="text-xs font-medium uppercase tracking-wider text-violet-400">{item.category}</p>
        <h3 className="mt-1 line-clamp-1 text-lg font-semibold text-white group-hover:text-violet-200">
          {item.title}
        </h3>
        <p className="mt-1 line-clamp-2 text-sm text-zinc-400">{item.description}</p>
        <p className="mt-3 text-xs text-zinc-500">
          📍 {item.location} · {format(new Date(item.eventDate), "MMM d")}
        </p>
      </div>
    </Link>
  );
}
