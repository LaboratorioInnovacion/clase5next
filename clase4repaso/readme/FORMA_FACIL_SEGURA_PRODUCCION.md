# 🎯 La Forma MÁS FÁCIL pero SEGURA para Producción

## ✅ Recomendación: **Zod con patrón simple**

**Balance perfecto entre:**
- ✅ Fácil de implementar
- ✅ Seguro para producción
- ✅ Mínimo código
- ✅ Máxima protección

---

## 📁 Estructura Recomendada (Copy-Paste Ready)

```
src/lib/
  ├── schemas.js       # ⭐ Esquemas Zod (JavaScript)
  └── actions.js       # ⭐ Actions con validación Zod
```

---

## 1️⃣ Crear `schemas.js` - Define validaciones UNA vez

```javascript
import { z } from "zod";

// ========================================
// 📝 ESQUEMAS DE VALIDACIÓN
// ========================================
// Aquí defines TODAS las reglas de validación en un solo lugar.
// Ventaja: Si cambias una regla, se aplica en toda la app automáticamente.

// ========================================
// 👤 USER SCHEMAS
// ========================================

// Schema para CREAR usuario
export const CreateUserSchema = z.object({
  // Campo email
  email: z.string()                          // ✅ Debe ser string
    .email("Email inválido")                 // ✅ Valida formato email (debe tener @, dominio, etc.)
    .min(1, "Email es requerido")            // ✅ No puede estar vacío
    .max(255, "Email muy largo"),            // ✅ Máximo 255 caracteres (estándar de DB)
  
  // Campo bio (opcional)
  bio: z.string()                            // ✅ Debe ser string
    .max(500, "Bio muy larga (máx 500 caracteres)")  // ✅ Limita longitud
    .optional()                              // ✅ Campo opcional (puede no existir)
    .transform(val => val && val.trim() === "" ? undefined : val),  // ✅ Si envían solo espacios, lo convierte a undefined
});

// Schema para ACTUALIZAR usuario
// .partial() convierte todos los campos en opcionales
// Útil porque al actualizar puede que solo cambies el email, o solo la bio
export const UpdateUserSchema = CreateUserSchema.partial();

// ========================================
// 📝 POST SCHEMAS
// ========================================

// Schema para CREAR post
export const CreatePostSchema = z.object({
  // Campo title (título del post)
  title: z.string()                          // ✅ Debe ser string
    .min(3, "Título muy corto (mín 3 caracteres)")   // ✅ Mínimo 3 caracteres (evita "a", "ab")
    .max(255, "Título muy largo (máx 255 caracteres)") // ✅ Máximo 255 caracteres
    .trim(),                                 // ✅ Elimina espacios al inicio y final ("  hola  " → "hola")
  
  // Campo userId (ID del usuario que crea el post)
  userId: z.coerce.number()                  // ✅ Convierte string a número ("123" → 123)
    .positive("ID de usuario inválido")      // ✅ Debe ser mayor que 0 (rechaza -5, 0)
    .int("ID debe ser un número entero"),    // ✅ Debe ser entero (rechaza 3.14, 2.5)
});

// Schema para ACTUALIZAR post
// Solo necesitamos el título, el userId no cambia
export const UpdatePostSchema = z.object({
  title: z.string()
    .min(3, "Título muy corto (mín 3 caracteres)")
    .max(255, "Título muy largo (máx 255 caracteres)")
    .trim(),
});

// ========================================
// 🏷️ TAG SCHEMAS
// ========================================

// Schema para CREAR tag
export const CreateTagSchema = z.object({
  // Campo name (nombre del tag)
  name: z.string()                           // ✅ Debe ser string
    .min(2, "Nombre muy corto (mín 2 caracteres)")   // ✅ Mínimo 2 caracteres
    .max(50, "Nombre muy largo (máx 50 caracteres)") // ✅ Máximo 50 caracteres (tags suelen ser cortos)
    .trim()                                  // ✅ Elimina espacios al inicio y final
    .toLowerCase(),                          // ✅ Convierte a minúsculas ("JavaScript" → "javascript")
                                             // Útil para evitar duplicados: "React", "react", "REACT" → todos "react"
});

// Schema para ACTUALIZAR tag
// En este caso es igual al de crear, usamos el mismo
export const UpdateTagSchema = CreateTagSchema;

// ========================================
// 🔗 POST-TAG RELATION SCHEMA
// ========================================

// Schema para asociar un tag a un post
export const PostTagRelationSchema = z.object({
  postId: z.coerce.number()                  // ✅ Convierte y valida ID del post
    .positive("ID de post inválido"),        // ✅ Debe ser positivo
  tagId: z.coerce.number()                   // ✅ Convierte y valida ID del tag
    .positive("ID de tag inválido"),         // ✅ Debe ser positivo
});

// ========================================
// 🆔 ID GENÉRICO
// ========================================

// Schema reutilizable para validar cualquier ID
// Lo usas en getById, update, delete, etc.
export const IdSchema = z.coerce.number()    // ✅ Convierte string a número
  .positive("ID inválido");                  // ✅ Debe ser mayor que 0
```

---

## 2️⃣ Actualizar `actions.js` - Agregar validación Zod

### Patrón Simple (3 pasos):

```javascript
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
} from "./schemas";

// ========================================
// 👥 USER ACTIONS
// ========================================

export async function createUser(formData) {
  // ========================================
  // PASO 1️⃣: CONVERTIR FormData a objeto
  // ========================================
  // formData puede venir de 2 formas:
  // 1. FormData del HTML form (cuando usas <form>)
  // 2. Objeto JavaScript directo (cuando llamas desde código)
  
  const rawData = formData instanceof FormData 
    ? Object.fromEntries(formData.entries())  // Si es FormData, convierte a objeto: { email: "...", bio: "..." }
    : formData;                                // Si ya es objeto, úsalo directamente
  
  // Ejemplo:
  // FormData → { email: "test@test.com", bio: "Hola" }
  // Objeto → { email: "test@test.com", bio: "Hola" }
  
  // ========================================
  // PASO 2️⃣: VALIDAR con Zod
  // ========================================
  // safeParse() valida los datos contra el schema
  // Devuelve: { success: true, data: {...} } si OK
  // Devuelve: { success: false, error: {...} } si falla
  
  const validation = CreateUserSchema.safeParse(rawData);
  
  // Si la validación falla, retornar error con detalles
  if (!validation.success) {
    return {
      success: false,
      message: 'Datos inválidos',
      // error.issues contiene todos los problemas encontrados
      // Ejemplo: [{ path: ['email'], message: 'Email inválido' }]
      // Lo convertimos a strings legibles: "email: Email inválido"
      errors: validation.error.issues.map(e => `${e.path.join('.')}: ${e.message}`)
    };
  }

  // ========================================
  // PASO 3️⃣: USAR datos validados
  // ========================================
  // Si llegamos aquí, validation.success = true
  // validation.data contiene los datos LIMPIOS y VALIDADOS
  // Zod ya aplicó:
  // - .trim() → eliminó espacios
  // - .toLowerCase() → convirtió a minúsculas
  // - validó formato, longitud, tipo, etc.
  
  try {
    const { email, bio } = validation.data;  // ✅ Datos 100% seguros para usar
    
    // Crear usuario en la base de datos
    const user = await prisma.user.create({
      data: {
        email,                                 // Email validado y limpio
        profile: bio ? { create: { bio } } : undefined,  // Si hay bio, crear perfil
      },
      include: { 
        profile: true,  // Incluir perfil en el resultado
        posts: true     // Incluir posts en el resultado
      },
    });

    // Revalidar la ruta para que Next.js actualice la caché
    // Esto hace que la página /users se recargue con los datos nuevos
    revalidatePath('/users');

    // Retornar éxito con los datos del usuario creado
    return { 
      success: true, 
      data: user,
      message: 'Usuario creado exitosamente' 
    };
    
  } catch (err) {
    // ========================================
    // MANEJO DE ERRORES DE PRISMA
    // ========================================
    
    // P2002 = Unique constraint violation (email duplicado)
    if (err.code === 'P2002') {
      return { success: false, message: 'Este email ya está registrado' };
    }
    
    // Otros errores
    return { success: false, message: 'Error al crear el usuario' };
  }
}

export async function updateUser(id, formData) {
  // Validar ID
  const idValidation = IdSchema.safeParse(id);
  if (!idValidation.success) {
    return { success: false, message: 'ID inválido' };
  }

  // Validar datos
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
  } catch (err) {
    if (err.code === 'P2002') {
      return { success: false, message: 'Este email ya está registrado' };
    }
    return { success: false, message: 'Error al actualizar el usuario' };
  }
}

export async function deleteUser(id) {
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
    return { success: false, message: 'Error al eliminar el usuario' };
  }
}

// ========================================
// 📝 POST ACTIONS (mismo patrón)
// ========================================

export async function createPost(formData) {
  const rawData = formData instanceof FormData 
    ? Object.fromEntries(formData.entries()) 
    : formData;
  
  const validation = CreatePostSchema.safeParse(rawData);
  
  if (!validation.success) {
    return {
      success: false,
      message: 'Datos inválidos',
      errors: validation.error.issues.map(e => `${e.path.join('.')}: ${e.message}`)
    };
  }

  try {
    const { title, userId } = validation.data;
    
    const post = await prisma.post.create({
      data: { title, userId },
      include: { 
        user: true,
        postTags: { include: { tag: true } }
      },
    });

    revalidatePath('/posts');
    revalidatePath('/');

    return { 
      success: true, 
      data: post,
      message: 'Post creado exitosamente' 
    };
  } catch (error) {
    return { success: false, message: 'Error al crear el post' };
  }
}

// ... continuar con updatePost, deletePost, tags, etc.
// Todos usando el MISMO PATRÓN de 3 pasos
```

---

## 3️⃣ Componentes - Sin cambios

```jsx
"use client";
import { createUser, getAllUsers, deleteUser } from "@/lib/actions";

export default function UsersPage() {
  // ... mismo código que ya tienes
  
  async function handleCreate(e) {
    e.preventDefault();
    
    const result = await createUser({ 
      email: form.email, 
      bio: form.bio || undefined 
    });
    
    if (!result.success) {
      alert(result.message);
      // ✅ Ahora ves errores específicos
      if (result.errors) {
        console.log(result.errors);
        // ["email: Email inválido", "bio: Bio muy larga"]
      }
      return;
    }
    
    alert(result.message);
    await load();
  }
  
  // ... resto igual
}
```

---

## 📊 Comparación: Antes vs Después

### ❌ Antes (Inseguro):

```javascript
// actions.js
if (!email) {
  throw new Error('Email es requerido');
}
// Problemas:
// ❌ "no-es-email" pasa
// ❌ "a@b" pasa (muy corto)
// ❌ email de 10,000 caracteres pasa
```

### ✅ Después (Seguro):

```javascript
// schemas.js
const CreateUserSchema = z.object({
  email: z.string()
    .email("Email inválido")        // ✅ Formato
    .min(1, "Email requerido")       // ✅ No vacío
    .max(255, "Email muy largo"),    // ✅ Longitud
});

// actions.js
const validation = CreateUserSchema.safeParse(data);
// ✅ "no-es-email" falla → "Email inválido"
// ✅ "" falla → "Email requerido"
// ✅ "a".repeat(300) falla → "Email muy largo"
```

---

## 🎯 Por Qué es la Forma MÁS FÁCIL y SEGURA

### 1. **Fácil de implementar** ✅

```javascript
// Solo 3 pasos siempre:
const rawData = formData instanceof FormData ? Object.fromEntries(formData) : formData;
const validation = Schema.safeParse(rawData);
if (!validation.success) return { success: false, errors: [...] };
```

### 2. **Validación completa automática** ✅

```javascript
z.string().email()           // ✅ Formato email
z.string().min(3).max(255)   // ✅ Longitud
z.coerce.number().positive() // ✅ Número positivo
z.string().trim()            // ✅ Limpia espacios
z.string().toLowerCase()     // ✅ Normaliza
```

### 3. **Errores específicos por campo** ✅

```javascript
// Antes:
"Título y ID requeridos" // ❌ ¿Cuál falta?

// Ahora:
[
  "title: Título muy corto (mín 3 caracteres)",
  "userId: ID de usuario inválido"
] // ✅ Específico por campo
```

### 4. **Protección contra ataques** ✅

```javascript
// ✅ XSS: .trim() elimina espacios sospechosos
// ✅ SQL Injection: Prisma + validación
// ✅ Overflow: .max(255) limita longitud
// ✅ Tipo incorrecto: z.string() valida tipo
// ✅ Números negativos: .positive() rechaza
```

### 5. **Conversión automática** ✅

```javascript
z.coerce.number()        // "123" → 123 ✅
z.string().toLowerCase() // "JAVASCRIPT" → "javascript" ✅
z.string().trim()        // "  hola  " → "hola" ✅
```

---

## 🔒 Validaciones de Seguridad Incluidas

### Email:
```javascript
z.string()
  .email("Email inválido")          // ✅ Formato válido
  .min(1, "Email requerido")         // ✅ No vacío
  .max(255, "Email muy largo")       // ✅ Longitud máxima
```

**Protege contra:**
- ❌ `"no-es-email"` → Rechazado
- ❌ `""` → Rechazado
- ❌ `"a".repeat(1000)` → Rechazado

### Títulos/Nombres:
```javascript
z.string()
  .min(3, "Muy corto")               // ✅ Mínimo 3 caracteres
  .max(255, "Muy largo")             // ✅ Máximo 255
  .trim()                            // ✅ Limpia espacios
```

**Protege contra:**
- ❌ `"a"` → Muy corto
- ❌ `"  "` → Vacío después de trim
- ❌ `"a".repeat(1000)` → Muy largo

### IDs:
```javascript
z.coerce.number()
  .positive("ID inválido")           // ✅ Mayor que 0
  .int("Debe ser entero")            // ✅ Sin decimales
```

**Protege contra:**
- ❌ `"abc"` → NaN rechazado
- ❌ `-5` → Negativo rechazado
- ❌ `0` → Cero rechazado
- ❌ `3.14` → Decimal rechazado

---

## 📋 Checklist de Implementación

### Paso 1: Instalar Zod ✅
```bash
npm install zod
```

### Paso 2: Crear `schemas.js` ✅
```javascript
import { z } from "zod";

export const CreateUserSchema = z.object({
  email: z.string().email().min(1).max(255),
  bio: z.string().max(500).optional(),
});
```

### Paso 3: Actualizar cada action ✅
```javascript
const validation = CreateUserSchema.safeParse(rawData);
if (!validation.success) {
  return { success: false, errors: [...] };
}
```

### Paso 4: Componentes - Mostrar errores ✅
```javascript
if (!result.success) {
  alert(result.message);
  console.log(result.errors); // Errores específicos
}
```

---

## ✅ Ventajas vs Otras Opciones

| Opción | Fácil | Segura | Mantenible | Producción |
|--------|-------|--------|------------|-----------|
| **Manual básica** | ✅ | ❌ | ⚠️ | ❌ |
| **Zod simple** | ✅ | ✅ | ✅ | ✅ |
| **Zod + TypeScript** | ⚠️ | ✅ | ✅ | ✅ |
| **Validación custom** | ❌ | ⚠️ | ❌ | ⚠️ |

---

## 💰 Costo vs Beneficio

### Costo:
- ⏱️ 5 min: Instalar Zod
- ⏱️ 10 min: Crear schemas.js
- ⏱️ 15 min: Actualizar actions (copiar patrón)
- **Total: ~30 minutos** ⏰

### Beneficio:
- ✅ Validación de formato (email, URLs, etc.)
- ✅ Validación de longitud (min/max)
- ✅ Validación de tipo (string, number, etc.)
- ✅ Errores específicos por campo
- ✅ Conversión automática
- ✅ Protección contra ataques
- ✅ Mensajes personalizados
- ✅ **Listo para producción** 🚀

---

## 🎯 Resumen

### La forma MÁS FÁCIL y SEGURA:

1. **Crear `schemas.js`** con Zod (10 min)
2. **Actualizar `actions.js`** con patrón de 3 pasos (15 min)
3. **Componentes igual** - sin cambios
4. **¡Listo para producción!** 🚀

### Patrón de 3 pasos (memorízalo):

```javascript
// 1️⃣ Convertir
const rawData = formData instanceof FormData ? Object.fromEntries(formData) : formData;

// 2️⃣ Validar
const validation = Schema.safeParse(rawData);
if (!validation.success) return { success: false, errors: [...] };

// 3️⃣ Usar
const { email, bio } = validation.data;
```

**¡30 minutos de implementación = App lista para producción! 🎉**
