const express = require('express');
const router = express.Router();
const User = require('../models/User');
const { asyncHandler, validateRequired, validateEmail, AppError, requireAdmin } = require('../middleware/errorHandler');

// Obtener perfil del usuario actual
router.get('/profile', asyncHandler(async (req, res) => {
  const userId = req.userId;
  
  const user = await User.findById(userId);
  if (!user) {
    throw new AppError('Usuario no encontrado', 404);
  }

  res.json({
    success: true,
    data: {
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        full_name: user.full_name,
        phone: user.phone,
        role: user.role,
        created_at: user.created_at
      }
    }
  });
}));

// Actualizar perfil del usuario actual
router.put('/profile', validateRequired(['username', 'email']), asyncHandler(async (req, res) => {
  const userId = req.userId;
  const { username, email, full_name, phone } = req.body;

  // Validaciones
  if (!validateEmail(email)) {
    throw new AppError('El formato del email no es válido', 400);
  }

  if (username.length < 3 || username.length > 50) {
    throw new AppError('El nombre de usuario debe tener entre 3 y 50 caracteres', 400);
  }

  // Verificar si el email ya está en uso por otro usuario
  const existingEmail = await User.findByEmailOrUsername(email);
  if (existingEmail && existingEmail.id !== userId) {
    throw new AppError('El email ya está en uso por otro usuario', 409);
  }

  // Verificar si el username ya está en uso por otro usuario
  const existingUsername = await User.findByEmailOrUsername(username);
  if (existingUsername && existingUsername.id !== userId) {
    throw new AppError('El nombre de usuario ya está en uso', 409);
  }

  // Actualizar usuario
  const userData = {
    username,
    email,
    full_name: full_name || null,
    phone: phone || null
  };

  await User.update(userId, userData);

  // Obtener usuario actualizado
  const updatedUser = await User.findById(userId);

  res.json({
    success: true,
    message: 'Perfil actualizado exitosamente',
    data: {
      user: {
        id: updatedUser.id,
        username: updatedUser.username,
        email: updatedUser.email,
        full_name: updatedUser.full_name,
        phone: updatedUser.phone,
        role: updatedUser.role
      }
    }
  });
}));

// Obtener estadísticas del usuario actual
router.get('/stats', asyncHandler(async (req, res) => {
  const userId = req.userId;
  
  const Payment = require('../models/Payment');
  const Message = require('../models/Message');

  const [paymentStats, messageStats, unreadCount] = await Promise.all([
    Payment.getStats(userId),
    Message.getStats(userId),
    Message.countUnread(userId)
  ]);

  res.json({
    success: true,
    data: {
      payments: paymentStats,
      messages: messageStats,
      unread_messages: unreadCount
    }
  });
}));

// ADMIN: Obtener todos los usuarios
router.get('/', requireAdmin, asyncHandler(async (req, res) => {
  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 10;
  const search = req.query.search || '';

  let users;
  if (search) {
    // Búsqueda simple por username o email
    users = await User.findAll(page, limit);
    users = users.filter(user => 
      user.username.toLowerCase().includes(search.toLowerCase()) ||
      user.email.toLowerCase().includes(search.toLowerCase())
    );
  } else {
    users = await User.findAll(page, limit);
  }

  // Obtener estadísticas generales
  const stats = await User.getStats();

  res.json({
    success: true,
    data: {
      users,
      stats,
      pagination: {
        page,
        limit,
        total: users.length
      }
    }
  });
}));

// ADMIN: Obtener usuario por ID
router.get('/:id', requireAdmin, asyncHandler(async (req, res) => {
  const userId = req.params.id;
  
  const user = await User.findById(userId);
  if (!user) {
    throw new AppError('Usuario no encontrado', 404);
  }

  // Obtener estadísticas del usuario
  const Payment = require('../models/Payment');
  const Message = require('../models/Message');
  
  const [paymentStats, messageStats] = await Promise.all([
    Payment.getStats(userId),
    Message.getStats(userId)
  ]);

  res.json({
    success: true,
    data: {
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        full_name: user.full_name,
        phone: user.phone,
        role: user.role,
        is_active: user.is_active,
        created_at: user.created_at
      },
      stats: {
        payments: paymentStats,
        messages: messageStats
      }
    }
  });
}));

// ADMIN: Actualizar usuario
router.put('/:id', requireAdmin, validateRequired(['username', 'email']), asyncHandler(async (req, res) => {
  const userId = req.params.id;
  const { username, email, full_name, phone, role, is_active } = req.body;

  // Validaciones
  if (!validateEmail(email)) {
    throw new AppError('El formato del email no es válido', 400);
  }

  if (username.length < 3 || username.length > 50) {
    throw new AppError('El nombre de usuario debe tener entre 3 y 50 caracteres', 400);
  }

  if (role && !['user', 'admin'].includes(role)) {
    throw new AppError('El rol debe ser "user" o "admin"', 400);
  }

  // Verificar si el email ya está en uso por otro usuario
  const existingEmail = await User.findByEmailOrUsername(email);
  if (existingEmail && existingEmail.id !== parseInt(userId)) {
    throw new AppError('El email ya está en uso por otro usuario', 409);
  }

  // Verificar si el username ya está en uso por otro usuario
  const existingUsername = await User.findByEmailOrUsername(username);
  if (existingUsername && existingUsername.id !== parseInt(userId)) {
    throw new AppError('El nombre de usuario ya está en uso', 409);
  }

  // Actualizar usuario
  const userData = {
    username,
    email,
    full_name: full_name || null,
    phone: phone || null,
    role: role || 'user'
  };

  await User.update(userId, userData);

  // Si se especifica el estado de activación, actualizarlo
  if (is_active !== undefined) {
    if (is_active) {
      // Reactivar usuario (implementar método si es necesario)
      await User.update(userId, { ...userData, is_active: 1 });
    } else {
      await User.deactivate(userId);
    }
  }

  // Obtener usuario actualizado
  const updatedUser = await User.findById(userId);

  res.json({
    success: true,
    message: 'Usuario actualizado exitosamente',
    data: {
      user: {
        id: updatedUser.id,
        username: updatedUser.username,
        email: updatedUser.email,
        full_name: updatedUser.full_name,
        phone: updatedUser.phone,
        role: updatedUser.role,
        is_active: updatedUser.is_active
      }
    }
  });
}));

// ADMIN: Desactivar usuario
router.delete('/:id', requireAdmin, asyncHandler(async (req, res) => {
  const userId = req.params.id;

  // No permitir desactivar al admin principal
  const user = await User.findById(userId);
  if (user && user.role === 'admin' && user.username === 'admin') {
    throw new AppError('No se puede desactivar al administrador principal', 403);
  }

  await User.deactivate(userId);

  res.json({
    success: true,
    message: 'Usuario desactivado exitosamente'
  });
}));

// ADMIN: Restablecer contraseña de usuario
router.post('/:id/reset-password', requireAdmin, asyncHandler(async (req, res) => {
  const userId = req.params.id;
  const { newPassword } = req.body;

  if (!newPassword) {
    throw new AppError('Se requiere una nueva contraseña', 400);
  }

  if (!validatePassword(newPassword)) {
    throw new AppError('La contraseña debe tener al menos 8 caracteres, una letra y un número', 400);
  }

  await User.updatePassword(userId, newPassword);

  res.json({
    success: true,
    message: 'Contraseña restablecida exitosamente'
  });
}));

module.exports = router;
