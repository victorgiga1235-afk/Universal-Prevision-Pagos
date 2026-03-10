const express = require('express');
const router = express.Router();
const Payment = require('../models/Payment');
const Message = require('../models/Message');
const { asyncHandler, validateRequired, AppError, validatePaymentData, requireAdmin } = require('../middleware/errorHandler');

// Crear nuevo pago
router.post('/', validatePaymentData, asyncHandler(async (req, res) => {
  const userId = req.userId;
  const { amount, concept, cardNumber, expiry, cvv, cardName, message } = req.body;

  // Generar ID de transacción único
  const transactionId = 'TXN' + Date.now() + Math.random().toString(36).substr(2, 9).toUpperCase();

  // Obtener últimos 4 dígitos de la tarjeta
  const cardLastFour = cardNumber.replace(/\s/g, '').slice(-4);

  // Crear pago
  const paymentData = {
    user_id: userId,
    amount: parseFloat(amount),
    concept: concept.trim(),
    card_last_four: cardLastFour,
    card_holder_name: cardName.trim(),
    transaction_id: transactionId,
    status: 'pending'
  };

  const payment = await Payment.create(paymentData);

  // Crear mensaje si se proporcionó
  if (message && message.trim()) {
    const messageData = {
      payment_id: payment.id,
      message_text: message.trim()
    };
    await Message.create(messageData);
  }

  // Simular procesamiento del pago (en producción, aquí se integraría con un procesador real)
  setTimeout(async () => {
    try {
      // Simular que el pago se completa exitosamente
      await Payment.updateStatus(payment.id, 'completed');
    } catch (error) {
      // En caso de error, marcar como fallido
      await Payment.updateStatus(payment.id, 'failed');
    }
  }, 2000);

  res.status(201).json({
    success: true,
    message: 'Pago iniciado exitosamente',
    data: {
      payment: {
        id: payment.id,
        amount: payment.amount,
        concept: payment.concept,
        card_last_four: payment.card_last_four,
        card_holder_name: payment.card_holder_name,
        transaction_id: payment.transaction_id,
        status: payment.status,
        created_at: payment.created_at
      },
      message: message || null
    }
  });
}));

// Obtener pagos del usuario actual
router.get('/', asyncHandler(async (req, res) => {
  const userId = req.userId;
  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 10;
  const status = req.query.status || null;

  let payments;
  if (status) {
    // Filtrar por estado
    payments = await Payment.findAll(page, limit, status);
    payments = payments.filter(p => p.user_id === userId);
  } else {
    payments = await Payment.findByUserId(userId, page, limit);
  }

  res.json({
    success: true,
    data: {
      payments,
      pagination: {
        page,
        limit,
        total: payments.length
      }
    }
  });
}));

// Obtener pago por ID (solo si pertenece al usuario)
router.get('/:id', asyncHandler(async (req, res) => {
  const userId = req.userId;
  const paymentId = req.params.id;

  const payment = await Payment.findById(paymentId);
  if (!payment) {
    throw new AppError('Pago no encontrado', 404);
  }

  // Verificar que el pago pertenezca al usuario o sea admin
  if (payment.user_id !== userId && req.userRole !== 'admin') {
    throw new AppError('No tienes permiso para ver este pago', 403);
  }

  // Obtener mensaje asociado si existe
  const messages = await Message.findByPaymentId(paymentId);
  const message = messages.length > 0 ? messages[0] : null;

  res.json({
    success: true,
    data: {
      payment: {
        id: payment.id,
        user_id: payment.user_id,
        amount: payment.amount,
        concept: payment.concept,
        card_last_four: payment.card_last_four,
        card_holder_name: payment.card_holder_name,
        transaction_id: payment.transaction_id,
        status: payment.status,
        payment_date: payment.payment_date,
        created_at: payment.created_at
      },
      message: message ? {
        id: message.id,
        message_text: message.message_text,
        is_read: message.is_read,
        created_at: message.created_at
      } : null
    }
  });
}));

// Buscar pago por transaction_id
router.get('/transaction/:transactionId', asyncHandler(async (req, res) => {
  const userId = req.userId;
  const transactionId = req.params.transactionId;

  const payment = await Payment.findByTransactionId(transactionId);
  if (!payment) {
    throw new AppError('Pago no encontrado', 404);
  }

  // Verificar que el pago pertenezca al usuario o sea admin
  if (payment.user_id !== userId && req.userRole !== 'admin') {
    throw new AppError('No tienes permiso para ver este pago', 403);
  }

  res.json({
    success: true,
    data: {
      payment: {
        id: payment.id,
        amount: payment.amount,
        concept: payment.concept,
        card_last_four: payment.card_last_four,
        card_holder_name: payment.card_holder_name,
        transaction_id: payment.transaction_id,
        status: payment.status,
        payment_date: payment.payment_date,
        created_at: payment.created_at
      }
    }
  });
}));

// ADMIN: Obtener todos los pagos
router.get('/admin/all', requireAdmin, asyncHandler(async (req, res) => {
  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 10;
  const status = req.query.status || null;
  const search = req.query.search || '';

  let payments;
  if (status) {
    payments = await Payment.findAll(page, limit, status);
  } else {
    payments = await Payment.findAll(page, limit);
  }

  // Filtrar por búsqueda si se proporciona
  if (search) {
    payments = payments.filter(p => 
      p.concept.toLowerCase().includes(search.toLowerCase()) ||
      p.transaction_id.toLowerCase().includes(search.toLowerCase()) ||
      p.username.toLowerCase().includes(search.toLowerCase()) ||
      p.email.toLowerCase().includes(search.toLowerCase())
    );
  }

  res.json({
    success: true,
    data: {
      payments,
      pagination: {
        page,
        limit,
        total: payments.length
      }
    }
  });
}));

// ADMIN: Actualizar estado de pago
router.put('/:id/status', requireAdmin, validateRequired(['status']), asyncHandler(async (req, res) => {
  const paymentId = req.params.id;
  const { status } = req.body;

  const validStatuses = ['pending', 'completed', 'failed', 'cancelled'];
  if (!validStatuses.includes(status)) {
    throw new AppError('Estado inválido. Estados válidos: ' + validStatuses.join(', '), 400);
  }

  // Verificar que el pago existe
  const payment = await Payment.findById(paymentId);
  if (!payment) {
    throw new AppError('Pago no encontrado', 404);
  }

  await Payment.updateStatus(paymentId, status);

  // Obtener pago actualizado
  const updatedPayment = await Payment.findById(paymentId);

  res.json({
    success: true,
    message: 'Estado del pago actualizado exitosamente',
    data: {
      payment: {
        id: updatedPayment.id,
        status: updatedPayment.status,
        payment_date: updatedPayment.payment_date
      }
    }
  });
}));

// ADMIN: Eliminar pago
router.delete('/:id', requireAdmin, asyncHandler(async (req, res) => {
  const paymentId = req.params.id;

  // Verificar que el pago existe
  const payment = await Payment.findById(paymentId);
  if (!payment) {
    throw new AppError('Pago no encontrado', 404);
  }

  await Payment.delete(paymentId);

  res.json({
    success: true,
    message: 'Pago eliminado exitosamente'
  });
}));

// Obtener estadísticas de pagos del usuario
router.get('/stats/user', asyncHandler(async (req, res) => {
  const userId = req.userId;
  
  const stats = await Payment.getStats(userId);

  res.json({
    success: true,
    data: {
      stats
    }
  });
}));

// ADMIN: Obtener estadísticas generales de pagos
router.get('/stats/admin', requireAdmin, asyncHandler(async (req, res) => {
  const stats = await Payment.getStats();

  res.json({
    success: true,
    data: {
      stats
    }
  });
}));

// Buscar pagos por concepto
router.get('/search/concept', asyncHandler(async (req, res) => {
  const userId = req.userId;
  const searchTerm = req.query.q || '';

  if (searchTerm.length < 2) {
    throw new AppError('El término de búsqueda debe tener al menos 2 caracteres', 400);
  }

  let payments;
  if (req.userRole === 'admin') {
    payments = await Payment.searchByConcept(searchTerm);
  } else {
    payments = await Payment.searchByConcept(searchTerm, userId);
  }

  res.json({
    success: true,
    data: {
      payments,
      search_term: searchTerm
    }
  });
}));

// Obtener pagos por rango de fechas
router.get('/search/dates', asyncHandler(async (req, res) => {
  const userId = req.userId;
  const { startDate, endDate } = req.query;

  if (!startDate || !endDate) {
    throw new AppError('Se requieren las fechas de inicio y fin', 400);
  }

  // Validar formato de fechas
  const start = new Date(startDate);
  const end = new Date(endDate);

  if (isNaN(start.getTime()) || isNaN(end.getTime())) {
    throw new AppError('Formato de fecha inválido', 400);
  }

  if (start > end) {
    throw new AppError('La fecha de inicio no puede ser mayor a la fecha de fin', 400);
  }

  let payments;
  if (req.userRole === 'admin') {
    payments = await Payment.findByDateRange(startDate, endDate);
  } else {
    payments = await Payment.findByDateRange(startDate, endDate, userId);
  }

  res.json({
    success: true,
    data: {
      payments,
      date_range: {
        start: startDate,
        end: endDate
      }
    }
  });
}));

module.exports = router;
