# Sistema Emotiva QR

Sistema completo para crear etiquetas con mensajes privados para envíos físicos.

## Características

- **Creación de etiquetas**: Formulario completo con preview en tiempo real
- **Tres planes**: Basic ($0.50), Plus ($1.00), Premium ($2.50)
- **Verificación de teléfono**: Para planes Plus y Premium
- **Mensajes encriptados**: Los mensajes se almacenan encriptados en la base de datos
- **Página pública de escaneo**: Flujo completo según estado y tier
- **Generación de PDF**: Etiquetas A6 listas para imprimir
- **Notificaciones**: Sistema de notificaciones al remitente (requiere backend)

## Estructura del Proyecto

```
src/app/
  components/emotiva/
    LabelCreator.tsx          # Formulario de creación de etiquetas
  services/
    emotivaService.ts         # Servicio principal con todas las funciones
  pages/
    MensajePublico.tsx        # Página pública de escaneo (/m/:token)
  types/
    emotiva.ts                # Tipos TypeScript
  lib/
    supabase.ts              # Cliente de Supabase
  views/
    EmotivaView.tsx          # Vista que contiene LabelCreator
```

## Configuración

### Variables de Entorno

Crea un archivo `.env` en la raíz del proyecto:

```env
VITE_SUPABASE_URL=tu_url_de_supabase
VITE_SUPABASE_ANON_KEY=tu_anon_key_de_supabase
VITE_EMOTIVA_ENCRYPTION_KEY=tu_clave_de_encriptacion_segura
```

### Base de Datos

Ejecuta la migración de Supabase:

```sql
-- Ver archivo: supabase/migrations/001_create_emotiva_labels.sql
```

La migración crea:
- Tabla `emotiva_labels` con todos los campos necesarios
- Índices para optimizar consultas
- Políticas RLS (Row Level Security)

## Flujo de Uso

### 1. Crear Etiqueta

1. Navegar a `/emotiva` en la plataforma
2. Completar el formulario:
   - Nombre del destinatario (requerido)
   - Teléfono (opcional, habilita Plus/Premium)
   - Mensaje privado (requerido, máx. 300 caracteres)
   - Nombre del remitente (opcional)
   - Email para notificaciones (opcional)
   - Seleccionar plan
3. Hacer clic en "Generar etiqueta"
4. Descargar el PDF generado

### 2. Escanear QR

El destinatario escanea el QR y accede a `/m/:token`

**Flujo según estado:**

- **in_transit**: Muestra "Este paquete está en camino"
- **delivered + basic**: 
  1. Pantalla de disuasión
  2. Preparación
  3. Mensaje (se marca como abierto automáticamente)
- **delivered + plus/premium**:
  1. Pantalla de disuasión
  2. Verificación de teléfono (SMS)
  3. Preparación
  4. Mensaje
- **opened**: "Este mensaje ya fue leído"

## Seguridad

- **Mensajes encriptados**: Usa AES-256 con clave configurable
- **Teléfonos hasheados**: SHA-256 para verificación
- **Tokens únicos**: 8 caracteres alfanuméricos
- **Un solo uso**: Los mensajes solo se pueden leer una vez

## Notificaciones

El sistema está preparado para enviar notificaciones por email al remitente:

- 📦 **delivered**: "Tu paquete llegó a [ciudad]"
- 💌 **opened**: "[Nombre] leyó tu mensaje en [ciudad] a las [hora]"
- ⚠️ **wrong_attempt**: "Alguien intentó leer el mensaje de [Nombre] en [ciudad]"
- 💬 **thank_you**: "[Nombre] te mandó un agradecimiento"

**Nota**: Las notificaciones requieren configuración de backend (Supabase Edge Function o API) con Resend o servicio similar.

## Desarrollo

### Próximos pasos

1. **Backend para notificaciones**: Implementar Supabase Edge Function o API route
2. **Servicio SMS real**: Integrar Twilio, AWS SNS, o similar
3. **Geolocalización**: Obtener ciudad automáticamente en scan attempts
4. **Dashboard de etiquetas**: Ver todas las etiquetas creadas y su estado
5. **Estadísticas**: Métricas de uso, conversión, etc.

## Tecnologías Utilizadas

- React + TypeScript
- Supabase (base de datos)
- jsPDF (generación de PDFs)
- qrcode / qrcode.react (códigos QR)
- crypto-js (encriptación)
- Tailwind CSS (estilos)
- React Router (navegación)
