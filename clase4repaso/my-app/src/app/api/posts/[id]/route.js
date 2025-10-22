import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";

export async function GET(request, { params }) {
  const { id } = await params;
  const postId = Number(id);

  const post = await prisma.post.findUnique({
    where: { id: postId },
    
  });
  return NextResponse.json(post);
}

export async function DELETE(request, { params }) {
  const { id } = await params;
  await prisma.post.delete({
    where: { id: Number(id) },
  });
  return NextResponse.json({ message: "Post eliminado" });
}

export async function PUT(request, { params }) {
  const { id } = await params;
  const body = await request.json();
  const updatedPost = await prisma.post.update({
    where: { id: Number(id) },
    data: {
      title: body.title,
    },
  });
  return NextResponse.json(updatedPost);
}
