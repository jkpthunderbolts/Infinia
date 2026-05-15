"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const links = [
  { href: "/", label: "Feed", icon: "🏠" },
  { href: "/post", label: "Post", icon: "➕" },
  { href: "/me", label: "Me", icon: "👤" },
];

export function Nav() {
  const pathname = usePathname();

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 border-t border-white/10 bg-[#0a0a0f]/90 backdrop-blur-xl md:top-0 md:bottom-auto md:border-b md:border-t-0">
      <div className="mx-auto flex max-w-3xl items-center justify-around px-4 py-3 md:justify-start md:gap-8">
        <Link href="/" className="hidden text-lg font-bold tracking-tight text-white md:block">
          Found<span className="text-violet-400">U</span>
        </Link>
        {links.map((l) => {
          const active = pathname === l.href || (l.href !== "/" && pathname.startsWith(l.href));
          return (
            <Link
              key={l.href}
              href={l.href}
              className={`flex flex-col items-center gap-0.5 text-xs transition md:flex-row md:gap-2 md:text-sm ${
                active ? "text-violet-400" : "text-zinc-400 hover:text-white"
              }`}
            >
              <span className="text-xl md:text-base">{l.icon}</span>
              {l.label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
