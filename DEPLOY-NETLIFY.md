# Despliegue en Netlify - Universal Previsión

## 🚀 Pasos para desplegar en Netlify

### 1. Preparar los archivos
Asegúrate de tener los siguientes archivos en tu carpeta:
- `index-standalone.html` (página principal)
- `admin-standalone.html` (panel de administración)
- `script-standalone.js` (lógica principal)
- `admin-standalone.js` (lógica de administración)
- `logo-universal.png` (logo de la empresa)
- `netlify.toml` (configuración de Netlify)
- `_redirects` (redirecciones)

### 2. Opción A: Drag & Drop (Más fácil)
1. Ve a [netlify.com](https://netlify.com)
2. Crea una cuenta o inicia sesión
3. Haz clic en "Add new site" → "Deploy manually"
4. Arrastra todos los archivos a la zona de arrastre
5. Espera a que se complete el despliegue

### 3. Opción B: Git Integration (Recomendado)
1. Sube tu proyecto a GitHub/GitLab/Bitbucket
2. Ve a Netlify → "Add new site" → "Import an existing project"
3. Conecta tu repositorio
4. Configura:
   - **Build command**: `echo "No build needed"`
   - **Publish directory**: `.`
5. Haz clic en "Deploy site"

### 4. Configuración adicional (Opcional)
En Site settings → Build & deploy:
- **Custom domain**: Configura tu dominio personalizado
- **HTTPS**: Netlify lo habilita automáticamente
- **Branches**: Configura branches de desarrollo

## 📁 Archivos necesarios para Netlify

### Archivos principales:
```
payment-app/
├── index-standalone.html      # Página principal
├── admin-standalone.html      # Panel de administración
├── script-standalone.js       # Lógica principal
├── admin-standalone.js        # Lógica de administración
├── logo-universal.png         # Logo de la empresa
├── netlify.toml              # Configuración de Netlify
└── _redirects                # Redirecciones
```

### Archivos opcionales (no subir):
```
├── server.js                 # No necesario para Netlify
├── package.json              # No necesario para Netlify
├── index.html               # Versión con backend
├── admin.html               # Versión con backend
├── script.js                # Versión con backend
└── payments.db              # Base de datos local
```

## 🔧 Características de la versión Netlify

### ✅ Funcionalidades incluidas:
- ✅ Formulario de pagos completo
- ✅ Validación en tiempo real
- ✅ Registro en localStorage
- ✅ Panel de administración completo
- ✅ Estadísticas en tiempo real
- ✅ Filtros y búsqueda
- ✅ Logs del sistema
- ✅ Redirección a métodos de pago
- ✅ Diseño responsivo
- ✅ Logo de Universal Previsión

### ⚠️ Limitaciones:
- Los datos se guardan localmente en el navegador
- No hay persistencia entre usuarios
- Los datos se pierden si se limpia el cache
- No hay autenticación de usuarios

## 🌐 URLs después del despliegue

Una vez desplegado, tendrás:
- **Página principal**: `https://tu-sitio.netlify.app`
- **Panel admin**: `https://tu-sitio.netlify.app/admin-standalone.html`

## 📱 Uso de la aplicación

### Para los usuarios:
1. Acceden a la URL principal
2. Ingresan documento y nombre
3. Seleccionan método de pago
4. Son redirigidos al sitio oficial

### Para administración:
1. Acceden a `/admin-standalone.html`
2. Ven todos los pagos registrados
3. Pueden actualizar estados
4. Pueden ver estadísticas

## 🔄 Actualizaciones

Para actualizar la aplicación:
1. Modifica los archivos localmente
2. Sube los cambios a Netlify
3. El sitio se actualiza automáticamente

## 🛠️ Troubleshooting

### Problemas comunes:
1. **Error 404**: Verifica que `_redirects` esté presente
2. **Logo no aparece**: Asegúrate que `logo-universal.png` esté en la carpeta
3. **Funciones no trabajan**: Verifica los archivos JavaScript
4. **Estilos incorrectos**: Revisa las clases de Tailwind CSS

### Soporte:
- [Documentación de Netlify](https://docs.netlify.com/)
- [Guía de despliegue estático](https://www.netlify.com/blog/2016/08/30/deploy-static-sites-in-seconds)

## 🎯 Próximos pasos

Opcionalmente puedes:
1. Configurar un dominio personalizado
2. Añadir Google Analytics
3. Implementar una base de datos externa
4. Añadir autenticación de usuarios
5. Configurar formularios de contacto
