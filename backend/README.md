# Backend - App de Pagos con Mensaje

Backend completo para la aplicación de pagos con sistema de usuarios, procesamiento de pagos y gestión de mensajes.

## Características

- ✅ **Autenticación JWT** con registro y login de usuarios
- ✅ **Gestión de usuarios** con roles (user/admin)
- ✅ **Procesamiento de pagos** con validación completa
- ✅ **Sistema de mensajes** asociados a pagos
- ✅ **Base de datos SQLite** con relaciones completas
- ✅ **API RESTful** con documentación de endpoints
- ✅ **Middleware de seguridad** y validación
- ✅ **Panel de administración** para gestión completa

## Tecnologías

- **Node.js** - Runtime
- **Express.js** - Framework web
- **SQLite** - Base de datos
- **JWT** - Autenticación
- **bcryptjs** - Hashing de contraseñas
- **CORS** - Cross-origin resource sharing
- **Helmet** - Seguridad
- **Rate Limiting** - Límite de solicitudes

## Instalación

1. Instalar dependencias:
```bash
cd backend
npm install
```

2. Configurar variables de entorno (opcional):
```bash
cp .env.example .env
# Editar .env con tus configuraciones
```

3. Iniciar servidor:
```bash
# Desarrollo
npm run dev

# Producción
npm start
```

El servidor iniciará en `http://localhost:3000`

## Base de Datos

La aplicación utiliza SQLite con las siguientes tablas:

### Users
- `id` - ID único del usuario
- `username` - Nombre de usuario (único)
- `email` - Email (único)
- `password_hash` - Contraseña hasheada
- `full_name` - Nombre completo
- `phone` - Teléfono
- `role` - Rol (user/admin)
- `is_active` - Estado de la cuenta
- `created_at` - Fecha de creación
- `updated_at` - Fecha de actualización

### Payments
- `id` - ID único del pago
- `user_id` - ID del usuario (FK)
- `amount` - Monto del pago
- `concept` - Concepto del pago
- `card_last_four` - Últimos 4 dígitos de la tarjeta
- `card_holder_name` - Nombre del titular
- `status` - Estado (pending/completed/failed/cancelled)
- `transaction_id` - ID de transacción único
- `payment_date` - Fecha del pago
- `created_at` - Fecha de creación

### Messages
- `id` - ID único del mensaje
- `payment_id` - ID del pago (FK)
- `message_text` - Texto del mensaje
- `is_read` - Estado de lectura
- `created_at` - Fecha de creación

### Sessions
- `id` - ID único de sesión
- `user_id` - ID del usuario (FK)
- `token_hash` - Hash del token
- `expires_at` - Fecha de expiración
- `created_at` - Fecha de creación

## API Endpoints

### Autenticación (/api/auth)
- `POST /register` - Registrar nuevo usuario
- `POST /login` - Iniciar sesión
- `POST /refresh` - Refrescar token
- `POST /change-password` - Cambiar contraseña
- `GET /verify` - Verificar token
- `POST /logout` - Cerrar sesión

### Usuarios (/api/users)
- `GET /profile` - Obtener perfil del usuario actual
- `PUT /profile` - Actualizar perfil del usuario actual
- `GET /stats` - Estadísticas del usuario actual
- `GET /` (admin) - Obtener todos los usuarios
- `GET /:id` (admin) - Obtener usuario por ID
- `PUT /:id` (admin) - Actualizar usuario
- `DELETE /:id` (admin) - Desactivar usuario
- `POST /:id/reset-password` (admin) - Restablecer contraseña

### Pagos (/api/payments)
- `POST /` - Crear nuevo pago
- `GET /` - Obtener pagos del usuario actual
- `GET /:id` - Obtener pago por ID
- `GET /transaction/:transactionId` - Buscar por ID de transacción
- `PUT /:id/status` (admin) - Actualizar estado de pago
- `DELETE /:id` (admin) - Eliminar pago
- `GET /stats/user` - Estadísticas de pagos del usuario
- `GET /stats/admin` (admin) - Estadísticas generales
- `GET /search/concept` - Buscar por concepto
- `GET /search/dates` - Buscar por rango de fechas

### Mensajes (/api/messages)
- `GET /` - Obtener mensajes del usuario actual
- `GET /:id` - Obtener mensaje por ID
- `GET /payment/:paymentId` - Mensajes de un pago específico
- `PUT /:id/read` - Marcar mensaje como leído
- `PUT /read-all` - Marcar todos como leídos
- `PUT /:id` - Actualizar mensaje
- `DELETE /:id` - Eliminar mensaje
- `GET /unread/count` - Conteo de mensajes no leídos
- `GET /search/text` - Buscar por texto
- `GET /search/dates` - Buscar por rango de fechas

## Usuario Admin por Defecto

Al iniciar la aplicación por primera vez, se crea automáticamente un usuario administrador:

- **Usuario:** admin
- **Contraseña:** admin123
- **Email:** admin@paymentapp.com

## Seguridad

- **JWT Tokens** con expiración de 24h
- **Hashing de contraseñas** con bcryptjs
- **Rate limiting** (100 solicitudes por 15 minutos)
- **CORS** configurado
- **Helmet** para headers de seguridad
- **Validación de inputs** en todos los endpoints
- **Sanitización de datos** para prevenir inyección SQL

## Estructura del Proyecto

```
backend/
├── server.js              # Servidor principal
├── package.json           # Dependencias
├── .env.example          # Variables de entorno ejemplo
├── database/
│   └── init.js           # Inicialización de base de datos
├── models/
│   ├── User.js           # Modelo de Usuario
│   ├── Payment.js        # Modelo de Pago
│   └── Message.js        # Modelo de Mensaje
├── routes/
│   ├── auth.js           # Rutas de autenticación
│   ├── users.js          # Rutas de usuarios
│   ├── payments.js       # Rutas de pagos
│   └── messages.js       # Rutas de mensajes
├── middleware/
│   ├── auth.js           # Middleware de autenticación
│   └── errorHandler.js   # Middleware de errores
└── controllers/          # Controladores (si se necesita)
```

## Ejemplos de Uso

### Registrar usuario
```bash
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "username": "juanperez",
    "email": "juan@example.com",
    "password": "password123",
    "full_name": "Juan Pérez"
  }'
```

### Iniciar sesión
```bash
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "juan@example.com",
    "password": "password123"
  }'
```

### Crear pago
```bash
curl -X POST http://localhost:3000/api/payments \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer TU_TOKEN" \
  -d '{
    "amount": 100.50,
    "concept": "Servicio de diseño",
    "cardNumber": "1234567890123456",
    "expiry": "12/25",
    "cvv": "123",
    "cardName": "Juan Pérez",
    "message": "Gracias por tu trabajo"
  }'
```

## Desarrollo

### Variables de Entorno
- `PORT` - Puerto del servidor (default: 3000)
- `JWT_SECRET` - Secreto para JWT (default: payment_app_secret_key_2024)
- `NODE_ENV` - Entorno (development/production)

### Logs
La aplicación incluye logging básico en consola. Para producción, considera integrar Winston o similar.

### Testing
```bash
npm test
```

## Deployment

Para producción:
1. Configurar variables de entorno
2. Usar HTTPS
3. Configurar base de datos persistente
4. Implementar logging avanzado
5. Configurar monitoreo
6. Usar un procesador de pagos real

## Licencia

MIT License
