# 🎯 Cómo evitar Hardcode con Zod - Guía Completa

## ❌ ANTES (con hardcode)

```typescript
export async function createUser(formData: FormData | CreateUserData) {
  try {
    // ⚠️ Extracción manual repetitiva
    const email = formData instanceof FormData ? formData.get('email') as string : formData.email;
    const bio = formData instanceof FormData ? formData.get('bio') as string : formData.bio;

    // ⚠️ Validación manual básica
    if (!email) {
      throw new Error('Email es requerido');
    }
    // ❌ NO valida formato de email
    // ❌ NO valida longitud máxima
    // ❌ Mensajes de error genéricos

    const user = await prisma.user.create({
      data: {
        email: email.toString(),
        profile: bio ? { create: { bio: bio.toString() } } : undefined,
      },
      include: { profile: true, posts: true },
    });

    return { success: true, data: user };
  } catch (error: any) {
    // ⚠️ Manejo genérico de errores
    if (error.code === 'P2002') {
      return { success: false, message: 'Este email ya está registrado' };
    }
    return { success: false, message: error.message };
  }
}
```

## ✅ DESPUÉS (con Zod - SIN hardcode)

### 1. Define esquemas una vez (schemas.ts)

```typescript
import { z } from "zod";

export const CreateUserSchema = z.object({
  email: z.string()
    .email("Email inválido")
    .min(1, "Email es requerido")
    .max(255, "Email muy largo"),
  bio: z.string()
    .max(500, "Bio muy larga")
    .optional(),
});

export type CreateUserInput = z.infer<typeof CreateUserSchema>;
```

### 2. Usa el esquema en las acciones

```typescript
export async function createUser(formData: FormData | CreateUserInput) {
  // ✅ Conversión automática FormData -> Object
  const rawData = formData instanceof FormData 
    ? Object.fromEntries(formData.entries()) 
    : formData;
  
  // ✅ Validación completa automática
  const validation = CreateUserSchema.safeParse(rawData);
  
  if (!validation.success) {
    return {
      success: false,
      message: 'Datos inválidos',
      errors: validation.error.issues.map(e => `${e.path}: ${e.message}`)
      // ["email: Email inválido", "bio: Bio muy larga"]
    };
  }

  try {
    const { email, bio } = validation.data; // ✅ Datos tipados y validados
    
    const user = await prisma.user.create({
      data: {
        email,
        profile: bio ? { create: { bio } } : undefined,
      },
      include: { profile: true, posts: true },
    });

    return { success: true, data: user, message: 'Usuario creado exitosamente' };
  } catch (err: any) {
    if (err.code === 'P2002') {
      return { success: false, message: 'Este email ya está registrado' };
    }
    return { success: false, message: 'Error al crear el usuario' };
  }
}
```

---

## 🚀 VENTAJAS PRINCIPALES

### 1. **Centralización de reglas**
```typescript
// Cambiar validación una sola vez
const CreateUserSchema = z.object({
  email: z.string().email().min(5).max(100), // Actualizado aquí
  bio: z.string().max(1000), // Aumentado límite
});

// ✅ Se aplica automáticamente en:
// - createUser()
// - API routes
// - Formularios del frontend
```

### 2. **Validación automática completa**
```typescript
// Zod valida automáticamente:
z.string().email()           // ✅ Formato email válido
z.number().positive()        // ✅ Número positivo
z.string().min(1).max(50)   // ✅ Longitud entre 1 y 50
z.string().trim()            // ✅ Elimina espacios
z.coerce.number()            // ✅ Convierte string a número
```

### 3. **Mensajes de error específicos**
```typescript
// ❌ Antes: "Error al crear usuario"
// ✅ Ahora: ["email: Email inválido", "bio: Bio muy larga"]

const result = await createUser({ email: "invalid", bio: "..." });
if (!result.success) {
  console.log(result.errors);
  // ["email: Email inválido"]
}
```

### 4. **Reutilización de esquemas**
```typescript
const CreateUserSchema = z.object({
  email: z.string().email(),
  bio: z.string().optional(),
});

// ✅ Crear esquema de actualización automáticamente
const UpdateUserSchema = CreateUserSchema.partial();
// Todos los campos son opcionales

// ✅ Extender esquemas
const AdminUserSchema = CreateUserSchema.extend({
  role: z.enum(['admin', 'user']),
  permissions: z.array(z.string()),
});
```

### 5. **Transformaciones automáticas**
```typescript
const PostSchema = z.object({
  title: z.string(),
  userId: z.coerce.number(), // ✅ Convierte "123" -> 123
  published: z.string().transform(val => val === 'true'), // ✅ "true" -> true
});
```

---

## 📋 COMPARACIÓN LÍNEA POR LÍNEA

| Aspecto | Sin Zod (Hardcode) | Con Zod |
|---------|-------------------|---------|
| **Validación de email** | `if (!email)` | `z.string().email()` |
| **Formato email** | ❌ No valida | ✅ Automático |
| **Longitud máxima** | ❌ No valida | ✅ `.max(255)` |
| **Conversión de tipos** | Manual `Number(...)` | ✅ `z.coerce.number()` |
| **Mensajes de error** | Genéricos | ✅ Específicos por campo |
| **Reutilización** | Copiar/pegar código | ✅ Import esquema |
| **Tipos TypeScript** | Manual `interface` | ✅ `z.infer<>` auto |
| **Testing** | Difícil | ✅ Fácil (solo el esquema) |

---

## 🎯 MEJOR PRÁCTICA RECOMENDADA

### Estructura de archivos:

```
src/lib/
  ├── schemas.ts          # ✅ Todos los esquemas Zod
  ├── validation.ts       # ✅ Helpers de validación
  ├── actions.ts          # ✅ Server Actions
  └── prisma.ts
```

### 1. **schemas.ts** - Define una vez
```typescript
import { z } from "zod";

// Esquemas de entrada
export const CreateUserSchema = z.object({
  email: z.string().email("Email inválido").min(1, "Email requerido"),
  bio: z.string().max(500, "Bio muy larga").optional(),
});

export const UpdateUserSchema = CreateUserSchema.partial();
export const IdSchema = z.coerce.number().positive("ID inválido");

// Tipos generados automáticamente
export type CreateUserInput = z.infer<typeof CreateUserSchema>;
export type UpdateUserInput = z.infer<typeof UpdateUserSchema>;
```

### 2. **actions.ts** - Usa los esquemas
```typescript
import { CreateUserSchema, type CreateUserInput } from "./schemas";

export async function createUser(formData: FormData | CreateUserInput) {
  const rawData = formData instanceof FormData 
    ? Object.fromEntries(formData.entries()) 
    : formData;
  
  const validation = CreateUserSchema.safeParse(rawData);
  
  if (!validation.success) {
    return {
      success: false,
      message: 'Datos inválidos',
      errors: validation.error.issues.map(e => `${e.path}: ${e.message}`)
    };
  }

  // ... resto de la lógica ...
}
```

---

## 🔥 EJEMPLOS AVANZADOS DE ZOD

### Validaciones complejas
```typescript
const UserSchema = z.object({
  email: z.string().email(),
  password: z.string()
    .min(8, "Mínimo 8 caracteres")
    .regex(/[A-Z]/, "Debe tener mayúscula")
    .regex(/[0-9]/, "Debe tener número"),
  age: z.number().min(18, "Debes ser mayor de edad"),
  website: z.string().url().optional(),
  acceptTerms: z.literal(true, {
    errorMap: () => ({ message: "Debes aceptar los términos" })
  }),
});
```

### Relaciones y objetos anidados
```typescript
const PostSchema = z.object({
  title: z.string().min(1).max(255),
  userId: z.coerce.number().positive(),
  tags: z.array(z.string()).max(5, "Máximo 5 tags"),
  metadata: z.object({
    views: z.number().default(0),
    likes: z.number().default(0),
  }).optional(),
});
```

### Validaciones condicionales
```typescript
const PaymentSchema = z.object({
  method: z.enum(['card', 'paypal']),
  cardNumber: z.string().optional(),
}).refine(
  (data) => data.method !== 'card' || data.cardNumber,
  { message: "Número de tarjeta requerido para pagos con tarjeta" }
);
```

---

## ✅ RESUMEN: ¿Por qué usar Zod?

1. **Menos código** - No repites validaciones
2. **Más seguro** - Validación completa automática
3. **Mejor DX** - Tipos generados automáticamente
4. **Mantenible** - Cambios en un solo lugar
5. **Testeable** - Pruebas simples de esquemas
6. **Errores claros** - Mensajes específicos por campo

**Conclusión:** Zod elimina el hardcode de validaciones y hace tu código más robusto, mantenible y profesional.
