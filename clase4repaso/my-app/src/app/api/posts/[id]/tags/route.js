import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";

export async function POST(request, { params }) {
  const { id } = await params;
  const postId = Number(id);
  const { tagId } = await request.json();

  const update = await prisma.post.update({
    where: { id: postId },
    data: {
      postTags: { create: { tagId: Number(tagId) } },
    },
    include: { postTags: true, user: true },
  });

  return NextResponse.json(update);
}
