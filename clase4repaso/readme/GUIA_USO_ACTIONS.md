# 📝 Guía de Uso: Todas las Acciones CRUD

## 🎯 Estructura del Patrón

Todas las acciones siguen el **mismo patrón**:

```typescript
export async function createEntity(
  formData: FormData | CreateEntityInput
): Promise<ActionResult<any>> {
  // 1. Convertir FormData a objeto
  const rawData = formData instanceof FormData 
    ? Object.fromEntries(formData.entries()) 
    : formData;
  
  // 2. Validar con Zod
  const validation = CreateEntitySchema.safeParse(rawData);
  
  if (!validation.success) {
    return {
      success: false,
      message: 'Datos inválidos',
      errors: validation.error.issues.map(e => `${e.path}: ${e.message}`)
    };
  }

  // 3. Ejecutar operación
  try {
    const entity = await prisma.entity.create({
      data: validation.data,
      include: { relations: true }
    });

    revalidatePath('/entities');
    
    return { 
      success: true, 
      data: entity,
      message: 'Entity creado exitosamente' 
    };
  } catch (err: any) {
    // 4. Manejar errores Prisma
    if (err.code === 'P2002') {
      return { success: false, message: 'Ya existe' };
    }
    return { success: false, message: 'Error al crear' };
  }
}
```

---

## 👥 USERS - Cómo usar en componentes

### 📄 `page.jsx` - Usuarios

```jsx
"use client";
import { useState, useEffect } from "react";
import { 
  createUser, 
  getAllUsers, 
  updateUser, 
  deleteUser 
} from "@/lib/actions-completo";

export default function UsersPage() {
  const [users, setUsers] = useState([]);
  const [form, setForm] = useState({ email: "", bio: "" });
  const [loading, setLoading] = useState(false);

  // ✅ LISTAR usuarios
  async function loadUsers() {
    setLoading(true);
    try {
      const data = await getAllUsers();
      setUsers(data);
    } catch (error) {
      alert("Error al cargar usuarios");
    }
    setLoading(false);
  }

  // ✅ CREAR usuario
  async function handleCreate(e) {
    e.preventDefault();
    
    const result = await createUser({ 
      email: form.email, 
      bio: form.bio || undefined 
    });
    
    if (!result.success) {
      alert(result.message);
      // Mostrar errores específicos
      if (result.errors) {
        console.log(result.errors);
      }
      return;
    }
    
    alert(result.message);
    setForm({ email: "", bio: "" });
    await loadUsers();
  }

  // ✅ ACTUALIZAR usuario
  async function handleUpdate(userId) {
    const email = prompt("Nuevo email:");
    const bio = prompt("Nueva bio:");
    
    if (!email) return;
    
    const result = await updateUser(userId, { email, bio });
    
    if (!result.success) {
      alert(result.message);
      return;
    }
    
    alert(result.message);
    await loadUsers();
  }

  // ✅ ELIMINAR usuario
  async function handleDelete(userId, userEmail) {
    if (!confirm(`¿Eliminar usuario "${userEmail}"?`)) return;
    
    const result = await deleteUser(userId);
    
    if (!result.success) {
      alert(result.message);
      return;
    }
    
    alert(result.message);
    await loadUsers();
  }

  useEffect(() => { loadUsers(); }, []);

  return (
    <div className="space-y-8">
      {/* Formulario crear */}
      <form onSubmit={handleCreate} className="space-y-4">
        <input 
          type="email"
          value={form.email} 
          onChange={(e) => setForm({ ...form, email: e.target.value })} 
          placeholder="Email" 
          required
        />
        <input 
          value={form.bio} 
          onChange={(e) => setForm({ ...form, bio: e.target.value })} 
          placeholder="Bio (opcional)" 
        />
        <button type="submit">Crear Usuario</button>
      </form>

      {/* Lista usuarios */}
      {loading ? (
        <p>Cargando...</p>
      ) : (
        users.map((user) => (
          <div key={user.id}>
            <h3>{user.email}</h3>
            {user.profile && <p>{user.profile.bio}</p>}
            <button onClick={() => handleUpdate(user.id)}>Editar</button>
            <button onClick={() => handleDelete(user.id, user.email)}>Eliminar</button>
          </div>
        ))
      )}
    </div>
  );
}
```

---

## 📝 POSTS - Cómo usar en componentes

### 📄 `posts/page.jsx`

```jsx
"use client";
import { useState, useEffect } from "react";
import { 
  createPost, 
  getAllPosts, 
  updatePost, 
  deletePost 
} from "@/lib/actions-completo";

export default function PostsPage() {
  const [posts, setPosts] = useState([]);
  const [form, setForm] = useState({ title: "", userId: "" });

  // ✅ LISTAR posts
  async function loadPosts() {
    try {
      const data = await getAllPosts();
      setPosts(data);
    } catch (error) {
      alert("Error al cargar posts");
    }
  }

  // ✅ CREAR post
  async function handleCreate(e) {
    e.preventDefault();
    
    const result = await createPost({ 
      title: form.title, 
      userId: Number(form.userId) // Zod convierte con z.coerce.number()
    });
    
    if (!result.success) {
      alert(result.message);
      // Ver errores específicos
      if (result.errors) {
        result.errors.forEach(err => console.log(err));
      }
      return;
    }
    
    alert(result.message);
    setForm({ title: "", userId: "" });
    await loadPosts();
  }

  // ✅ ACTUALIZAR post
  async function handleUpdate(postId) {
    const title = prompt("Nuevo título:");
    if (!title) return;
    
    const result = await updatePost(postId, { title });
    
    if (!result.success) {
      alert(result.message);
      return;
    }
    
    alert(result.message);
    await loadPosts();
  }

  // ✅ ELIMINAR post
  async function handleDelete(postId, postTitle) {
    if (!confirm(`¿Eliminar post "${postTitle}"?`)) return;
    
    const result = await deletePost(postId);
    
    if (!result.success) {
      alert(result.message);
      return;
    }
    
    alert(result.message);
    await loadPosts();
  }

  useEffect(() => { loadPosts(); }, []);

  return (
    <div className="space-y-8">
      {/* Formulario crear */}
      <form onSubmit={handleCreate}>
        <input 
          value={form.title} 
          onChange={(e) => setForm({ ...form, title: e.target.value })} 
          placeholder="Título del post" 
          required
        />
        <input 
          type="number"
          value={form.userId} 
          onChange={(e) => setForm({ ...form, userId: e.target.value })} 
          placeholder="ID del usuario" 
          required
        />
        <button type="submit">Crear Post</button>
      </form>

      {/* Lista posts */}
      {posts.map((post) => (
        <div key={post.id}>
          <h3>{post.title}</h3>
          <p>Por: {post.user.email}</p>
          <button onClick={() => handleUpdate(post.id)}>Editar</button>
          <button onClick={() => handleDelete(post.id, post.title)}>Eliminar</button>
        </div>
      ))}
    </div>
  );
}
```

---

## 🏷️ TAGS - Cómo usar en componentes

### 📄 `tags/page.jsx`

```jsx
"use client";
import { useState, useEffect } from "react";
import { 
  createTag, 
  getAllTags, 
  updateTag, 
  deleteTag 
} from "@/lib/actions-completo";

export default function TagsPage() {
  const [tags, setTags] = useState([]);
  const [form, setForm] = useState({ name: "" });

  // ✅ LISTAR tags
  async function loadTags() {
    try {
      const data = await getAllTags();
      setTags(data);
    } catch (error) {
      alert("Error al cargar tags");
    }
  }

  // ✅ CREAR tag
  async function handleCreate(e) {
    e.preventDefault();
    
    const result = await createTag({ name: form.name });
    
    if (!result.success) {
      alert(result.message);
      return;
    }
    
    alert(result.message);
    setForm({ name: "" });
    await loadTags();
  }

  // ✅ ACTUALIZAR tag
  async function handleUpdate(tagId) {
    const name = prompt("Nuevo nombre:");
    if (!name) return;
    
    const result = await updateTag(tagId, { name });
    
    if (!result.success) {
      alert(result.message);
      return;
    }
    
    alert(result.message);
    await loadTags();
  }

  // ✅ ELIMINAR tag
  async function handleDelete(tagId, tagName) {
    if (!confirm(`¿Eliminar tag "${tagName}"?`)) return;
    
    const result = await deleteTag(tagId);
    
    if (!result.success) {
      alert(result.message);
      return;
    }
    
    alert(result.message);
    await loadTags();
  }

  useEffect(() => { loadTags(); }, []);

  return (
    <div className="space-y-8">
      {/* Formulario crear */}
      <form onSubmit={handleCreate}>
        <input 
          value={form.name} 
          onChange={(e) => setForm({ name: e.target.value })} 
          placeholder="Nombre del tag" 
          required
        />
        <button type="submit">Crear Tag</button>
      </form>

      {/* Lista tags */}
      {tags.map((tag) => (
        <div key={tag.id}>
          <h3>{tag.name}</h3>
          <p>{tag.postTags.length} posts</p>
          <button onClick={() => handleUpdate(tag.id)}>Editar</button>
          <button onClick={() => handleDelete(tag.id, tag.name)}>Eliminar</button>
        </div>
      ))}
    </div>
  );
}
```

---

## 🔗 RELACIONES POST-TAG

### Agregar tag a un post

```jsx
import { addTagToPost, removeTagFromPost } from "@/lib/actions-completo";

// ✅ Agregar tag a post
async function handleAddTag(postId, tagId) {
  const result = await addTagToPost(postId, tagId);
  
  if (!result.success) {
    alert(result.message);
    return;
  }
  
  alert(result.message);
  // Recargar datos...
}

// ✅ Remover tag de post
async function handleRemoveTag(postId, tagId) {
  if (!confirm("¿Remover este tag del post?")) return;
  
  const result = await removeTagFromPost(postId, tagId);
  
  if (!result.success) {
    alert(result.message);
    return;
  }
  
  alert(result.message);
  // Recargar datos...
}
```

---

## 📋 RESUMEN: Patrón Consistente

Todas las acciones siguen el mismo patrón:

1. **Convertir** FormData a objeto (si es necesario)
2. **Validar** con Zod schema
3. **Retornar errores** si falla validación
4. **Ejecutar** operación Prisma
5. **Revalidar** rutas afectadas
6. **Retornar** resultado tipado `ActionResult<T>`

### ✅ Ventajas:

- **Código predecible**: Mismo patrón siempre
- **Validación automática**: Zod valida todo
- **Errores específicos**: Por campo
- **Type safety**: TypeScript conoce los tipos
- **Menos código**: Sin repetición

### 🎯 Usar en componentes:

```jsx
// ✅ Importar acciones
import { createUser, getAllUsers } from "@/lib/actions-completo";

// ✅ Llamar directamente
const result = await createUser({ email, bio });

// ✅ Verificar resultado
if (!result.success) {
  alert(result.message);
  console.log(result.errors); // Errores específicos
  return;
}

// ✅ Usar datos
console.log(result.data); // Usuario creado
alert(result.message); // "Usuario creado exitosamente"
```

**Archivo completo:** `f:\clase4repaso\my-app\src\lib\actions-completo.ts` 🚀
