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
// estos esquemas nos ayudan a validar los datos que recibimos en las
// acciones del servidor (server actions) y en las API routes atraves de formData Estructura de formularios.
// zod utiliza el helper para poder mapear el objeto formData con el schema correspondiente para cada caso.
// tambien los usamos en el front-end para validar antes de enviar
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

// ========================================
// 🔧 HELPER FUNCTION - Validación Simplificada
// ========================================

/**
 * Valida FormData o Object con un schema de Zod
 * Convierte FormData a objeto automáticamente y retorna resultado validado
 * 
 * @param {z.ZodSchema} schema - Schema de Zod para validar
 * @param {FormData|Object} data - Datos a validar (FormData o objeto)
 * @returns {Object} { success: boolean, data?: any, message?: string, errors?: string[] }
 * 
 * @example
 * const result = validateFormData(CreateUserSchema, formData);
 * if (!result.success) return result;
 * const { email, bio } = result.data;
 */
export function validateFormData(schema, data) {
  // Convertir FormData a objeto si es necesario
  const rawData = data instanceof FormData 
    ? Object.fromEntries(data.entries())
    : data;
  
  // Validar con Zod
  const validation = schema.safeParse(rawData);
  
  // Si falla la validación, retornar errores
  if (!validation.success) {
    return {
      success: false,
      message: 'Datos inválidos',
      errors: validation.error.issues.map(e => `${e.path.join('.')}: ${e.message}`)
    };
  }
  
  // Si es exitoso, retornar datos validados
  return {
    success: true,
    data: validation.data
  };
}
