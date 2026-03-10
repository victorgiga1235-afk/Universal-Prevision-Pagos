const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const cors = require('cors');
const bodyParser = require('body-parser');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname)));

// Conectar a la base de datos SQLite
const db = new sqlite3.Database('./payments.db', (err) => {
    if (err) {
        console.error('Error al conectar con la base de datos:', err.message);
    } else {
        console.log('Conectado a la base de datos SQLite.');
        createTables();
    }
});

// Crear tablas
function createTables() {
    // Tabla de pagos
    db.run(`CREATE TABLE IF NOT EXISTS payments (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        document TEXT NOT NULL,
        full_name TEXT NOT NULL,
        payment_method TEXT NOT NULL,
        amount REAL DEFAULT 0,
        status TEXT DEFAULT 'pending',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )`, (err) => {
        if (err) {
            console.error('Error al crear tabla payments:', err.message);
        } else {
            console.log('Tabla payments creada exitosamente.');
        }
    });

    // Tabla de logs del sistema
    db.run(`CREATE TABLE IF NOT EXISTS system_logs (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        action TEXT NOT NULL,
        details TEXT,
        ip_address TEXT,
        user_agent TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )`, (err) => {
        if (err) {
            console.error('Error al crear tabla system_logs:', err.message);
        } else {
            console.log('Tabla system_logs creada exitosamente.');
        }
    });
}

// API Routes

// Registrar un pago
app.post('/api/payments', (req, res) => {
    const { document, fullName, paymentMethod, amount = 0 } = req.body;
    
    // Validar datos
    if (!document || !fullName || !paymentMethod) {
        return res.status(400).json({
            success: false,
            message: 'Faltan datos requeridos'
        });
    }

    const query = `INSERT INTO payments (document, full_name, payment_method, amount) 
                   VALUES (?, ?, ?, ?)`;
    
    db.run(query, [document, fullName, paymentMethod, amount], function(err) {
        if (err) {
            console.error('Error al registrar pago:', err.message);
            return res.status(500).json({
                success: false,
                message: 'Error al registrar el pago'
            });
        }

        // Registrar log
        logAction('payment_registered', `Pago registrado: ${paymentMethod} - ${fullName}`, req);

        res.json({
            success: true,
            message: 'Pago registrado exitosamente',
            data: {
                id: this.lastID,
                document,
                fullName,
                paymentMethod,
                amount,
                status: 'pending',
                createdAt: new Date().toISOString()
            }
        });
    });
});

// Obtener todos los pagos
app.get('/api/payments', (req, res) => {
    const query = `SELECT * FROM payments ORDER BY created_at DESC`;
    
    db.all(query, [], (err, rows) => {
        if (err) {
            console.error('Error al obtener pagos:', err.message);
            return res.status(500).json({
                success: false,
                message: 'Error al obtener los pagos'
            });
        }

        res.json({
            success: true,
            data: rows
        });
    });
});

// Obtener un pago específico
app.get('/api/payments/:id', (req, res) => {
    const { id } = req.params;
    const query = `SELECT * FROM payments WHERE id = ?`;
    
    db.get(query, [id], (err, row) => {
        if (err) {
            console.error('Error al obtener pago:', err.message);
            return res.status(500).json({
                success: false,
                message: 'Error al obtener el pago'
            });
        }

        if (!row) {
            return res.status(404).json({
                success: false,
                message: 'Pago no encontrado'
            });
        }

        res.json({
            success: true,
            data: row
        });
    });
});

// Actualizar estado de un pago
app.put('/api/payments/:id/status', (req, res) => {
    const { id } = req.params;
    const { status } = req.body;
    
    if (!status) {
        return res.status(400).json({
            success: false,
            message: 'El estado es requerido'
        });
    }

    const query = `UPDATE payments SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?`;
    
    db.run(query, [status, id], function(err) {
        if (err) {
            console.error('Error al actualizar estado:', err.message);
            return res.status(500).json({
                success: false,
                message: 'Error al actualizar el estado'
            });
        }

        if (this.changes === 0) {
            return res.status(404).json({
                success: false,
                message: 'Pago no encontrado'
            });
        }

        // Registrar log
        logAction('payment_status_updated', `Estado actualizado: ${status} - ID: ${id}`, req);

        res.json({
            success: true,
            message: 'Estado actualizado exitosamente'
        });
    });
});

// Eliminar un pago
app.delete('/api/payments/:id', (req, res) => {
    const { id } = req.params;
    const query = `DELETE FROM payments WHERE id = ?`;
    
    db.run(query, [id], function(err) {
        if (err) {
            console.error('Error al eliminar pago:', err.message);
            return res.status(500).json({
                success: false,
                message: 'Error al eliminar el pago'
            });
        }

        if (this.changes === 0) {
            return res.status(404).json({
                success: false,
                message: 'Pago no encontrado'
            });
        }

        // Registrar log
        logAction('payment_deleted', `Pago eliminado - ID: ${id}`, req);

        res.json({
            success: true,
            message: 'Pago eliminado exitosamente'
        });
    });
});

// Obtener estadísticas
app.get('/api/stats', (req, res) => {
    const query = `
        SELECT 
            COUNT(*) as total_payments,
            COUNT(CASE WHEN status = 'completed' THEN 1 END) as completed_payments,
            COUNT(CASE WHEN status = 'pending' THEN 1 END) as pending_payments,
            COUNT(CASE WHEN status = 'failed' THEN 1 END) as failed_payments,
            payment_method,
            COUNT(*) as method_count
        FROM payments 
        GROUP BY payment_method
    `;
    
    db.all(query, [], (err, rows) => {
        if (err) {
            console.error('Error al obtener estadísticas:', err.message);
            return res.status(500).json({
                success: false,
                message: 'Error al obtener estadísticas'
            });
        }

        // Obtener totales generales
        const totalQuery = `
            SELECT 
                COUNT(*) as total,
                SUM(amount) as total_amount,
                COUNT(CASE WHEN status = 'completed' THEN 1 END) as completed,
                COUNT(CASE WHEN status = 'pending' THEN 1 END) as pending,
                COUNT(CASE WHEN status = 'failed' THEN 1 END) as failed
            FROM payments
        `;
        
        db.get(totalQuery, [], (err, totals) => {
            if (err) {
                console.error('Error al obtener totales:', err.message);
                return res.status(500).json({
                    success: false,
                    message: 'Error al obtener totales'
                });
            }

            res.json({
                success: true,
                data: {
                    totals: totals,
                    byMethod: rows
                }
            });
        });
    });
});

// Obtener logs del sistema
app.get('/api/logs', (req, res) => {
    const query = `SELECT * FROM system_logs ORDER BY created_at DESC LIMIT 100`;
    
    db.all(query, [], (err, rows) => {
        if (err) {
            console.error('Error al obtener logs:', err.message);
            return res.status(500).json({
                success: false,
                message: 'Error al obtener logs'
            });
        }

        res.json({
            success: true,
            data: rows
        });
    });
});

// Función para registrar logs
function logAction(action, details, req) {
    const query = `INSERT INTO system_logs (action, details, ip_address, user_agent) 
                   VALUES (?, ?, ?, ?)`;
    
    const ipAddress = req.ip || req.connection.remoteAddress;
    const userAgent = req.get('User-Agent') || 'Unknown';
    
    db.run(query, [action, details, ipAddress, userAgent], (err) => {
        if (err) {
            console.error('Error al registrar log:', err.message);
        }
    });
}

// Servir la aplicación principal
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'index.html'));
});

// Iniciar servidor
app.listen(PORT, () => {
    console.log(`Servidor corriendo en http://localhost:${PORT}`);
    console.log(`Base de datos: payments.db`);
});

// Manejar cierre gracioso
process.on('SIGINT', () => {
    console.log('\nCerrando base de datos...');
    db.close((err) => {
        if (err) {
            console.error('Error al cerrar la base de datos:', err.message);
        } else {
            console.log('Base de datos cerrada.');
        }
        process.exit(0);
    });
});
