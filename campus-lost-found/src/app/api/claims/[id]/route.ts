import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

type Params = { params: Promise<{ id: string }> };

export async function PATCH(req: Request, { params }: Params) {
  try {
    const user = await requireUser();
    const { id } = await params;
    const { action } = await req.json();

    if (action !== "approve" && action !== "reject") {
      return NextResponse.json({ error: "Invalid action" }, { status: 400 });
    }

    const claim = await prisma.claim.findUnique({
      where: { id },
      include: { item: true },
    });
    if (!claim) return NextResponse.json({ error: "Claim not found" }, { status: 404 });
    if (claim.item.posterId !== user.id) {
      return NextResponse.json({ error: "Only the poster can respond" }, { status: 403 });
    }

    if (action === "approve") {
      await prisma.$transaction([
        prisma.claim.update({
          where: { id },
          data: { status: "APPROVED" },
        }),
        prisma.claim.updateMany({
          where: { itemId: claim.itemId, id: { not: id }, status: "PENDING" },
          data: { status: "REJECTED" },
        }),
        prisma.item.update({
          where: { id: claim.itemId },
          data: { status: "RESOLVED" },
        }),
      ]);
    } else {
      const pending = await prisma.claim.count({
        where: { itemId: claim.itemId, status: "PENDING", id: { not: id } },
      });
      await prisma.claim.update({ where: { id }, data: { status: "REJECTED" } });
      if (pending === 0) {
        await prisma.item.update({
          where: { id: claim.itemId },
          data: { status: "OPEN" },
        });
      }
    }

    const updated = await prisma.claim.findUnique({
      where: { id },
      include: { item: true, claimer: { select: { id: true, name: true } } },
    });

    return NextResponse.json({ claim: updated });
  } catch (e) {
    if (e instanceof Error && e.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "Sign in required" }, { status: 401 });
    }
    return NextResponse.json({ error: "Update failed" }, { status: 500 });
  }
}
