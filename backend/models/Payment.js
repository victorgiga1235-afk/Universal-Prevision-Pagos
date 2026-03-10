const { getDatabase } = require('../database/init');

class Payment {
  // Crear nuevo pago
  static async create(paymentData) {
    const db = getDatabase();
    const { 
      user_id, 
      amount, 
      concept, 
      card_last_four, 
      card_holder_name, 
      transaction_id,
      status = 'pending' 
    } = paymentData;
    
    return new Promise((resolve, reject) => {
      const query = `
        INSERT INTO payments (user_id, amount, concept, card_last_four, card_holder_name, transaction_id, status)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `;
      
      db.run(query, [user_id, amount, concept, card_last_four, card_holder_name, transaction_id, status], function(err) {
        if (err) {
          reject(err);
        } else {
          resolve({ 
            id: this.lastID, 
            user_id, 
            amount, 
            concept, 
            card_last_four, 
            card_holder_name, 
            transaction_id,
            status 
          });
        }
      });
    });
  }

  // Obtener pago por ID
  static async findById(id) {
    const db = getDatabase();
    
    return new Promise((resolve, reject) => {
      const query = `
        SELECT p.*, u.username, u.email, u.full_name
        FROM payments p
        JOIN users u ON p.user_id = u.id
        WHERE p.id = ?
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

  // Obtener pagos de un usuario
  static async findByUserId(userId, page = 1, limit = 10) {
    const db = getDatabase();
    const offset = (page - 1) * limit;
    
    return new Promise((resolve, reject) => {
      const query = `
        SELECT p.*, m.message_text, m.is_read as message_read
        FROM payments p
        LEFT JOIN messages m ON p.id = m.payment_id
        WHERE p.user_id = ?
        ORDER BY p.created_at DESC
        LIMIT ? OFFSET ?
      `;
      
      db.all(query, [userId, limit, offset], (err, rows) => {
        if (err) {
          reject(err);
        } else {
          resolve(rows);
        }
      });
    });
  }

  // Obtener todos los pagos (solo admin)
  static async findAll(page = 1, limit = 10, status = null) {
    const db = getDatabase();
    const offset = (page - 1) * limit;
    
    return new Promise((resolve, reject) => {
      let query = `
        SELECT p.*, u.username, u.email, u.full_name, m.message_text
        FROM payments p
        JOIN users u ON p.user_id = u.id
        LEFT JOIN messages m ON p.id = m.payment_id
      `;
      const params = [];
      
      if (status) {
        query += ' WHERE p.status = ?';
        params.push(status);
      }
      
      query += ' ORDER BY p.created_at DESC LIMIT ? OFFSET ?';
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

  // Actualizar estado de pago
  static async updateStatus(id, status) {
    const db = getDatabase();
    
    return new Promise((resolve, reject) => {
      const query = `
        UPDATE payments 
        SET status = ?, payment_date = CASE WHEN status = 'completed' THEN CURRENT_TIMESTAMP ELSE payment_date END
        WHERE id = ?
      `;
      
      db.run(query, [status, id], function(err) {
        if (err) {
          reject(err);
        } else {
          resolve({ changes: this.changes });
        }
      });
    });
  }

  // Buscar pago por transaction_id
  static async findByTransactionId(transactionId) {
    const db = getDatabase();
    
    return new Promise((resolve, reject) => {
      const query = `
        SELECT p.*, u.username, u.email, u.full_name
        FROM payments p
        JOIN users u ON p.user_id = u.id
        WHERE p.transaction_id = ?
      `;
      
      db.get(query, [transactionId], (err, row) => {
        if (err) {
          reject(err);
        } else {
          resolve(row);
        }
      });
    });
  }

  // Eliminar pago (con sus mensajes)
  static async delete(id) {
    const db = getDatabase();
    
    return new Promise((resolve, reject) => {
      const query = 'DELETE FROM payments WHERE id = ?';
      
      db.run(query, [id], function(err) {
        if (err) {
          reject(err);
        } else {
          resolve({ changes: this.changes });
        }
      });
    });
  }

  // Obtener estadísticas de pagos
  static async getStats(userId = null) {
    const db = getDatabase();
    
    return new Promise((resolve, reject) => {
      let query = `
        SELECT 
          COUNT(*) as total_payments,
          SUM(amount) as total_amount,
          COUNT(CASE WHEN status = 'completed' THEN 1 END) as completed_payments,
          SUM(CASE WHEN status = 'completed' THEN amount ELSE 0 END) as completed_amount,
          COUNT(CASE WHEN status = 'pending' THEN 1 END) as pending_payments,
          SUM(CASE WHEN status = 'pending' THEN amount ELSE 0 END) as pending_amount,
          COUNT(CASE WHEN status = 'failed' THEN 1 END) as failed_payments,
          COUNT(CASE WHEN created_at >= datetime('now', '-30 days') THEN 1 END) as payments_last_30_days,
          AVG(amount) as avg_amount
        FROM payments
      `;
      
      const params = [];
      
      if (userId) {
        query += ' WHERE user_id = ?';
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

  // Obtener pagos por rango de fechas
  static async findByDateRange(startDate, endDate, userId = null) {
    const db = getDatabase();
    
    return new Promise((resolve, reject) => {
      let query = `
        SELECT p.*, u.username, u.email, u.full_name
        FROM payments p
        JOIN users u ON p.user_id = u.id
        WHERE DATE(p.created_at) BETWEEN DATE(?) AND DATE(?)
      `;
      const params = [startDate, endDate];
      
      if (userId) {
        query += ' AND p.user_id = ?';
        params.push(userId);
      }
      
      query += ' ORDER BY p.created_at DESC';
      
      db.all(query, params, (err, rows) => {
        if (err) {
          reject(err);
        } else {
          resolve(rows);
        }
      });
    });
  }

  // Buscar pagos por concepto
  static async searchByConcept(searchTerm, userId = null) {
    const db = getDatabase();
    
    return new Promise((resolve, reject) => {
      let query = `
        SELECT p.*, u.username, u.email, u.full_name
        FROM payments p
        JOIN users u ON p.user_id = u.id
        WHERE p.concept LIKE ?
      `;
      const params = [`%${searchTerm}%`];
      
      if (userId) {
        query += ' AND p.user_id = ?';
        params.push(userId);
      }
      
      query += ' ORDER BY p.created_at DESC';
      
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

module.exports = Payment;
