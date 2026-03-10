# App de Pagos Colombia

Aplicación web de pagos para métodos colombianos (Nequi, Bancolombia, PSE, Davivienda, Supergiros) con registro en base de datos.

## Características

### Frontend
- ✅ Formulario de documento y nombre del titular
- ✅ Validación en tiempo real de datos
- ✅ Métodos de pago colombianos integrados
- ✅ Redirección automática a sitios oficiales
- ✅ Interfaz moderna y responsive con Tailwind CSS
- ✅ Modal de confirmación con ID de transacción
- ✅ Registro automático en base de datos
- ✅ Panel de administración completo

### Backend
- ✅ **Base de datos SQLite** para persistencia de datos
- ✅ **API RESTful** para gestión de pagos
- ✅ **Registro de transacciones** con timestamps
- ✅ **Sistema de logs** para auditoría
- ✅ **Estadísticas** y reportes en tiempo real
- ✅ **Gestión de estados** de pagos (pendiente/completado/fallido)
- ✅ **Filtros avanzados** para búsqueda de registros

## Tecnologías

### Frontend
- HTML5
- CSS3 (Tailwind CSS)
- JavaScript Vanilla
- Font Awesome (iconos)

### Backend
- Node.js
- Express.js
- SQLite3
- CORS
- Body-parser

## Instalación y Configuración

### Prerrequisitos
- Node.js (versión 14 o superior)
- npm (versión 6 o superior)

### 1. Instalar dependencias
```bash
npm install
```

### 2. Iniciar el servidor
```bash
npm start
```

El servidor iniciará en `http://localhost:3000`

### 3. Acceder a la aplicación
- **App principal**: `http://localhost:3000`
- **Panel de administración**: `http://localhost:3000/admin.html`

## Cómo Usar

### 1. Realizar un Pago
1. Ingresa tu número de documento (mínimo 6 dígitos)
2. Ingresa tu nombre completo (mínimo 3 caracteres)
3. Haz clic en "Continuar"
4. Selecciona tu método de pago preferido:
   - Nequi
   - Bancolombia
   - PSE
   - Davivienda
   - Supergiros
5. Serás redirigido automáticamente al sitio oficial

### 2. Panel de Administración
Accede a `http://localhost:3000/admin.html` para:
- Ver todos los pagos registrados
- Actualizar estados de pagos
- Ver estadísticas en tiempo real
- Filtrar por documento, método, estado o fecha
- Ver logs del sistema
- Eliminar registros

## API Endpoints

### Pagos
- `POST /api/payments` - Registrar nuevo pago
- `GET /api/payments` - Obtener todos los pagos
- `GET /api/payments/:id` - Obtener pago específico
- `PUT /api/payments/:id/status` - Actualizar estado de pago
- `DELETE /api/payments/:id` - Eliminar pago

### Estadísticas
- `GET /api/stats` - Obtener estadísticas generales

### Logs
- `GET /api/logs` - Obtener logs del sistema

## Estructura del Proyecto

```
payment-app/
├── index.html              # Página principal de pagos
├── admin.html              # Panel de administración
├── script.js               # Lógica del frontend
├── server.js               # Servidor backend
├── package.json            # Dependencias del proyecto
├── payments.db             # Base de datos SQLite (se crea automáticamente)
└── README.md              # Documentación
```

## Validaciones Implementadas

### Frontend
- **Documento**: Solo números, mínimo 6 dígitos
- **Nombre**: Mínimo 3 caracteres
- **Validación en tiempo real**: Botón continuar se habilita solo con datos válidos

### Backend
- **Validación de datos**: Todos los inputs son validados antes de guardar
- **Base de datos**: SQLite con restricciones de integridad
- **Logs**: Auditoría completa de todas las acciones

## Métodos de Pago Soportados

- **Nequi**: Redirección a https://recarga.nequi.com.co
- **Bancolombia**: Redirección a https://sucursal.personas.bancolombia.com
- **PSE**: Redirección a https://www.pse.com.co
- **Davivienda**: Redirección a https://www.davivienda.com/personas
- **Supergiros**: Redirección a https://www.supergiros.com.co

## Base de Datos

La aplicación utiliza SQLite con las siguientes tablas:

### payments
- id (INTEGER PRIMARY KEY)
- document (TEXT)
- full_name (TEXT)
- payment_method (TEXT)
- amount (REAL)
- status (TEXT)
- created_at (DATETIME)
- updated_at (DATETIME)

### system_logs
- id (INTEGER PRIMARY KEY)
- action (TEXT)
- details (TEXT)
- ip_address (TEXT)
- user_agent (TEXT)
- created_at (DATETIME)

## Mejoras Futuras

- [ ] Integración con APIs reales de los métodos de pago
- [ ] Sistema de notificaciones por email
- [ ] Exportación de reportes (PDF, Excel)
- [ ] Autenticación de usuarios
- [ ] Dashboard mejorado con gráficos
- [ ] Testing automatizado
- [ ] Deploy en producción
- [ ] Soporte para múltiples divisas

## Desarrollo

### Scripts Disponibles
```bash
npm start          # Iniciar servidor en producción
npm run dev        # Iniciar servidor con nodemon (requiere instalación)
```

### Variables de Entorno
```bash
PORT=3000          # Puerto del servidor (opcional)
```

### Logs
La aplicación incluye logging completo en:
- Consola del servidor
- Base de datos (tabla system_logs)
- Archivo payments.db (SQLite)

## Licencia

MIT License
