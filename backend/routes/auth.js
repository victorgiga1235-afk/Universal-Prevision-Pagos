const express = require('express');
const router = express.Router();
const User = require('../models/User');
const { generateToken, generateRefreshToken, verifyRefreshToken } = require('../middleware/auth');
const { asyncHandler, validateRequired, validateEmail, validatePassword, AppError } = require('../middleware/errorHandler');

// Registro de usuario
router.post('/register', validateRequired(['username', 'email', 'password']), asyncHandler(async (req, res) => {
  const { username, email, password, full_name, phone } = req.body;

  // Validaciones adicionales
  if (!validateEmail(email)) {
    throw new AppError('El formato del email no es válido', 400);
  }

  if (!validatePassword(password)) {
    throw new AppError('La contraseña debe tener al menos 8 caracteres, una letra y un número', 400);
  }

  if (username.length < 3 || username.length > 50) {
    throw new AppError('El nombre de usuario debe tener entre 3 y 50 caracteres', 400);
  }

  // Verificar si el usuario ya existe
  const existingUser = await User.findByEmailOrUsername(email);
  if (existingUser) {
    throw new AppError('El email o nombre de usuario ya está registrado', 409);
  }

  const existingUsername = await User.findByEmailOrUsername(username);
  if (existingUsername) {
    throw new AppError('El nombre de usuario ya está en uso', 409);
  }

  // Crear usuario
  const userData = {
    username,
    email,
    password,
    full_name: full_name || null,
    phone: phone || null
  };

  const user = await User.create(userData);

  // Generar tokens
  const token = generateToken(user.id);
  const refreshToken = generateRefreshToken(user.id);

  res.status(201).json({
    success: true,
    message: 'Usuario registrado exitosamente',
    data: {
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        full_name: user.full_name,
        phone: user.phone,
        role: user.role
      },
      token,
      refreshToken
    }
  });
}));

// Inicio de sesión
router.post('/login', validateRequired(['email', 'password']), asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  // Buscar usuario por email o username
  const user = await User.findByEmailOrUsername(email);
  if (!user) {
    throw new AppError('Credenciales inválidas', 401);
  }

  // Verificar contraseña
  const isValidPassword = await User.verifyPassword(user, password);
  if (!isValidPassword) {
    throw new AppError('Credenciales inválidas', 401);
  }

  // Verificar si el usuario está activo
  if (!user.is_active) {
    throw new AppError('Tu cuenta ha sido desactivada', 403);
  }

  // Generar tokens
  const token = generateToken(user.id);
  const refreshToken = generateRefreshToken(user.id);

  res.json({
    success: true,
    message: 'Inicio de sesión exitoso',
    data: {
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        full_name: user.full_name,
        phone: user.phone,
        role: user.role
      },
      token,
      refreshToken
    }
  });
}));

// Refrescar token
router.post('/refresh', validateRequired(['refreshToken']), asyncHandler(async (req, res) => {
  const { refreshToken } = req.body;

  try {
    const decoded = await verifyRefreshToken(refreshToken);
    
    // Verificar que el usuario exista y esté activo
    const user = await User.findById(decoded.userId);
    if (!user || !user.is_active) {
      throw new AppError('Usuario no válido', 401);
    }

    // Generar nuevo token
    const newToken = generateToken(user.id);
    const newRefreshToken = generateRefreshToken(user.id);

    res.json({
      success: true,
      message: 'Token refrescado exitosamente',
      data: {
        token: newToken,
        refreshToken: newRefreshToken
      }
    });
  } catch (error) {
    throw new AppError('Token de refresco inválido', 401);
  }
}));

// Cambiar contraseña
router.post('/change-password', validateRequired(['currentPassword', 'newPassword']), asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  
  // Este endpoint requiere autenticación (se agregará el middleware en server.js)
  const userId = req.userId;

  // Validar nueva contraseña
  if (!validatePassword(newPassword)) {
    throw new AppError('La nueva contraseña debe tener al menos 8 caracteres, una letra y un número', 400);
  }

  // Obtener usuario actual
  const user = await User.findById(userId);
  if (!user) {
    throw new AppError('Usuario no encontrado', 404);
  }

  // Verificar contraseña actual (necesitamos el hash, así que buscamos el usuario completo)
  const fullUser = await User.findByEmailOrUsername(user.email);
  const isValidCurrentPassword = await User.verifyPassword(fullUser, currentPassword);
  
  if (!isValidCurrentPassword) {
    throw new AppError('La contraseña actual es incorrecta', 401);
  }

  // Actualizar contraseña
  await User.updatePassword(userId, newPassword);

  res.json({
    success: true,
    message: 'Contraseña actualizada exitosamente'
  });
}));

// Verificar token
router.get('/verify', asyncHandler(async (req, res) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    throw new AppError('No se proporcionó token', 401);
  }

  try {
    const jwt = require('jsonwebtoken');
    const JWT_SECRET = process.env.JWT_SECRET || 'payment_app_secret_key_2024';
    
    const decoded = jwt.verify(token, JWT_SECRET);
    const user = await User.findById(decoded.userId);
    
    if (!user || !user.is_active) {
      throw new AppError('Token inválido', 401);
    }

    res.json({
      success: true,
      message: 'Token válido',
      data: {
        user: {
          id: user.id,
          username: user.username,
          email: user.email,
          full_name: user.full_name,
          phone: user.phone,
          role: user.role
        }
      }
    });
  } catch (error) {
    throw new AppError('Token inválido o expirado', 401);
  }
}));

// Logout (marcar token como inválido - implementación básica)
router.post('/logout', asyncHandler(async (req, res) => {
  // En una implementación real, aquí se podría invalidar el token
  // Por ahora, simplemente respondemos con éxito
  res.json({
    success: true,
    message: 'Sesión cerrada exitosamente'
  });
}));

module.exports = router;
