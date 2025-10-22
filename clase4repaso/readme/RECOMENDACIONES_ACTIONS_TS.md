# 🎯 Forma Recomendada: Actions en TypeScript

## 📂 Estructura de Archivos Recomendada

```
src/lib/
  ├── schemas.ts          # ✅ Esquemas Zod y tipos
  ├── actions.ts          # ✅ Server Actions con Zod
  └── prisma.ts           # Cliente Prisma
```

---

## 1️⃣ **schemas.ts** - Definir esquemas Zod una vez

```typescript
import { z } from "zod";

// ========================================
// 📝 SCHEMAS DE VALIDACIÓN
// ========================================

// User schemas
export const CreateUserSchema = z.object({
  email: z.string()
    .email("Email inválido")
    .min(1, "Email es requerido")
    .max(255, "Email muy largo"),
  bio: z.string()
    .max(500, "Bio muy larga")
    .optional()
    .transform(val => val && val.trim() === "" ? undefined : val),
});

export const UpdateUserSchema = CreateUserSchema.partial();

// Post schemas
export const CreatePostSchema = z.object({
  title: z.string()
    .min(1, "Título es requerido")
    .max(255, "Título muy largo")
    .trim(),
  userId: z.coerce.number()
    .positive("ID de usuario inválido"),
});

export const UpdatePostSchema = z.object({
  title: z.string()
    .min(1, "Título es requerido")
    .max(255, "Título muy largo")
    .trim(),
});

// Tag schemas
export const CreateTagSchema = z.object({
  name: z.string()
    .min(1, "Nombre es requerido")
    .max(50, "Nombre muy largo")
    .trim(),
});

export const UpdateTagSchema = CreateTagSchema;

// Utility schemas
export const IdSchema = z.coerce.number().positive("ID inválido");

// Post-Tag relation
export const PostTagRelationSchema = z.object({
  postId: z.coerce.number().positive("ID de post inválido"),
  tagId: z.coerce.number().positive("ID de tag inválido"),
});

// ========================================
// 📦 TIPOS GENERADOS AUTOMÁTICAMENTE
// ========================================

export type CreateUserInput = z.infer<typeof CreateUserSchema>;
export type UpdateUserInput = z.infer<typeof UpdateUserSchema>;
export type CreatePostInput = z.infer<typeof CreatePostSchema>;
export type UpdatePostInput = z.infer<typeof UpdatePostSchema>;
export type CreateTagInput = z.infer<typeof CreateTagSchema>;
export type UpdateTagInput = z.infer<typeof UpdateTagSchema>;
export type PostTagRelationInput = z.infer<typeof PostTagRelationSchema>;
```

---

## 2️⃣ **actions.ts** - Implementar Server Actions con Zod

```typescript
'use server'

import prisma from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import {
  CreateUserSchema,
  UpdateUserSchema,
  CreatePostSchema,
  UpdatePostSchema,
  CreateTagSchema,
  UpdateTagSchema,
  PostTagRelationSchema,
  IdSchema,
  type CreateUserInput,
  type UpdateUserInput,
  type CreatePostInput,
  type UpdatePostInput,
  type CreateTagInput,
  type UpdateTagInput,
  type PostTagRelationInput,
} from "./schemas";
import { User, Post, Tag, PostTag } from "@prisma/client";

// ========================================
// 📊 TIPOS DE RESPUESTA
// ========================================

type ActionResult<T> =
  | { success: true; data: T; message?: string }
  | { success: false; message: string; errors?: string[] };

// ========================================
// 👥 USER ACTIONS
// ========================================

export async function getAllUsers() {
  try {
    const users = await prisma.user.findMany({
      include: { 
        profile: true,
        posts: true
      },
      orderBy: { id: 'asc' }
    });
    return users;
  } catch (error) {
    console.error('Error obteniendo usuarios:', error);
    throw new Error('Error al obtener los usuarios');
  }
}

export async function getUserById(id: number | string) {
  const validation = IdSchema.safeParse(id);
  
  if (!validation.success) {
    throw new Error('ID inválido');
  }

  try {
    const user = await prisma.user.findUnique({
      where: { id: validation.data },
      include: { 
        profile: true,
        posts: {
          include: {
            postTags: {
              include: { tag: true }
            }
          }
        }
      },
    });
    return user;
  } catch (error) {
    console.error('Error obteniendo usuario:', error);
    throw new Error('Error al obtener el usuario');
  }
}

export async function createUser(
  formData: FormData | CreateUserInput
): Promise<ActionResult<User>> {
  // ✅ Convertir FormData a objeto si es necesario
  const rawData = formData instanceof FormData 
    ? Object.fromEntries(formData.entries()) 
    : formData;
  
  // ✅ Validar con Zod
  const validation = CreateUserSchema.safeParse(rawData);
  
  if (!validation.success) {
    return {
      success: false,
      message: 'Datos inválidos',
      errors: validation.error.issues.map(e => `${e.path.join('.')}: ${e.message}`)
    };
  }

  try {
    const { email, bio } = validation.data;
    
    const user = await prisma.user.create({
      data: {
        email,
        profile: bio ? { create: { bio } } : undefined,
      },
      include: { 
        profile: true,
        posts: true
      },
    });

    revalidatePath('/users');

    return { 
      success: true, 
      data: user,
      message: 'Usuario creado exitosamente' 
    };
  } catch (err: any) {
    if (err.code === 'P2002') {
      return { success: false, message: 'Este email ya está registrado' };
    }
    return { success: false, message: 'Error al crear el usuario' };
  }
}

export async function updateUser(
  id: number | string,
  formData: FormData | UpdateUserInput
): Promise<ActionResult<User>> {
  // Validar ID
  const idValidation = IdSchema.safeParse(id);
  if (!idValidation.success) {
    return { success: false, message: 'ID inválido' };
  }

  // Convertir y validar datos
  const rawData = formData instanceof FormData 
    ? Object.fromEntries(formData.entries()) 
    : formData;
  
  const validation = UpdateUserSchema.safeParse(rawData);
  
  if (!validation.success) {
    return {
      success: false,
      message: 'Datos inválidos',
      errors: validation.error.issues.map(e => `${e.path.join('.')}: ${e.message}`)
    };
  }

  try {
    const { email, bio } = validation.data;
    
    const user = await prisma.user.update({
      where: { id: idValidation.data },
      data: {
        ...(email && { email }),
        ...(bio !== undefined && {
          profile: {
            upsert: {
              create: { bio },
              update: { bio }
            }
          }
        }),
      },
      include: { 
        profile: true,
        posts: true
      },
    });

    revalidatePath('/users');
    revalidatePath(`/users/${id}`);

    return { 
      success: true, 
      data: user,
      message: 'Usuario actualizado exitosamente' 
    };
  } catch (err: any) {
    if (err.code === 'P2002') {
      return { success: false, message: 'Este email ya está registrado' };
    }
    return { success: false, message: 'Error al actualizar el usuario' };
  }
}

export async function deleteUser(
  id: number | string
): Promise<ActionResult<null>> {
  const validation = IdSchema.safeParse(id);
  
  if (!validation.success) {
    return { success: false, message: 'ID inválido' };
  }

  try {
    await prisma.user.delete({ 
      where: { id: validation.data } 
    });

    revalidatePath('/users');
    
    return { success: true, data: null, message: 'Usuario eliminado exitosamente' };
  } catch (error) {
    console.error('Error eliminando usuario:', error);
    return { success: false, message: 'Error al eliminar el usuario' };
  }
}

// ========================================
// 📝 POST ACTIONS (implementar similar)
// ========================================

export async function getAllPosts() {
  try {
    const posts = await prisma.post.findMany({
      include: { 
        user: true,
        postTags: { 
          include: { tag: true } 
        } 
      },
      orderBy: { id: 'desc' }
    });
    return posts;
  } catch (error) {
    console.error('Error obteniendo posts:', error);
    throw new Error('Error al obtener los posts');
  }
}

// ... continuar con resto de funciones usando el mismo patrón
```

---

## 3️⃣ **page.jsx** - Cómo usar en componentes cliente

### ✅ Opción Recomendada: Server Actions directamente

```jsx
"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
// ✅ Importar Server Actions con autocompletado TypeScript
import { createUser, getAllUsers, deleteUser } from "@/lib/actions";

export default function UsersPage() {
  const [users, setUsers] = useState([]);
  const [form, setForm] = useState({ email: "", bio: "" });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // ✅ Cargar usuarios usando Server Action
  async function load() {
    setLoading(true);
    setError(null);
    try {
      const users = await getAllUsers();
      setUsers(users);
    } catch (error) {
      console.error("Error cargando usuarios:", error);
      setError("Error al cargar usuarios");
    }
    setLoading(false);
  }

  // ✅ Crear usuario con validación Zod automática
  async function handleCreateUser(e) {
    e.preventDefault();
    if (!form.email) return alert("Email requerido");
    
    setLoading(true);
    try {
      // ✅ Llamar Server Action directamente
      const result = await createUser({ 
        email: form.email, 
        bio: form.bio || undefined
      });
      
      // ✅ Manejar respuesta tipada
      if (!result.success) {
        alert(result.message);
        if (result.errors) {
          console.log("Errores de validación:", result.errors);
        }
        return;
      }
      
      alert(result.message || "Usuario creado!");
      setForm({ email: "", bio: "" });
      await load(); // Recargar lista
    } catch (error) {
      console.error("Error creando usuario:", error);
      alert("Error al crear usuario");
    }
    setLoading(false);
  }

  // ✅ Eliminar usuario con confirmación
  async function handleDeleteUser(userId, userEmail) {
    if (!confirm(`¿Eliminar usuario "${userEmail}"?`)) return;
    
    setLoading(true);
    try {
      const result = await deleteUser(userId);
      
      if (!result.success) {
        alert(result.message);
        return;
      }
      
      alert(result.message);
      await load();
    } catch (error) {
      console.error("Error:", error);
      alert("Error al eliminar usuario");
    }
    setLoading(false);
  }

  useEffect(() => { load(); }, []);

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="bg-white rounded-lg shadow-lg p-6">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">
          👤 Gestión de Usuarios
        </h1>
        <p className="text-gray-600">
          Crea y administra usuarios con validación Zod
        </p>
      </div>

      {/* Mostrar errores globales */}
      {error && (
        <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded">
          {error}
        </div>
      )}

      {/* Formulario */}
      <div className="bg-white rounded-lg shadow-lg p-6">
        <h2 className="text-xl font-semibold text-gray-900 mb-4">
          ➕ Crear Nuevo Usuario
        </h2>
        <form onSubmit={handleCreateUser} className="space-y-4">
          <div className="grid md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Email *
              </label>
              <input 
                value={form.email} 
                onChange={(e) => setForm({ ...form, email: e.target.value })} 
                placeholder="usuario@email.com" 
                type="email"
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                required
                disabled={loading}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Bio (opcional)
              </label>
              <input 
                value={form.bio} 
                onChange={(e) => setForm({ ...form, bio: e.target.value })} 
                placeholder="Descripción del usuario" 
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                disabled={loading}
              />
            </div>
          </div>
          <button 
            type="submit" 
            className="bg-blue-600 text-white px-6 py-2 rounded-md hover:bg-blue-700 transition-colors font-medium disabled:opacity-50"
            disabled={loading}
          >
            {loading ? "Creando..." : "Crear Usuario"}
          </button>
        </form>
      </div>

      {/* Lista de Usuarios */}
      <div className="bg-white rounded-lg shadow-lg p-6">
        <h2 className="text-xl font-semibold text-gray-900 mb-4">
          📋 Lista de Usuarios
        </h2>
        {loading ? (
          <div className="flex items-center justify-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
            <span className="ml-2 text-gray-600">Cargando...</span>
          </div>
        ) : users.length === 0 ? (
          <p className="text-gray-500 text-center py-8">
            No hay usuarios registrados
          </p>
        ) : (
          <div className="grid gap-4">
            {users.map((user) => (
              <div 
                key={user.id} 
                className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow"
              >
                <div className="flex items-center justify-between">
                  <div className="flex-1">
                    <h3 className="font-semibold text-gray-900">
                      {user.email}
                    </h3>
                    {user.profile && (
                      <p className="text-gray-600 mt-1">{user.profile.bio}</p>
                    )}
                    <div className="flex items-center space-x-4 mt-2 text-sm text-gray-500">
                      <span>🆔 ID: {user.id}</span>
                    </div>
                  </div>
                  <div className="flex space-x-2">
                    <Link 
                      href={`/users/${user.id}`}
                      className="bg-blue-100 text-blue-700 px-3 py-1 rounded hover:bg-blue-200 transition-colors text-sm font-medium"
                    >
                      ✏️ Editar
                    </Link>
                    <button
                      onClick={() => handleDeleteUser(user.id, user.email)}
                      className="bg-red-100 text-red-700 px-3 py-1 rounded hover:bg-red-200 transition-colors text-sm font-medium"
                      disabled={loading}
                    >
                      🗑️ Eliminar
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
```

---

## 🎯 VENTAJAS DE ESTA ESTRUCTURA

### 1. **Separación clara de responsabilidades**
```
schemas.ts   → Validación y tipos
actions.ts   → Lógica de negocio
page.jsx     → UI y estado
```

### 2. **Type safety completo**
```typescript
// ✅ TypeScript sabe exactamente qué esperar
const result = await createUser({ email: "test@test.com" });
if (result.success) {
  console.log(result.data.email); // ✅ Autocompletado
  console.log(result.errors); // ❌ Error: no existe en success=true
}
```

### 3. **Validación automática sin código repetitivo**
```typescript
// ❌ Antes: repetir en cada función
if (!email) throw new Error("Email requerido");
if (!email.includes("@")) throw new Error("Email inválido");

// ✅ Ahora: definir una vez, usar siempre
const CreateUserSchema = z.object({
  email: z.string().email("Email inválido").min(1, "Email requerido"),
});
```

### 4. **Mensajes de error específicos**
```typescript
// ✅ Errores detallados por campo
{
  success: false,
  message: "Datos inválidos",
  errors: [
    "email: Email inválido",
    "bio: Bio muy larga"
  ]
}
```

### 5. **Reutilización de esquemas**
```typescript
// ✅ Crear, actualizar, validar forms - mismo esquema
export const CreateUserSchema = z.object({ email, bio });
export const UpdateUserSchema = CreateUserSchema.partial(); // Todos opcionales
```

---

## 📋 COMPARACIÓN

| Aspecto | API Routes | Server Actions + Zod |
|---------|-----------|---------------------|
| Código | Más líneas | ✅ Menos código |
| Validación | Manual | ✅ Automática |
| Tipos | Manual | ✅ Inferidos |
| Errores | Genéricos | ✅ Específicos |
| Cache | Manual | ✅ Automático |
| Rendimiento | Más requests | ✅ Menos overhead |

---

## ✅ RESUMEN: Pasos para implementar

1. **Crear `schemas.ts`** con esquemas Zod
2. **Actualizar `actions.ts`** con validación Zod
3. **Usar en `page.jsx`** importando las funciones directamente
4. **Disfrutar** de validación automática y type safety

**Resultado:** Código más limpio, seguro y mantenible 🚀
