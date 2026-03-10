// Middleware para manejo centralizado de errores
const errorHandler = (err, req, res, next) => {
  console.error('Error:', err);

  // Error de validación de datos
  if (err.name === 'ValidationError') {
    return res.status(400).json({
      error: 'Error de validación',
      message: 'Los datos proporcionados no son válidos',
      details: err.message
    });
  }

  // Error de base de datos (SQLite)
  if (err.code === 'SQLITE_CONSTRAINT_UNIQUE') {
    return res.status(409).json({
      error: 'Duplicidad de datos',
      message: 'El registro ya existe en la base de datos'
    });
  }

  if (err.code === 'SQLITE_CONSTRAINT_FOREIGNKEY') {
    return res.status(400).json({
      error: 'Error de referencia',
      message: 'Referencia a datos no existentes'
    });
  }

  // Error de JWT
  if (err.name === 'JsonWebTokenError') {
    return res.status(401).json({
      error: 'Token inválido',
      message: 'El token de autenticación no es válido'
    });
  }

  if (err.name === 'TokenExpiredError') {
    return res.status(401).json({
      error: 'Token expirado',
      message: 'El token de autenticación ha expirado'
    });
  }

  // Error de sintaxis JSON
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return res.status(400).json({
      error: 'Error de formato',
      message: 'El formato JSON de la solicitud es inválido'
    });
  }

  // Error personalizado
  if (err.statusCode) {
    return res.status(err.statusCode).json({
      error: err.name || 'Error',
      message: err.message || 'Ocurrió un error en la solicitud'
    });
  }

  // Error por defecto
  res.status(err.status || 500).json({
    error: 'Error interno del servidor',
    message: process.env.NODE_ENV === 'production' 
      ? 'Ocurrió un error interno en el servidor' 
      : err.message
  });
};

// Middleware para manejar errores asíncronos
const asyncHandler = (fn) => {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
};

// Clase de error personalizado
class AppError extends Error {
  constructor(message, statusCode) {
    super(message);
    this.statusCode = statusCode;
    this.name = this.constructor.name;
    Error.captureStackTrace(this, this.constructor);
  }
}

// Middleware para validar campos requeridos
const validateRequired = (fields) => {
  return (req, res, next) => {
    const missing = [];
    
    for (const field of fields) {
      if (!req.body[field] || req.body[field].toString().trim() === '') {
        missing.push(field);
      }
    }

    if (missing.length > 0) {
      return res.status(400).json({
        error: 'Campos requeridos faltantes',
        message: `Los siguientes campos son obligatorios: ${missing.join(', ')}`,
        missing_fields: missing
      });
    }

    next();
  };
};

// Middleware para validar email
const validateEmail = (email) => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
};

// Middleware para validar contraseña
const validatePassword = (password) => {
  // Mínimo 8 caracteres, al menos una letra y un número
  const passwordRegex = /^(?=.*[A-Za-z])(?=.*\d)[A-Za-z\d@$!%*#?&]{8,}$/;
  return passwordRegex.test(password);
};

// Middleware para validar monto
const validateAmount = (amount) => {
  const num = parseFloat(amount);
  return !isNaN(num) && num > 0 && num <= 999999.99;
};

// Middleware de validación de datos de pago
const validatePaymentData = (req, res, next) => {
  const { amount, concept, cardNumber, expiry, cvv, cardName } = req.body;

  // Validar monto
  if (!validateAmount(amount)) {
    return res.status(400).json({
      error: 'Monto inválido',
      message: 'El monto debe ser un número positivo menor a 1,000,000'
    });
  }

  // Validar concepto
  if (!concept || concept.trim().length === 0 || concept.length > 200) {
    return res.status(400).json({
      error: 'Concepto inválido',
      message: 'El concepto es requerido y debe tener máximo 200 caracteres'
    });
  }

  // Validar número de tarjeta (16 dígitos)
  const cleanCardNumber = cardNumber.replace(/\s/g, '');
  if (!/^\d{16}$/.test(cleanCardNumber)) {
    return res.status(400).json({
      error: 'Tarjeta inválida',
      message: 'El número de tarjeta debe tener 16 dígitos'
    });
  }

  // Validar fecha de vencimiento
  if (!/^\d{2}\/\d{2}$/.test(expiry)) {
    return res.status(400).json({
      error: 'Fecha inválida',
      message: 'La fecha debe tener formato MM/AA'
    });
  }

  // Validar CVV
  if (!/^\d{3,4}$/.test(cvv)) {
    return res.status(400).json({
      error: 'CVV inválido',
      message: 'El CVV debe tener 3 o 4 dígitos'
    });
  }

  // Validar nombre del titular
  if (!cardName || cardName.trim().length === 0 || cardName.length > 100) {
    return res.status(400).json({
      error: 'Nombre inválido',
      message: 'El nombre del titular es requerido y debe tener máximo 100 caracteres'
    });
  }

  next();
};

module.exports = {
  errorHandler,
  asyncHandler,
  AppError,
  validateRequired,
  validateEmail,
  validatePassword,
  validateAmount,
  validatePaymentData
};
