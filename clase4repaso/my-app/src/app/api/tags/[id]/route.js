import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";

export async function GET(request, { params }) {
  const { id } = await params;
  try {
    const tag = await prisma.tag.findUnique({
      where: { id: Number(id) },
    });
    if (!tag) {
      return NextResponse.json({ error: "Tag not found" }, { status: 404 });
    }
    return NextResponse.json(tag);
  } catch (error) {
    return NextResponse.json({ error: "Failed to fetch tag" }, { status: 500 });
  }
}

export async function DELETE(request, { params }) {
  const { id } = await params;
  try {
    const deletedTag = await prisma.tag.delete({
      where: { id: Number(id) },
    });
    return NextResponse.json(deletedTag);
  } catch (error) {
    return NextResponse.json({ error: "Failed to delete tag" }, { status: 500 });
  }
}

export async function PUT(request, { params }) {
  const { id } = await params;
  const { name } = await request.json();
  try {
    const updatedTag = await prisma.tag.update({
      where: { id: Number(id) },
      data: { name },
    });
    return NextResponse.json(updatedTag);
  } catch (error) {
    return NextResponse.json({ error: "Failed to update tag" }, { status: 500 });
  }
}
