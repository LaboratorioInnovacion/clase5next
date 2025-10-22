import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { CreateUserSchema, validateFormData } from "@/lib/schemas";

export async function GET() {
  const users = await prisma.user.findMany({
    include: { profile: true },
  });

  return NextResponse.json(users);
}

export async function POST(request) {
  try {
    // Obtener datos del body
    const body = await request.json();
    
    // ✅ Validar con Zod usando el helper
    const result = validateFormData(CreateUserSchema, body);
    
    // ❌ Si falla la validación, retornar error 400
    if (!result.success) {
      return NextResponse.json(
        { 
          success: false,
          message: result.message,
          errors: result.errors 
        },
        { status: 400 }
      );
    }
    
    // ✅ Usar datos validados (ya vienen limpios y transformados)
    const { email, bio } = result.data;
    
    // Crear usuario en la base de datos
    const user = await prisma.user.create({
      data: {
        email,
        profile: bio ? { create: { bio } } : undefined,
      },
      include: { profile: true },
    });

    return NextResponse.json({ 
      success: true, 
      data: user,
      message: 'Usuario creado exitosamente'
    }, { status: 201 });
    
  } catch (error) {
    console.error('Error creando usuario:', error);
    
    // Error de email duplicado (Prisma)
    if (error.code === 'P2002') {
      return NextResponse.json(
        { 
          success: false,
          message: 'Este email ya está registrado'
        },
        { status: 409 }
      );
    }
    
    // Error genérico del servidor
    return NextResponse.json(
      { 
        success: false,
        message: 'Error interno del servidor'
      },
      { status: 500 }
    );
  }
}
