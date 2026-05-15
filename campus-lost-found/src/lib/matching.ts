import { differenceInCalendarDays } from "date-fns";
import type { Item, ItemType } from "@prisma/client";

export type ScoredMatch = Item & {
  score: number;
  reasons: string[];
};

const STOP = new Set([
  "a", "an", "the", "and", "or", "my", "is", "was", "in", "on", "at", "to", "of", "for",
  "it", "i", "with", "lost", "found", "item", "card", "near",
]);

function tokens(text: string) {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length > 2 && !STOP.has(w));
}

function overlapScore(a: string[], b: string[]) {
  if (!a.length || !b.length) return 0;
  const setB = new Set(b);
  const hits = a.filter((t) => setB.has(t)).length;
  return hits / Math.max(a.length, b.length);
}

function locationScore(a: string, b: string) {
  const ta = tokens(a);
  const tb = tokens(b);
  if (!ta.length || !tb.length) return 0;
  return overlapScore(ta, tb);
}

function dateScore(a: Date, b: Date) {
  const days = Math.abs(differenceInCalendarDays(a, b));
  if (days === 0) return 1;
  if (days <= 2) return 0.85;
  if (days <= 7) return 0.6;
  if (days <= 14) return 0.35;
  return 0.1;
}

export function scoreMatch(source: Item, candidate: Item): ScoredMatch | null {
  if (source.type === candidate.type) return null;
  if (candidate.status === "RESOLVED") return null;

  const reasons: string[] = [];
  let score = 0;

  if (source.category.toLowerCase() === candidate.category.toLowerCase()) {
    score += 0.35;
    reasons.push(`Same category (${source.category})`);
  }

  const titleOverlap = overlapScore(tokens(source.title), tokens(candidate.title));
  if (titleOverlap > 0.2) {
    score += titleOverlap * 0.25;
    reasons.push("Similar title keywords");
  }

  const descOverlap = overlapScore(
    tokens(source.description),
    tokens(candidate.description)
  );
  if (descOverlap > 0.15) {
    score += descOverlap * 0.2;
    reasons.push("Description overlap");
  }

  const loc = locationScore(source.location, candidate.location);
  if (loc > 0.2) {
    score += loc * 0.15;
    reasons.push("Nearby location wording");
  }

  const d = dateScore(source.eventDate, candidate.eventDate);
  score += d * 0.15;
  if (d >= 0.6) reasons.push("Close event date");

  const pct = Math.round(Math.min(score, 1) * 100);
  if (pct < 25) return null;

  return { ...candidate, score: pct, reasons };
}

export function findMatches(source: Item, pool: Item[], limit = 8): ScoredMatch[] {
  const opposite: ItemType = source.type === "LOST" ? "FOUND" : "LOST";
  return pool
    .filter((i) => i.id !== source.id && i.type === opposite)
    .map((c) => scoreMatch(source, c))
    .filter((m): m is ScoredMatch => m !== null)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);
}
