import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

type Params = { params: Promise<{ id: string }> };

export async function POST(req: Request, { params }: Params) {
  try {
    const user = await requireUser();
    const { id: itemId } = await params;
    const { message } = await req.json();

    const item = await prisma.item.findUnique({ where: { id: itemId } });
    if (!item) return NextResponse.json({ error: "Item not found" }, { status: 404 });
    if (item.status === "RESOLVED") {
      return NextResponse.json({ error: "Item already resolved" }, { status: 400 });
    }
    if (item.posterId === user.id) {
      return NextResponse.json({ error: "You cannot claim your own post" }, { status: 400 });
    }

    const existing = await prisma.claim.findUnique({
      where: { itemId_claimerId: { itemId, claimerId: user.id } },
    });
    if (existing) {
      return NextResponse.json({ error: "You already submitted a claim" }, { status: 409 });
    }

    const claim = await prisma.claim.create({
      data: {
        itemId,
        claimerId: user.id,
        message: message?.trim() || "I believe this item is mine / I can return it.",
      },
      include: { claimer: { select: { id: true, name: true } } },
    });

    await prisma.item.update({
      where: { id: itemId },
      data: { status: "CLAIM_PENDING" },
    });

    return NextResponse.json({ claim }, { status: 201 });
  } catch (e) {
    if (e instanceof Error && e.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "Sign in to claim" }, { status: 401 });
    }
    return NextResponse.json({ error: "Claim failed" }, { status: 500 });
  }
}
