const jwt = require('jsonwebtoken');
const User = require('../models/User');

const JWT_SECRET = process.env.JWT_SECRET || 'payment_app_secret_key_2024';

// Middleware de autenticación
const authenticateToken = async (req, res, next) => {
  try {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN

    if (!token) {
      return res.status(401).json({
        error: 'Acceso denegado',
        message: 'Se requiere token de autenticación'
      });
    }

    // Verificar token
    jwt.verify(token, JWT_SECRET, async (err, decoded) => {
      if (err) {
        return res.status(403).json({
          error: 'Token inválido',
          message: 'El token proporcionado no es válido o ha expirado'
        });
      }

      // Obtener información del usuario
      const user = await User.findById(decoded.userId);
      if (!user) {
        return res.status(404).json({
          error: 'Usuario no encontrado',
          message: 'El usuario asociado al token no existe'
        });
      }

      if (!user.is_active) {
        return res.status(403).json({
          error: 'Usuario inactivo',
          message: 'La cuenta de usuario ha sido desactivada'
        });
      }

      // Agregar información del usuario a la solicitud
      req.user = user;
      req.userId = user.id;
      req.userRole = user.role;
      
      next();
    });
  } catch (error) {
    console.error('Error en autenticación:', error);
    res.status(500).json({
      error: 'Error de autenticación',
      message: 'Ocurrió un error durante la autenticación'
    });
  }
};

// Middleware para verificar rol de admin
const requireAdmin = (req, res, next) => {
  if (req.userRole !== 'admin') {
    return res.status(403).json({
      error: 'Acceso denegado',
      message: 'Se requieren privilegios de administrador'
    });
  }
  next();
};

// Middleware opcional de autenticación (no requiere token pero lo usa si está presente)
const optionalAuth = async (req, res, next) => {
  try {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (token) {
      jwt.verify(token, JWT_SECRET, async (err, decoded) => {
        if (!err) {
          const user = await User.findById(decoded.userId);
          if (user && user.is_active) {
            req.user = user;
            req.userId = user.id;
            req.userRole = user.role;
          }
        }
        next();
      });
    } else {
      next();
    }
  } catch (error) {
    next();
  }
};

// Generar token JWT
const generateToken = (userId) => {
  return jwt.sign(
    { userId },
    JWT_SECRET,
    { expiresIn: '24h' }
  );
};

// Generar token de refresco
const generateRefreshToken = (userId) => {
  return jwt.sign(
    { userId, type: 'refresh' },
    JWT_SECRET,
    { expiresIn: '7d' }
  );
};

// Verificar token de refresco
const verifyRefreshToken = (token) => {
  return new Promise((resolve, reject) => {
    jwt.verify(token, JWT_SECRET, (err, decoded) => {
      if (err || decoded.type !== 'refresh') {
        reject(new Error('Token de refresco inválido'));
      } else {
        resolve(decoded);
      }
    });
  });
};

module.exports = {
  authenticateToken,
  requireAdmin,
  optionalAuth,
  generateToken,
  generateRefreshToken,
  verifyRefreshToken
};
