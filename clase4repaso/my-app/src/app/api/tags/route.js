import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";

export async function GET() {
  try {
    const tags = await prisma.tag.findMany();
    return NextResponse.json(tags);
  } catch (error) {
    return NextResponse.json({ error: "Failed to fetch tags" }, { status: 500 });
  }
}

export async function POST(request) {
    const { name } = await request.json();
    try {
      const newTag = await prisma.tag.create({
        data: { name },
      });
      return NextResponse.json(newTag, { status: 201 });
    } catch (error) {
      return NextResponse.json({ error: "Failed to create tag" }, { status: 500 });
    }
}