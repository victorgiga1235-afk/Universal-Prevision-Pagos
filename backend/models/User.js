const { getDatabase } = require('../database/init');
const bcrypt = require('bcryptjs');

class User {
  // Crear nuevo usuario
  static async create(userData) {
    const db = getDatabase();
    const { username, email, password, full_name, phone, role = 'user' } = userData;
    
    return new Promise((resolve, reject) => {
      // Hashear contraseña
      bcrypt.hash(password, 10, (err, hash) => {
        if (err) {
          reject(err);
          return;
        }

        const query = `
          INSERT INTO users (username, email, password_hash, full_name, phone, role)
          VALUES (?, ?, ?, ?, ?, ?)
        `;
        
        db.run(query, [username, email, hash, full_name, phone, role], function(err) {
          if (err) {
            reject(err);
          } else {
            resolve({ id: this.lastID, username, email, full_name, phone, role });
          }
        });
      });
    });
  }

  // Buscar usuario por email o username
  static async findByEmailOrUsername(identifier) {
    const db = getDatabase();
    
    return new Promise((resolve, reject) => {
      const query = `
        SELECT id, username, email, password_hash, full_name, phone, role, is_active, created_at
        FROM users 
        WHERE email = ? OR username = ?
      `;
      
      db.get(query, [identifier, identifier], (err, row) => {
        if (err) {
          reject(err);
        } else {
          resolve(row);
        }
      });
    });
  }

  // Buscar usuario por ID
  static async findById(id) {
    const db = getDatabase();
    
    return new Promise((resolve, reject) => {
      const query = `
        SELECT id, username, email, full_name, phone, role, is_active, created_at
        FROM users 
        WHERE id = ? AND is_active = 1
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

  // Obtener todos los usuarios (solo admin)
  static async findAll(page = 1, limit = 10) {
    const db = getDatabase();
    const offset = (page - 1) * limit;
    
    return new Promise((resolve, reject) => {
      const query = `
        SELECT id, username, email, full_name, phone, role, is_active, created_at
        FROM users 
        ORDER BY created_at DESC
        LIMIT ? OFFSET ?
      `;
      
      db.all(query, [limit, offset], (err, rows) => {
        if (err) {
          reject(err);
        } else {
          resolve(rows);
        }
      });
    });
  }

  // Actualizar usuario
  static async update(id, userData) {
    const db = getDatabase();
    const { username, email, full_name, phone, role } = userData;
    
    return new Promise((resolve, reject) => {
      const query = `
        UPDATE users 
        SET username = ?, email = ?, full_name = ?, phone = ?, role = ?, updated_at = CURRENT_TIMESTAMP
        WHERE id = ?
      `;
      
      db.run(query, [username, email, full_name, phone, role, id], function(err) {
        if (err) {
          reject(err);
        } else {
          resolve({ changes: this.changes });
        }
      });
    });
  }

  // Cambiar contraseña
  static async updatePassword(id, newPassword) {
    const db = getDatabase();
    
    return new Promise((resolve, reject) => {
      bcrypt.hash(newPassword, 10, (err, hash) => {
        if (err) {
          reject(err);
          return;
        }

        const query = `
          UPDATE users 
          SET password_hash = ?, updated_at = CURRENT_TIMESTAMP
          WHERE id = ?
        `;
        
        db.run(query, [hash, id], function(err) {
          if (err) {
            reject(err);
          } else {
            resolve({ changes: this.changes });
          }
        });
      });
    });
  }

  // Desactivar usuario
  static async deactivate(id) {
    const db = getDatabase();
    
    return new Promise((resolve, reject) => {
      const query = `
        UPDATE users 
        SET is_active = 0, updated_at = CURRENT_TIMESTAMP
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

  // Verificar contraseña
  static async verifyPassword(user, password) {
    return new Promise((resolve, reject) => {
      bcrypt.compare(password, user.password_hash, (err, result) => {
        if (err) {
          reject(err);
        } else {
          resolve(result);
        }
      });
    });
  }

  // Obtener estadísticas de usuarios
  static async getStats() {
    const db = getDatabase();
    
    return new Promise((resolve, reject) => {
      const query = `
        SELECT 
          COUNT(*) as total_users,
          COUNT(CASE WHEN is_active = 1 THEN 1 END) as active_users,
          COUNT(CASE WHEN role = 'admin' THEN 1 END) as admin_users,
          COUNT(CASE WHEN created_at >= datetime('now', '-30 days') THEN 1 END) as new_users_last_30_days
        FROM users
      `;
      
      db.get(query, [], (err, row) => {
        if (err) {
          reject(err);
        } else {
          resolve(row);
        }
      });
    });
  }
}

module.exports = User;
