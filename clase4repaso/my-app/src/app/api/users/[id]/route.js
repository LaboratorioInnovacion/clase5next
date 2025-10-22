import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";

export async function GET(request, { params }) {
  const user = await prisma.user.findUnique({
    where: { id: Number(params.id) },
  });
  return NextResponse.json(user);
}

export async function PUT(request, { params }) {
  const { id } = await params;
  const userId = Number(id);
  const body = await request.json();
  const updatedUser = await prisma.user.update({
    where: { id: userId },
    data: { email: body.email, },
  });
  return NextResponse.json(updatedUser);
}

export async function DELETE(request, { params }) {
    const { id } = await params;
    const userId = Number(id);
    await prisma.user.delete({
        where: { id: userId },
    });
    return NextResponse.json({ message: "User deleted" });
}
