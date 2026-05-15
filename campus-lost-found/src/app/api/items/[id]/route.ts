import { NextResponse } from "next/server";
import { findMatches } from "@/lib/matching";
import { prisma } from "@/lib/prisma";

type Params = { params: Promise<{ id: string }> };

export async function GET(_req: Request, { params }: Params) {
  const { id } = await params;
  const item = await prisma.item.findUnique({
    where: { id },
    include: {
      poster: { select: { id: true, name: true, email: true } },
      claims: {
        include: { claimer: { select: { id: true, name: true, email: true } } },
        orderBy: { createdAt: "desc" },
      },
    },
  });

  if (!item) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const pool = await prisma.item.findMany({ where: { status: { not: "RESOLVED" } } });
  const matches = findMatches(item, pool);

  return NextResponse.json({ item, matches });
}
