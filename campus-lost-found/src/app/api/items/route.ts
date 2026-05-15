import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { findMatches } from "@/lib/matching";
import { prisma } from "@/lib/prisma";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const type = searchParams.get("type");
  const q = searchParams.get("q")?.trim().toLowerCase();
  const category = searchParams.get("category");

  const items = await prisma.item.findMany({
    where: {
      status: { not: "RESOLVED" },
      ...(type === "LOST" || type === "FOUND" ? { type } : {}),
      ...(category ? { category } : {}),
      ...(q
        ? {
            OR: [
              { title: { contains: q } },
              { description: { contains: q } },
              { location: { contains: q } },
            ],
          }
        : {}),
    },
    include: { poster: { select: { id: true, name: true } }, _count: { select: { claims: true } } },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({ items });
}

export async function POST(req: Request) {
  try {
    const user = await requireUser();
    const body = await req.json();
    const { type, title, description, category, location, eventDate, imageUrl } = body;

    if (!type || !title?.trim() || !description?.trim() || !location?.trim() || !eventDate) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    const item = await prisma.item.create({
      data: {
        type,
        title: title.trim(),
        description: description.trim(),
        category: category?.trim() || "Other",
        location: location.trim(),
        eventDate: new Date(eventDate),
        imageUrl: imageUrl || null,
        posterId: user.id,
      },
      include: { poster: { select: { id: true, name: true } } },
    });

    const pool = await prisma.item.findMany({ where: { status: { not: "RESOLVED" } } });
    const matches = findMatches(item, pool);

    return NextResponse.json({ item, matches }, { status: 201 });
  } catch (e) {
    if (e instanceof Error && e.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "Sign in to post" }, { status: 401 });
    }
    return NextResponse.json({ error: "Could not create item" }, { status: 500 });
  }
}
