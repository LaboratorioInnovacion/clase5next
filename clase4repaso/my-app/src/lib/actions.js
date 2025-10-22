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
  validateFormData, // ⭐ Helper function para validación simplificada
} from "./schemas";

// ========================================
// 📝 POSTS ACTIONS
// ========================================

/**
 * Obtiene todos los posts con sus relaciones
 * @returns {Promise<Array>} Array de posts con user y tags
 */
export async function getAllPosts() {
  try {
    const posts = await prisma.post.findMany({
      include: { 
        user: true,
        postTags: { 
          include: { 
            tag: true
          } 
        } 
      },
      orderBy: { id: 'desc' } // Los más recientes primero
    });
    return posts;
  } catch (error) {
    console.error('Error obteniendo posts:', error);
    throw new Error('Error al obtener los posts');
  }
}

/**
 * Obtiene un post específico por ID
 * @param {number} id - ID del post
 * @returns {Promise<Object|null>} Post con relaciones o null si no existe
 */
export async function getPostById(id) {
  try {
    const postId = Number(id);
    const post = await prisma.post.findUnique({
      where: { id: postId },
      include: { 
        user: true,
        postTags: { 
          include: { 
            tag: true
          } 
        } 
      },
    });
    return post;
  } catch (error) {
    console.error('Error obteniendo post:', error);
    throw new Error('Error al obtener el post');
  }
}

/**
 * Crea un nuevo post con validación Zod simplificada
 * @param {FormData|Object} formData - Datos del formulario o objeto con title y userId
 * @returns {Promise<Object>} Resultado con success, data/errors y message
 */
export async function createPost(formData) {
  // Validar con helper function (convierte y valida en 1 paso)
  const result = validateFormData(CreatePostSchema, formData);
  if (!result.success) return result;
  
  const { title, userId } = result.data;
  
  try {
    const post = await prisma.post.create({
      data: { title, userId },
      include: { 
        user: true,
        postTags: { 
          include: { 
            tag: true
          } 
        }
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
    console.error('Error creando post:', error);
    return { 
      success: false, 
      message: 'Error al crear el post'
    };
  }
}

/**
 * Actualiza un post existente con validación Zod simplificada
 * @param {number} id - ID del post
 * @param {FormData|Object} formData - Nuevos datos del post
 * @returns {Promise<Object>} Resultado de la operación
 */
export async function updatePost(id, formData) {
  // Validar ID
  const idResult = validateFormData(IdSchema, id);
  if (!idResult.success) return { success: false, message: 'ID inválido' };

  // Validar datos del formulario
  const result = validateFormData(UpdatePostSchema, formData);
  if (!result.success) return result;
  
  const { title } = result.data;

  try {
    const updated = await prisma.post.update({
      where: { id: idResult.data },
      data: { title },
      include: { 
        user: true,
        postTags: { 
          include: { 
            tag: true
          } 
        }
      },
    });

    revalidatePath('/posts');
    revalidatePath(`/posts/${id}`);

    return { 
      success: true, 
      data: updated,
      message: 'Post actualizado exitosamente'
    };
  } catch (error) {
    console.error('Error actualizando post:', error);
    return { 
      success: false, 
      message: 'Error al actualizar el post'
    };
  }
}

/**
 * Elimina un post con validación Zod simplificada
 * @param {number} id - ID del post a eliminar
 * @returns {Promise<Object>} Resultado de la operación
 */
export async function deletePost(id) {
  // Validar ID
  const result = validateFormData(IdSchema, id);
  if (!result.success) return { success: false, message: 'ID inválido' };

  try {
    await prisma.post.delete({ 
      where: { id: result.data } 
    });

    revalidatePath('/posts');
    
    return { 
      success: true, 
      data: null,
      message: 'Post eliminado exitosamente'
    };
  } catch (error) {
    console.error('Error eliminando post:', error);
    return { 
      success: false, 
      message: 'Error al eliminar el post'
    };
  }
}

// ========================================
// 👥 USERS ACTIONS
// ========================================

/**
 * Obtiene todos los usuarios con sus relaciones
 * @returns {Promise<Array>} Array de usuarios con profile y posts
 */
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

/**
 * Obtiene un usuario específico por ID
 * @param {number} id - ID del usuario
 * @returns {Promise<Object|null>} Usuario con relaciones o null si no existe
 */
export async function getUserById(id) {
  try {
    const userId = Number(id);
    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: { 
        profile: true,
        posts: {
          include: {
            postTags: {
              include: {
                tag: true
              }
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

/**
 * Crea un nuevo usuario con validación Zod simplificada
 * @param {FormData|Object} formData - Datos del usuario
 * @returns {Promise<Object>} Resultado de la operación
 */
export async function createUser(formData) {
  // Validar con helper function
  const result = validateFormData(CreateUserSchema, formData);
  if (!result.success) return result;
  
  const { email, bio } = result.data;
  
  try {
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
  } catch (error) {
    console.error('Error creando usuario:', error);
    if (error.code === 'P2002') {
      return { success: false, message: 'Este email ya está registrado' };
    }
    return { 
      success: false, 
      message: 'Error al crear el usuario'
    };
  }
}

/**
 * Actualiza un usuario existente con validación Zod simplificada
 * @param {number} id - ID del usuario
 * @param {FormData|Object} formData - Nuevos datos del usuario
 * @returns {Promise<Object>} Resultado de la operación
 */
export async function updateUser(id, formData) {
  // Validar ID
  const idResult = validateFormData(IdSchema, id);
  if (!idResult.success) return { success: false, message: 'ID inválido' };

  // Validar datos del formulario
  const result = validateFormData(UpdateUserSchema, formData);
  if (!result.success) return result;
  
  const { email, bio } = result.data;

  try {
    const user = await prisma.user.update({
      where: { id: idResult.data },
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
  } catch (error) {
    console.error('Error actualizando usuario:', error);
    if (error.code === 'P2002') {
      return { success: false, message: 'Este email ya está registrado' };
    }
    return { 
      success: false, 
      message: 'Error al actualizar el usuario'
    };
  }
}

/**
 * Elimina un usuario con validación Zod simplificada
 * @param {number} id - ID del usuario a eliminar
 * @returns {Promise<Object>} Resultado de la operación
 */
export async function deleteUser(id) {
  // Validar ID
  const result = validateFormData(IdSchema, id);
  if (!result.success) return { success: false, message: 'ID inválido' };

  try {
    await prisma.user.delete({ 
      where: { id: result.data } 
    });

    revalidatePath('/users');
    
    return { 
      success: true, 
      data: null,
      message: 'Usuario eliminado exitosamente'
    };
  } catch (error) {
    console.error('Error eliminando usuario:', error);
    return { 
      success: false, 
      message: 'Error al eliminar el usuario'
    };
  }
}

// ========================================
// 🏷️ TAGS ACTIONS
// ========================================

/**
 * Obtiene todos los tags con sus relaciones
 * @returns {Promise<Array>} Array de tags con posts y usuarios
 */
export async function getAllTags() {
  try {
    const tags = await prisma.tag.findMany({
      include: {
        postTags: {
          include: {
            post: {
              include: { 
                user: true
              },
            },
          },
        },
      },
      orderBy: { name: 'asc' }
    });
    return tags;
  } catch (error) {
    console.error('Error obteniendo tags:', error);
    throw new Error('Error al obtener los tags');
  }
}

/**
 * Obtiene un tag específico por ID
 * @param {number} id - ID del tag
 * @returns {Promise<Object|null>} Tag con relaciones o null si no existe
 */
export async function getTagById(id) {
  try {
    const tagId = Number(id);
    const tag = await prisma.tag.findUnique({
      where: { id: tagId },
      include: {
        postTags: {
          include: {
            post: {
              include: { 
                user: true
              },
            },
          },
        },
      },
    });
    return tag;
  } catch (error) {
    console.error('Error obteniendo tag:', error);
    throw new Error('Error al obtener el tag');
  }
}

/**
 * Crea un nuevo tag con validación Zod simplificada
 * @param {FormData|Object} formData - Datos del tag
 * @returns {Promise<Object>} Resultado de la operación
 */
export async function createTag(formData) {
  // Validar con helper function
  const result = validateFormData(CreateTagSchema, formData);
  if (!result.success) return result;
  
  const { name } = result.data; // Ya viene en minúsculas y trimmed

  try {
    const tag = await prisma.tag.create({
      data: { name },
      include: { 
        postTags: true
      },
    });

    revalidatePath('/tags');

    return { 
      success: true, 
      data: tag,
      message: 'Tag creado exitosamente'
    };
  } catch (error) {
    console.error('Error creando tag:', error);
    if (error.code === 'P2002') {
      return { success: false, message: 'Este tag ya existe' };
    }
    return { 
      success: false, 
      message: 'Error al crear el tag'
    };
  }
}

/**
 * Actualiza un tag existente con validación Zod simplificada
 * @param {number} id - ID del tag
 * @param {FormData|Object} formData - Nuevos datos del tag
 * @returns {Promise<Object>} Resultado de la operación
 */
export async function updateTag(id, formData) {
  // Validar ID
  const idResult = validateFormData(IdSchema, id);
  if (!idResult.success) return { success: false, message: 'ID inválido' };

  // Validar datos del formulario
  const result = validateFormData(UpdateTagSchema, formData);
  if (!result.success) return result;
  
  const { name } = result.data;

  try {
    const tag = await prisma.tag.update({
      where: { id: idResult.data },
      data: { name },
      include: { 
        postTags: {
          include: {
            post: {
              include: { 
                user: true
              },
            },
          },
        },
      },
    });

    revalidatePath('/tags');
    revalidatePath(`/tags/${id}`);

    return { 
      success: true, 
      data: tag,
      message: 'Tag actualizado exitosamente'
    };
  } catch (error) {
    console.error('Error actualizando tag:', error);
    if (error.code === 'P2002') {
      return { success: false, message: 'Este tag ya existe' };
    }
    return { 
      success: false, 
      message: 'Error al actualizar el tag'
    };
  }
}

/**
 * Elimina un tag con validación Zod simplificada
 * @param {number} id - ID del tag a eliminar
 * @returns {Promise<Object>} Resultado de la operación
 */
export async function deleteTag(id) {
  // Validar ID
  const result = validateFormData(IdSchema, id);
  if (!result.success) return { success: false, message: 'ID inválido' };

  try {
    await prisma.tag.delete({ 
      where: { id: result.data } 
    });

    revalidatePath('/tags');
    
    return { 
      success: true, 
      data: null,
      message: 'Tag eliminado exitosamente'
    };
  } catch (error) {
    console.error('Error eliminando tag:', error);
    return { 
      success: false, 
      message: 'Error al eliminar el tag'
    };
  }
}

// ========================================
// 🔗 POST-TAG RELATIONS ACTIONS
// ========================================

/**
 * Asocia un tag a un post con validación Zod simplificada
 * @param {number} postId - ID del post
 * @param {number} tagId - ID del tag
 * @returns {Promise<Object>} Resultado de la operación
 */
export async function addTagToPost(postId, tagId) {
  // Validar datos con helper function
  const result = validateFormData(PostTagRelationSchema, { postId, tagId });
  if (!result.success) return result;

  const { postId: validPostId, tagId: validTagId } = result.data;

  try {
    const postTag = await prisma.postTag.create({
      data: {
        postId: validPostId,
        tagId: validTagId
      },
      include: {
        post: {
          include: { user: true }
        },
        tag: true
      }
    });

    revalidatePath('/posts');
    revalidatePath(`/posts/${postId}`);
    revalidatePath('/tags');
    revalidatePath(`/tags/${tagId}`);

    return { 
      success: true, 
      data: postTag,
      message: 'Tag asociado al post exitosamente'
    };
  } catch (error) {
    console.error('Error asociando tag al post:', error);
    if (error.code === 'P2002') {
      return { success: false, message: 'Esta relación ya existe' };
    }
    return { 
      success: false, 
      message: 'Error al asociar el tag al post'
    };
  }
}

/**
 * Desasocia un tag de un post con validación Zod simplificada
 * @param {number} postId - ID del post
 * @param {number} tagId - ID del tag
 * @returns {Promise<Object>} Resultado de la operación
 */
export async function removeTagFromPost(postId, tagId) {
  // Validar datos con helper function
  const result = validateFormData(PostTagRelationSchema, { postId, tagId });
  if (!result.success) return result;

  const { postId: validPostId, tagId: validTagId } = result.data;

  try {
    await prisma.postTag.delete({
      where: {
        postId_tagId: {
          postId: validPostId,
          tagId: validTagId
        }
      }
    });

    revalidatePath('/posts');
    revalidatePath(`/posts/${postId}`);
    revalidatePath('/tags');
    revalidatePath(`/tags/${tagId}`);

    return { 
      success: true, 
      data: null,
      message: 'Tag removido del post exitosamente'
    };
  } catch (error) {
    console.error('Error removiendo tag del post:', error);
    return { 
      success: false, 
      message: 'Error al eliminar el tag del post'
    };
  }
}

/**
 * Obtiene todos los tags de un post específico
 * @param {number} postId - ID del post
 * @returns {Promise<Array>} Array de tags del post
 */
export async function getPostTags(postId) {
  try {
    const postTagId = Number(postId);
    const postTags = await prisma.postTag.findMany({
      where: { postId: postTagId },
      include: { tag: true }
    });
    
    return postTags.map(pt => pt.tag);
  } catch (error) {
    console.error('Error obteniendo tags del post:', error);
    throw new Error('Error al obtener los tags del post');
  }
}

/**
 * Obtiene todos los posts de un tag específico
 * @param {number} tagId - ID del tag
 * @returns {Promise<Array>} Array de posts del tag
 */
export async function getTagPosts(tagId) {
  try {
    const tagTagId = Number(tagId);
    const postTags = await prisma.postTag.findMany({
      where: { tagId: tagTagId },
      include: { 
        post: {
          include: { user: true }
        }
      }
    });
    
    return postTags.map(pt => pt.post);
  } catch (error) {
    console.error('Error obteniendo posts del tag:', error);
    throw new Error('Error al obtener los posts del tag');
  }
}