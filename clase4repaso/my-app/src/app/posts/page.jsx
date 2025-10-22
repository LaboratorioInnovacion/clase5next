"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { createPost, getAllPosts, deletePost as deletePostAction } from "@/lib/actions";

export default function PostsPage() {
  const [posts, setPosts] = useState([]);
  const [form, setForm] = useState({ title: "", userId: "" });
  const [loading, setLoading] = useState(false);

  async function load() {
    setLoading(true);
    try {
      const data = await getAllPosts();
      setPosts(data);
    } catch (error) {
      console.error("Error:", error);
      alert("Error al cargar posts");
    }
    setLoading(false);
  }

  useEffect(() => { load(); }, []);

  async function create(e) {
    e.preventDefault();
    if (!form.title || !form.userId) return alert("Título y usuario requeridos");
    
    try {
      const result = await createPost({
        title: form.title,
        userId: Number(form.userId),
      });

      if (!result.success) {
        alert(result.message);
        return;
      }

      alert("Post creado exitosamente!");
      setForm({ title: "", userId: "" });
      await load();
    } catch (error) {
      console.error("Error:", error);
      alert("Error al crear post");
    }
  }

  async function deletePost(postId, postTitle) {
    if (!confirm(`¿Seguro que deseas eliminar el post "${postTitle}"?`)) return;
    
    try {
      const result = await deletePostAction(postId);
      
      if (!result.success) {
        alert(result.message);
        return;
      }
      
      alert("Post eliminado exitosamente!");
      await load();
    } catch (error) {
      console.error("Error:", error);
      alert("Error al eliminar el post");
    }
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="bg-white rounded-lg shadow-lg p-6">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">📝 Gestión de Posts</h1>
        <p className="text-gray-600">Crea y administra publicaciones de los usuarios</p>
      </div>

      {/* Formulario de Creación */}
      <div className="bg-white rounded-lg shadow-lg p-6">
        <h2 className="text-xl font-semibold text-gray-900 mb-4">➕ Crear Nuevo Post</h2>
        <form onSubmit={create} className="space-y-4">
          <div className="grid md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Título *</label>
              <input 
                value={form.title} 
                onChange={(e) => setForm({ ...form, title: e.target.value })} 
                placeholder="Título del post" 
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">ID Usuario *</label>
              <input 
                type="number"
                value={form.userId} 
                onChange={(e) => setForm({ ...form, userId: e.target.value })}
                placeholder="1"
                min="1"
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent"
                required
              />
              <p className="text-xs text-gray-500 mt-1">Ingresa el ID del usuario que creará el post</p>
            </div>
          </div>
          <button 
            type="submit" 
            className="bg-green-600 text-white px-6 py-2 rounded-md hover:bg-green-700 transition-colors font-medium"
          >
            Crear Post
          </button>
        </form>
      </div>

      {/* Lista de Posts */}
      <div className="bg-white rounded-lg shadow-lg p-6">
        <h2 className="text-xl font-semibold text-gray-900 mb-4">📋 Lista de Posts</h2>
        {loading ? (
          <div className="flex items-center justify-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-green-600"></div>
            <span className="ml-2 text-gray-600">Cargando...</span>
          </div>
        ) : posts.length === 0 ? (
          <p className="text-gray-500 text-center py-8">No hay posts publicados</p>
        ) : (
          <div className="grid gap-4">
            {posts.map((post) => (
              <div key={post.id} className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <h3 className="font-semibold text-gray-900 text-lg">{post.title}</h3>
                    <div className="flex items-center space-x-4 mt-2 text-sm text-gray-500">
                      <span>👤 {post.user.email}</span>
                      <span>🆔 ID: {post.id}</span>
                      <span>🏷️ {post.postTags?.length || 0} tags</span>
                    </div>
                  </div>
                  <div className="flex space-x-2">
                    <Link 
                      href={`/posts/${post.id}`}
                      className="bg-green-100 text-green-700 px-3 py-1 rounded hover:bg-green-200 transition-colors text-sm font-medium"
                    >
                      ✏️ Editar
                    </Link>
                    <button
                      onClick={() => deletePost(post.id, post.title)}
                      className="bg-red-100 text-red-700 px-3 py-1 rounded hover:bg-red-200 transition-colors text-sm font-medium"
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