const express = require('express');
const router = express.Router();
const Message = require('../models/Message');
const Payment = require('../models/Payment');
const { asyncHandler, validateRequired, AppError, requireAdmin } = require('../middleware/errorHandler');

// Obtener mensajes del usuario actual
router.get('/', asyncHandler(async (req, res) => {
  const userId = req.userId;
  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 10;
  const unreadOnly = req.query.unread === 'true';

  const messages = await Message.findByUserId(userId, page, limit, unreadOnly);

  res.json({
    success: true,
    data: {
      messages,
      pagination: {
        page,
        limit,
        total: messages.length
      },
      unread_only: unreadOnly
    }
  });
}));

// Obtener mensaje por ID (solo si pertenece al usuario)
router.get('/:id', asyncHandler(async (req, res) => {
  const userId = req.userId;
  const messageId = req.params.id;

  const message = await Message.findById(messageId);
  if (!message) {
    throw new AppError('Mensaje no encontrado', 404);
  }

  // Verificar que el mensaje pertenezca al usuario o sea admin
  if (message.user_id !== userId && req.userRole !== 'admin') {
    throw new AppError('No tienes permiso para ver este mensaje', 403);
  }

  res.json({
    success: true,
    data: {
      message: {
        id: message.id,
        payment_id: message.payment_id,
        message_text: message.message_text,
        is_read: message.is_read,
        created_at: message.created_at,
        payment_info: {
          concept: message.concept,
          amount: message.amount,
          transaction_id: message.transaction_id,
          status: message.status
        }
      }
    }
  });
}));

// Obtener mensajes de un pago específico
router.get('/payment/:paymentId', asyncHandler(async (req, res) => {
  const userId = req.userId;
  const paymentId = req.params.paymentId;

  // Verificar que el pago exista y pertenezca al usuario
  const payment = await Payment.findById(paymentId);
  if (!payment) {
    throw new AppError('Pago no encontrado', 404);
  }

  if (payment.user_id !== userId && req.userRole !== 'admin') {
    throw new AppError('No tienes permiso para ver mensajes de este pago', 403);
  }

  const messages = await Message.findByPaymentId(paymentId);

  res.json({
    success: true,
    data: {
      payment: {
        id: payment.id,
        concept: payment.concept,
        amount: payment.amount,
        transaction_id: payment.transaction_id,
        status: payment.status
      },
      messages
    }
  });
}));

// Marcar mensaje como leído
router.put('/:id/read', asyncHandler(async (req, res) => {
  const userId = req.userId;
  const messageId = req.params.id;

  // Verificar que el mensaje exista y pertenezca al usuario
  const message = await Message.findById(messageId);
  if (!message) {
    throw new AppError('Mensaje no encontrado', 404);
  }

  if (message.user_id !== userId && req.userRole !== 'admin') {
    throw new AppError('No tienes permiso para modificar este mensaje', 403);
  }

  await Message.markAsRead(messageId);

  res.json({
    success: true,
    message: 'Mensaje marcado como leído'
  });
}));

// Marcar todos los mensajes del usuario como leídos
router.put('/read-all', asyncHandler(async (req, res) => {
  const userId = req.userId;

  const result = await Message.markAllAsRead(userId);

  res.json({
    success: true,
    message: 'Todos los mensajes marcados como leídos',
    data: {
      marked_count: result.changes
    }
  });
}));

// Actualizar mensaje (solo si pertenece al usuario y no está leído)
router.put('/:id', validateRequired(['message_text']), asyncHandler(async (req, res) => {
  const userId = req.userId;
  const messageId = req.params.id;
  const { message_text } = req.body;

  // Verificar que el mensaje exista y pertenezca al usuario
  const message = await Message.findById(messageId);
  if (!message) {
    throw new AppError('Mensaje no encontrado', 404);
  }

  if (message.user_id !== userId && req.userRole !== 'admin') {
    throw new AppError('No tienes permiso para modificar este mensaje', 403);
  }

  // No permitir editar mensajes ya leídos (solo admin puede hacerlo)
  if (message.is_read && req.userRole !== 'admin') {
    throw new AppError('No se puede editar un mensaje que ya ha sido leído', 403);
  }

  if (message_text.length > 500) {
    throw new AppError('El mensaje no puede tener más de 500 caracteres', 400);
  }

  await Message.update(messageId, { message_text: message_text.trim() });

  // Obtener mensaje actualizado
  const updatedMessage = await Message.findById(messageId);

  res.json({
    success: true,
    message: 'Mensaje actualizado exitosamente',
    data: {
      message: {
        id: updatedMessage.id,
        message_text: updatedMessage.message_text,
        is_read: updatedMessage.is_read,
        created_at: updatedMessage.created_at
      }
    }
  });
}));

// Eliminar mensaje (solo si pertenece al usuario o es admin)
router.delete('/:id', asyncHandler(async (req, res) => {
  const userId = req.userId;
  const messageId = req.params.id;

  // Verificar que el mensaje exista y pertenezca al usuario
  const message = await Message.findById(messageId);
  if (!message) {
    throw new AppError('Mensaje no encontrado', 404);
  }

  if (message.user_id !== userId && req.userRole !== 'admin') {
    throw new AppError('No tienes permiso para eliminar este mensaje', 403);
  }

  await Message.delete(messageId);

  res.json({
    success: true,
    message: 'Mensaje eliminado exitosamente'
  });
}));

// Obtener conteo de mensajes no leídos
router.get('/unread/count', asyncHandler(async (req, res) => {
  const userId = req.userId;

  const unreadCount = await Message.countUnread(userId);

  res.json({
    success: true,
    data: {
      unread_count: unreadCount
    }
  });
}));

// ADMIN: Obtener todos los mensajes
router.get('/admin/all', requireAdmin, asyncHandler(async (req, res) => {
  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 10;
  const unreadOnly = req.query.unread === 'true';
  const search = req.query.search || '';

  let messages;
  if (search) {
    // Búsqueda por texto de mensaje
    messages = await Message.searchByText(search);
  } else {
    messages = await Message.findAll(page, limit, unreadOnly);
  }

  res.json({
    success: true,
    data: {
      messages,
      pagination: {
        page,
        limit,
        total: messages.length
      },
      unread_only: unreadOnly,
      search_term: search || null
    }
  });
}));

// ADMIN: Marcar mensaje como leído
router.put('/admin/:id/read', requireAdmin, asyncHandler(async (req, res) => {
  const messageId = req.params.id;

  const message = await Message.findById(messageId);
  if (!message) {
    throw new AppError('Mensaje no encontrado', 404);
  }

  await Message.markAsRead(messageId);

  res.json({
    success: true,
    message: 'Mensaje marcado como leído'
  });
}));

// ADMIN: Eliminar mensaje
router.delete('/admin/:id', requireAdmin, asyncHandler(async (req, res) => {
  const messageId = req.params.id;

  const message = await Message.findById(messageId);
  if (!message) {
    throw new AppError('Mensaje no encontrado', 404);
  }

  await Message.delete(messageId);

  res.json({
    success: true,
    message: 'Mensaje eliminado exitosamente'
  });
}));

// Buscar mensajes por texto
router.get('/search/text', asyncHandler(async (req, res) => {
  const userId = req.userId;
  const searchTerm = req.query.q || '';

  if (searchTerm.length < 2) {
    throw new AppError('El término de búsqueda debe tener al menos 2 caracteres', 400);
  }

  let messages;
  if (req.userRole === 'admin') {
    messages = await Message.searchByText(searchTerm);
  } else {
    messages = await Message.searchByText(searchTerm, userId);
  }

  res.json({
    success: true,
    data: {
      messages,
      search_term: searchTerm
    }
  });
}));

// Obtener mensajes por rango de fechas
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

  let messages;
  if (req.userRole === 'admin') {
    messages = await Message.findByDateRange(startDate, endDate);
  } else {
    messages = await Message.findByDateRange(startDate, endDate, userId);
  }

  res.json({
    success: true,
    data: {
      messages,
      date_range: {
        start: startDate,
        end: endDate
      }
    }
  });
}));

// Obtener estadísticas de mensajes
router.get('/stats', asyncHandler(async (req, res) => {
  const userId = req.userId;
  
  const stats = await Message.getStats(userId);

  res.json({
    success: true,
    data: {
      stats
    }
  });
}));

// ADMIN: Obtener estadísticas generales de mensajes
router.get('/stats/admin', requireAdmin, asyncHandler(async (req, res) => {
  const stats = await Message.getStats();

  res.json({
    success: true,
    data: {
      stats
    }
  });
}));

module.exports = router;
