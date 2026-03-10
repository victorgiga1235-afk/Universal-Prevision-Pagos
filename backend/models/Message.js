const { getDatabase } = require('../database/init');

class Message {
  // Crear nuevo mensaje
  static async create(messageData) {
    const db = getDatabase();
    const { payment_id, message_text } = messageData;
    
    return new Promise((resolve, reject) => {
      const query = `
        INSERT INTO messages (payment_id, message_text)
        VALUES (?, ?)
      `;
      
      db.run(query, [payment_id, message_text], function(err) {
        if (err) {
          reject(err);
        } else {
          resolve({ 
            id: this.lastID, 
            payment_id, 
            message_text,
            is_read: 0 
          });
        }
      });
    });
  }

  // Obtener mensaje por ID
  static async findById(id) {
    const db = getDatabase();
    
    return new Promise((resolve, reject) => {
      const query = `
        SELECT m.*, p.user_id, p.concept, p.amount, u.username, u.email
        FROM messages m
        JOIN payments p ON m.payment_id = p.id
        JOIN users u ON p.user_id = u.id
        WHERE m.id = ?
      `;
      
      db.get(query, [id], (err, row) => {
        if (err) {
          reject(err);
        } else {
          resolve(row);
        }
      });
    });
  }

  // Obtener mensajes de un pago
  static async findByPaymentId(paymentId) {
    const db = getDatabase();
    
    return new Promise((resolve, reject) => {
      const query = `
        SELECT m.*, p.user_id, u.username, u.email
        FROM messages m
        JOIN payments p ON m.payment_id = p.id
        JOIN users u ON p.user_id = u.id
        WHERE m.payment_id = ?
        ORDER BY m.created_at DESC
      `;
      
      db.all(query, [paymentId], (err, rows) => {
        if (err) {
          reject(err);
        } else {
          resolve(rows);
        }
      });
    });
  }

  // Obtener mensajes de un usuario
  static async findByUserId(userId, page = 1, limit = 10, unreadOnly = false) {
    const db = getDatabase();
    const offset = (page - 1) * limit;
    
    return new Promise((resolve, reject) => {
      let query = `
        SELECT m.*, p.concept, p.amount, p.transaction_id, p.status, p.created_at as payment_date
        FROM messages m
        JOIN payments p ON m.payment_id = p.id
        WHERE p.user_id = ?
      `;
      const params = [userId];
      
      if (unreadOnly) {
        query += ' AND m.is_read = 0';
      }
      
      query += ' ORDER BY m.created_at DESC LIMIT ? OFFSET ?';
      params.push(limit, offset);
      
      db.all(query, params, (err, rows) => {
        if (err) {
          reject(err);
        } else {
          resolve(rows);
        }
      });
    });
  }

  // Obtener todos los mensajes (solo admin)
  static async findAll(page = 1, limit = 10, unreadOnly = false) {
    const db = getDatabase();
    const offset = (page - 1) * limit;
    
    return new Promise((resolve, reject) => {
      let query = `
        SELECT m.*, p.concept, p.amount, p.transaction_id, p.status, 
               u.username, u.email, u.full_name
        FROM messages m
        JOIN payments p ON m.payment_id = p.id
        JOIN users u ON p.user_id = u.id
      `;
      const params = [];
      
      if (unreadOnly) {
        query += ' WHERE m.is_read = 0';
      }
      
      query += ' ORDER BY m.created_at DESC LIMIT ? OFFSET ?';
      params.push(limit, offset);
      
      db.all(query, params, (err, rows) => {
        if (err) {
          reject(err);
        } else {
          resolve(rows);
        }
      });
    });
  }

  // Marcar mensaje como leído
  static async markAsRead(id) {
    const db = getDatabase();
    
    return new Promise((resolve, reject) => {
      const query = `
        UPDATE messages 
        SET is_read = 1 
        WHERE id = ?
      `;
      
      db.run(query, [id], function(err) {
        if (err) {
          reject(err);
        } else {
          resolve({ changes: this.changes });
        }
      });
    });
  }

  // Marcar todos los mensajes de un usuario como leídos
  static async markAllAsRead(userId) {
    const db = getDatabase();
    
    return new Promise((resolve, reject) => {
      const query = `
        UPDATE messages m
        SET is_read = 1
        WHERE m.payment_id IN (
          SELECT p.id FROM payments p WHERE p.user_id = ?
        ) AND m.is_read = 0
      `;
      
      db.run(query, [userId], function(err) {
        if (err) {
          reject(err);
        } else {
          resolve({ changes: this.changes });
        }
      });
    });
  }

  // Actualizar mensaje
  static async update(id, messageData) {
    const db = getDatabase();
    const { message_text } = messageData;
    
    return new Promise((resolve, reject) => {
      const query = `
        UPDATE messages 
        SET message_text = ?
        WHERE id = ?
      `;
      
      db.run(query, [message_text, id], function(err) {
        if (err) {
          reject(err);
        } else {
          resolve({ changes: this.changes });
        }
      });
    });
  }

  // Eliminar mensaje
  static async delete(id) {
    const db = getDatabase();
    
    return new Promise((resolve, reject) => {
      const query = 'DELETE FROM messages WHERE id = ?';
      
      db.run(query, [id], function(err) {
        if (err) {
          reject(err);
        } else {
          resolve({ changes: this.changes });
        }
      });
    });
  }

  // Contar mensajes no leídos de un usuario
  static async countUnread(userId) {
    const db = getDatabase();
    
    return new Promise((resolve, reject) => {
      const query = `
        SELECT COUNT(*) as unread_count
        FROM messages m
        JOIN payments p ON m.payment_id = p.id
        WHERE p.user_id = ? AND m.is_read = 0
      `;
      
      db.get(query, [userId], (err, row) => {
        if (err) {
          reject(err);
        } else {
          resolve(row.unread_count);
        }
      });
    });
  }

  // Buscar mensajes por texto
  static async searchByText(searchTerm, userId = null) {
    const db = getDatabase();
    
    return new Promise((resolve, reject) => {
      let query = `
        SELECT m.*, p.concept, p.amount, p.transaction_id, p.status,
               u.username, u.email, u.full_name
        FROM messages m
        JOIN payments p ON m.payment_id = p.id
        JOIN users u ON p.user_id = u.id
        WHERE m.message_text LIKE ?
      `;
      const params = [`%${searchTerm}%`];
      
      if (userId) {
        query += ' AND p.user_id = ?';
        params.push(userId);
      }
      
      query += ' ORDER BY m.created_at DESC';
      
      db.all(query, params, (err, rows) => {
        if (err) {
          reject(err);
        } else {
          resolve(rows);
        }
      });
    });
  }

  // Obtener estadísticas de mensajes
  static async getStats(userId = null) {
    const db = getDatabase();
    
    return new Promise((resolve, reject) => {
      let query = `
        SELECT 
          COUNT(*) as total_messages,
          COUNT(CASE WHEN is_read = 0 THEN 1 END) as unread_messages,
          COUNT(CASE WHEN created_at >= datetime('now', '-7 days') THEN 1 END) as messages_last_7_days,
          COUNT(CASE WHEN created_at >= datetime('now', '-30 days') THEN 1 END) as messages_last_30_days
        FROM messages m
        JOIN payments p ON m.payment_id = p.id
      `;
      const params = [];
      
      if (userId) {
        query += ' WHERE p.user_id = ?';
        params.push(userId);
      }
      
      db.get(query, params, (err, row) => {
        if (err) {
          reject(err);
        } else {
          resolve(row);
        }
      });
    });
  }

  // Obtener mensajes con pagos por rango de fechas
  static async findByDateRange(startDate, endDate, userId = null) {
    const db = getDatabase();
    
    return new Promise((resolve, reject) => {
      let query = `
        SELECT m.*, p.concept, p.amount, p.transaction_id, p.status,
               u.username, u.email, u.full_name
        FROM messages m
        JOIN payments p ON m.payment_id = p.id
        JOIN users u ON p.user_id = u.id
        WHERE DATE(m.created_at) BETWEEN DATE(?) AND DATE(?)
      `;
      const params = [startDate, endDate];
      
      if (userId) {
        query += ' AND p.user_id = ?';
        params.push(userId);
      }
      
      query += ' ORDER BY m.created_at DESC';
      
      db.all(query, params, (err, rows) => {
        if (err) {
          reject(err);
        } else {
          resolve(rows);
        }
      });
    });
  }
}

module.exports = Message;
