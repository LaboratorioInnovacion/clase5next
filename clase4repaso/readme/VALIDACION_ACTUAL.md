# 🔍 Tipos de Validación en tu `actions.js`

## 📊 Resumen: Validación **BÁSICA MANUAL**

Tu `actions.js` actual usa **validación manual básica** con `if` statements. Es simple pero limitada.

---

## ✅ Validaciones que SÍ tienes

### 1. **Validación de Campos Requeridos** ✅

```javascript
// createUser
if (!email) {
  throw new Error('Email es requerido');
}

// createPost
if (!title || !userId) {
  throw new Error('Título y ID de usuario son requeridos');
}

// createTag
if (!name || !name.toString().trim()) {
  throw new Error('Nombre del tag es requerido');
}
```

**Lo que valida:**
- ✅ Campo no vacío
- ✅ Campo no undefined/null

**Ejemplos que PASAN:**
```javascript
createUser({ email: "test@test.com" }) // ✅
createPost({ title: "Mi post", userId: 1 }) // ✅
createTag({ name: "JavaScript" }) // ✅
```

---

### 2. **Validación de Strings Vacíos con `.trim()`** ✅

```javascript
// createTag
if (!name || !name.toString().trim()) {
  throw new Error('Nombre del tag es requerido');
}

const tag = await prisma.tag.create({
  data: { 
    name: name.toString().trim() // Elimina espacios
  },
});
```

**Lo que valida:**
- ✅ Campo no solo espacios en blanco

**Ejemplos:**
```javascript
createTag({ name: "   " }) // ❌ Error: requerido
createTag({ name: "  JS  " }) // ✅ Guarda "JS"
```

---

### 3. **Validación de Errores de Prisma** ✅

```javascript
catch (error) {
  if (error.code === 'P2002') {
    return { success: false, message: 'Este email ya está registrado' };
  }
  return { success: false, message: error.message };
}
```

**Lo que valida:**
- ✅ Duplicados (P2002) - unique constraint
- ✅ Otros errores de base de datos

**Ejemplos:**
```javascript
createUser({ email: "test@test.com" }) // ✅ Primera vez
createUser({ email: "test@test.com" }) // ❌ "Este email ya está registrado"
```

---

### 4. **Conversión de Tipos** ✅

```javascript
// Conversión a string
email: email.toString()

// Conversión a número
userId: Number(userId)

// Conversión de ID
const postId = Number(id);
```

**Lo que hace:**
- ✅ Convierte FormData values a tipos correctos
- ✅ Asegura que IDs sean números

---

## ❌ Validaciones que NO tienes

### 1. **Formato de Email** ❌

```javascript
// ❌ NO valida formato
if (!email) {
  throw new Error('Email es requerido');
}

// ✅ Acepta cualquier string:
createUser({ email: "esto-no-es-un-email" }) // ✅ PASA (mal!)
createUser({ email: "invalido@" }) // ✅ PASA (mal!)
createUser({ email: "sin-arroba.com" }) // ✅ PASA (mal!)
```

**Problema:** Guardas emails inválidos en la base de datos.

---

### 2. **Longitud Máxima/Mínima** ❌

```javascript
// ❌ NO valida longitud
if (!title) {
  throw new Error('Título es requerido');
}

// ✅ Acepta cualquier longitud:
createPost({ 
  title: "a", // ✅ 1 carácter - muy corto
  userId: 1 
}) 

createPost({ 
  title: "a".repeat(10000), // ✅ 10,000 caracteres - muy largo
  userId: 1 
})
```

**Problema:** Puedes tener títulos de 1 carácter o de 10,000 caracteres.

---

### 3. **Validación de Números** ❌

```javascript
// ❌ NO valida que sea un número válido
userId: Number(userId)

// Ejemplos problemáticos:
Number("abc") // NaN ❌
Number(-5) // -5 ❌ (ID negativo)
Number(0) // 0 ❌ (ID cero)
Number("") // 0 ❌
```

**Problema:** Puedes pasar IDs inválidos (NaN, negativos, cero).

---

### 4. **Validación de Tipos** ❌

```javascript
// ❌ NO valida tipos de datos
const title = formData.title;

// Acepta cualquier tipo:
createPost({ title: 123, userId: 1 }) // ✅ número como título
createPost({ title: {}, userId: 1 }) // ✅ objeto como título
createPost({ title: [], userId: 1 }) // ✅ array como título
```

**Problema:** Tipos incorrectos pueden causar errores inesperados.

---

### 5. **Mensajes de Error Específicos** ❌

```javascript
if (!title || !userId) {
  throw new Error('Título y ID de usuario son requeridos');
}

// ❌ Si falla, no sabes cuál campo está mal:
// - ¿Falta el título?
// - ¿Falta el userId?
// - ¿Faltan ambos?
```

**Problema:** Error genérico, no específico por campo.

---

### 6. **Validación de Relaciones** ❌

```javascript
// ❌ NO valida que el userId exista
const post = await prisma.post.create({
  data: { 
    title: "Mi post",
    userId: 999999 // Usuario que no existe
  },
});
```

**Problema:** Prisma lanza error críptico si el usuario no existe.

---

## 📊 Tabla Comparativa

| Validación | Tu actions.js | Con Zod | Con Library |
|-----------|--------------|---------|-------------|
| **Campo requerido** | ✅ Manual `if (!field)` | ✅ `.min(1)` | ✅ Automático |
| **Formato email** | ❌ NO | ✅ `.email()` | ✅ Regex |
| **Longitud min/max** | ❌ NO | ✅ `.min(3).max(255)` | ✅ Validadores |
| **Tipo de dato** | ❌ NO | ✅ `.string()/.number()` | ✅ Type checking |
| **Números positivos** | ❌ NO | ✅ `.positive()` | ✅ Validadores |
| **Errores específicos** | ❌ Genéricos | ✅ Por campo | ✅ Por campo |
| **Strings vacíos** | ✅ `.trim()` | ✅ `.trim()` | ✅ Sanitización |
| **Duplicados DB** | ✅ `P2002` | ✅ `P2002` | ✅ `P2002` |

---

## 🔍 Ejemplos de Problemas Reales

### Problema 1: Email inválido pasa
```javascript
const result = await createUser({ 
  email: "no-es-email" // ❌ Pasa validación
});
// ✅ result.success = true
// 😱 Email inválido guardado en DB
```

### Problema 2: Título muy largo pasa
```javascript
const result = await createPost({ 
  title: "a".repeat(10000), // 10,000 caracteres
  userId: 1 
});
// ✅ Pasa validación
// 😱 Puede romper la UI
```

### Problema 3: ID inválido pasa
```javascript
const result = await createPost({ 
  title: "Mi post",
  userId: "abc" // String, no número
});
// Number("abc") = NaN
// 😱 Prisma error: userId no válido
```

### Problema 4: No sabes qué campo falla
```javascript
const result = await createPost({ 
  title: "", // Vacío
  userId: "" // Vacío
});
// Error: "Título y ID de usuario son requeridos"
// 😕 ¿Cuál falta? ¿Ambos?
```

---

## ✅ Solución: Agregar Zod

### Antes (Manual):
```javascript
if (!email) {
  throw new Error('Email es requerido');
}
// ❌ No valida formato
// ❌ No valida longitud
// ❌ Error genérico
```

### Después (Zod):
```javascript
const CreateUserSchema = z.object({
  email: z.string()
    .email("Email inválido")           // ✅ Formato
    .min(1, "Email requerido")          // ✅ No vacío
    .max(255, "Email muy largo"),       // ✅ Longitud
  bio: z.string()
    .max(500, "Bio muy larga")          // ✅ Longitud
    .optional()                          // ✅ Opcional
});

const validation = CreateUserSchema.safeParse(data);

if (!validation.success) {
  return {
    success: false,
    errors: [
      "email: Email inválido",          // ✅ Específico
      "bio: Bio muy larga"              // ✅ Por campo
    ]
  };
}
```

---

## 🎯 Resumen

### Tu validación actual:
- ✅ **Suficiente para aprender**
- ✅ **Simple de entender**
- ⚠️ **Básica/limitada**
- ❌ **No validación de formato**
- ❌ **No validación de longitud**
- ❌ **Errores genéricos**

### Cuándo es suficiente:
- ✅ Proyectos de práctica
- ✅ Prototipos rápidos
- ✅ Demos sencillas

### Cuándo necesitas más:
- ❌ Aplicaciones en producción
- ❌ Formularios complejos
- ❌ Validación estricta
- ❌ Múltiples campos opcionales

---

## 💡 Recomendación

**Para tu proyecto actual:** Está bien así ✅  
**Para proyectos reales:** Agregar Zod 🚀

**Diferencia:**
```javascript
// Tu código actual (básico)
if (!email) throw new Error('Email es requerido');
// ❌ "no-es-email" pasa

// Con Zod (robusto)
z.string().email("Email inválido")
// ✅ "no-es-email" falla
```

**¡Tu código funciona, pero Zod lo hace más robusto! 🎯**
