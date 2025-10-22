import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";

export async function GET() {
  const post = await prisma.post.findMany({
    include: { user: true, 
      postTags: true 
    },
  });
  return NextResponse.json(post);
}
export async function POST(request) {
  const body = await request.json();
  const newPost = await prisma.post.create({
    data: {
      title: body.title,
      userId: Number(body.userId),
    },
  });
  return NextResponse.json(newPost);
}
