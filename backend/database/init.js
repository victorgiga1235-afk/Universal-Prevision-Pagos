const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const dbPath = path.join(__dirname, 'payment_app.db');

// Crear conexión a la base de datos
const db = new sqlite3.Database(dbPath, (err) => {
  if (err) {
    console.error('Error al abrir la base de datos:', err.message);
  } else {
    console.log('✅ Conectado a la base de datos SQLite');
  }
});

// Inicializar tablas
const initDatabase = async () => {
  return new Promise((resolve, reject) => {
    // Habilitar foreign keys
    db.run('PRAGMA foreign_keys = ON');

    // Tabla de usuarios
    const createUsersTable = `
      CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        username VARCHAR(50) UNIQUE NOT NULL,
        email VARCHAR(100) UNIQUE NOT NULL,
        password_hash VARCHAR(255) NOT NULL,
        full_name VARCHAR(100),
        phone VARCHAR(20),
        role VARCHAR(20) DEFAULT 'user',
        is_active BOOLEAN DEFAULT 1,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `;

    // Tabla de pagos
    const createPaymentsTable = `
      CREATE TABLE IF NOT EXISTS payments (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        amount DECIMAL(10,2) NOT NULL,
        concept VARCHAR(200) NOT NULL,
        card_last_four VARCHAR(4),
        card_holder_name VARCHAR(100),
        status VARCHAR(20) DEFAULT 'pending',
        transaction_id VARCHAR(50) UNIQUE,
        payment_date DATETIME DEFAULT CURRENT_TIMESTAMP,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
      )
    `;

    // Tabla de mensajes
    const createMessagesTable = `
      CREATE TABLE IF NOT EXISTS messages (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        payment_id INTEGER NOT NULL,
        message_text TEXT,
        is_read BOOLEAN DEFAULT 0,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (payment_id) REFERENCES payments (id) ON DELETE CASCADE
      )
    `;

    // Tabla de sesiones (para manejo de tokens)
    const createSessionsTable = `
      CREATE TABLE IF NOT EXISTS sessions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        token_hash VARCHAR(255) NOT NULL,
        expires_at DATETIME NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
      )
    `;

    // Ejecutar creación de tablas
    db.serialize(() => {
      db.run(createUsersTable, (err) => {
        if (err) {
          console.error('Error al crear tabla users:', err.message);
          reject(err);
          return;
        }
        console.log('✅ Tabla users creada o verificada');
      });

      db.run(createPaymentsTable, (err) => {
        if (err) {
          console.error('Error al crear tabla payments:', err.message);
          reject(err);
          return;
        }
        console.log('✅ Tabla payments creada o verificada');
      });

      db.run(createMessagesTable, (err) => {
        if (err) {
          console.error('Error al crear tabla messages:', err.message);
          reject(err);
          return;
        }
        console.log('✅ Tabla messages creada o verificada');
      });

      db.run(createSessionsTable, (err) => {
        if (err) {
          console.error('Error al crear tabla sessions:', err.message);
          reject(err);
          return;
        }
        console.log('✅ Tabla sessions creada o verificada');
        
        // Crear usuario admin por defecto si no existe
        createDefaultAdmin();
        resolve();
      });
    });
  });
};

// Crear usuario admin por defecto
const createDefaultAdmin = () => {
  const bcrypt = require('bcryptjs');
  const defaultAdmin = {
    username: 'admin',
    email: 'admin@paymentapp.com',
    password: 'admin123',
    full_name: 'Administrador del Sistema',
    role: 'admin'
  };

  // Verificar si ya existe un admin
  db.get('SELECT id FROM users WHERE role = ?', ['admin'], (err, row) => {
    if (err) {
      console.error('Error al verificar admin:', err.message);
      return;
    }

    if (!row) {
      // Crear admin por defecto
      bcrypt.hash(defaultAdmin.password, 10, (err, hash) => {
        if (err) {
          console.error('Error al hashear contraseña:', err.message);
          return;
        }

        db.run(
          'INSERT INTO users (username, email, password_hash, full_name, role) VALUES (?, ?, ?, ?, ?)',
          [defaultAdmin.username, defaultAdmin.email, hash, defaultAdmin.full_name, defaultAdmin.role],
          (err) => {
            if (err) {
              console.error('Error al crear admin:', err.message);
            } else {
              console.log('✅ Usuario admin creado por defecto');
              console.log('   Usuario: admin');
              console.log('   Contraseña: admin123');
            }
          }
        );
      });
    }
  });
};

// Función para obtener la conexión a la base de datos
const getDatabase = () => {
  return db;
};

// Función para cerrar la conexión
const closeDatabase = () => {
  db.close((err) => {
    if (err) {
      console.error('Error al cerrar la base de datos:', err.message);
    } else {
      console.log('✅ Base de datos cerrada');
    }
  });
};

module.exports = {
  initDatabase,
  getDatabase,
  closeDatabase
};
