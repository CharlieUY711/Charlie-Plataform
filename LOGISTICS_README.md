# Módulo de Logística - Charlie Platform

## Descripción

El módulo de Logística es el producto core monetizable de Charlie Platform. Permite a couriers independientes (fleteros) gestionar sus envíos de manera digital, sin necesidad de infraestructura previa.

**Modelo de negocio:** $1 USD por envío procesado (1 crédito = 1 envío)

## Características Principales

### 1. Intake de Envíos con OCR
- Subida de foto o PDF del remito en papel
- Extracción automática de datos mediante OCR:
  - Nombre del destinatario
  - Dirección
  - Teléfono
  - Contenido del envío
- Confirmación y edición manual de datos extraídos
- Creación de envío en un clic
- Sin necesidad de tipeo manual

### 2. Gestión de Envíos
- Lista de todos los envíos activos con estado
- Flujo de estados: `recibido` → `en_camino` → `entregado` → `con_problema`
- Actualización de estado con un toque desde móvil
- Actualización masiva de estado para completar rutas

### 3. Página Pública de Tracking
- Ruta: `/seguimiento/:trackingCode`
- Acceso público sin login
- Muestra:
  - Estado actual del envío
  - Timeline de estados
  - Tiempo estimado de entrega
- Branding personalizado con nombre y logo del courier (no de Charlie)

### 4. Confirmación de Entrega
Al cambiar estado a "entregado":
- Registro automático de timestamp y coordenadas GPS
- Foto opcional de la entrega
- Generación de comprobante PDF
- Notificación instantánea al remitente vía WhatsApp o email

### 5. Dashboard del Courier
Métricas en tiempo real:
- Envíos del día, semana y mes
- Tasa de éxito de entregas
- Tiempo promedio de entrega por zona
- Top clientes por volumen
- Resumen de ingresos (si aplica)

### 6. Sistema de Créditos y Facturación
- Balance actual de créditos visible
- Cada envío procesado deduce 1 crédito
- Alerta de bajo balance cuando quedan 10 créditos
- Compra de créditos con packs:
  - 1000 créditos → $500 USD
  - 800 créditos → $440 USD
  - 500 créditos → $325 USD
  - 300 créditos → $225 USD
  - 100 créditos → $95 USD
  - 1 crédito → $1 USD
- Integración de pagos: Stripe o MercadoPago
- Historial completo de transacciones

### 7. Flujo de Onboarding (5 minutos máximo)
1. **Paso 1:** Nombre del courier + subida de logo
2. **Paso 2:** Zonas de cobertura (ciudades/barrios que atienden)
3. **Paso 3:** Carga del primer envío (guiado, con demo de OCR)
4. **Paso 4:** Bienvenida — 5 créditos gratis agregados automáticamente

### 8. Integración con Emotiva (Opcional)
- Toggle al crear envío: "Agregar mensaje emotivo"
- Si está activo:
  - Campo de mensaje aparece
  - Deduce 1 crédito adicional (total: 2 créditos)
  - QR generado e incluido en la etiqueta del envío

### 9. Generación de Etiquetas
- PDF listo para imprimir en tamaño A6
- Contenido:
  - Logo y nombre del courier
  - Nombre y dirección del destinatario (grande y legible)
  - QR de tracking
  - Código de seguimiento
  - Si Emotiva está activo: segundo QR más pequeño con texto "[Nombre], tenemos un mensaje para vos"

## Diseño Mobile-First

Todos los componentes están diseñados para funcionar perfectamente en dispositivos móviles, ya que los fleteros trabajan principalmente desde sus teléfonos.

## Estructura de Archivos

```
src/app/
├── components/logistics/
│   ├── ShipmentIntake.tsx          # Componente de carga de envíos con OCR
│   ├── ShipmentList.tsx            # Lista y gestión de envíos
│   ├── CourierDashboard.tsx        # Dashboard con métricas
│   ├── CreditsManager.tsx          # Gestión de créditos y compras
│   ├── DeliveryConfirmation.tsx    # Confirmación de entrega con GPS
│   └── OnboardingFlow.tsx         # Flujo de onboarding
├── services/
│   ├── logisticsService.ts        # Servicios principales de logística
│   └── labelGenerator.ts          # Generación de etiquetas PDF
├── types/
│   └── logistics.ts               # Tipos TypeScript
├── views/
│   ├── LogisticsView.tsx          # Vista principal del módulo
│   └── LogisticsOnboardingView.tsx # Vista de onboarding
└── pages/
    └── TrackingPage.tsx           # Página pública de tracking

supabase/migrations/
└── 002_create_logistics_tables.sql # Migración de base de datos
```

## Base de Datos

### Tablas Principales

- **couriers**: Información de los couriers
- **courier_zones**: Zonas de cobertura
- **shipments**: Envíos
- **delivery_confirmations**: Confirmaciones de entrega
- **credit_transactions**: Transacciones de créditos
- **credit_packs**: Packs de créditos disponibles

### Funciones y Triggers

- `generate_tracking_code()`: Genera código único de seguimiento
- `deduct_shipment_credit()`: Deduce créditos al crear envío
- `update_shipment_status_history()`: Actualiza historial de estados
- `increment_courier_credits()`: Incrementa créditos del courier

## Configuración de Storage

Necesitas crear los siguientes buckets en Supabase Storage:

1. **remitos**: Para almacenar imágenes/PDFs de remitos
2. **courier-logos**: Para logos de couriers
3. **delivery-photos**: Para fotos de confirmación de entrega

## Integraciones Pendientes

### OCR
Actualmente el OCR está simulado. Para producción, integrar con:
- Tesseract.js (cliente)
- Google Cloud Vision API
- AWS Textract
- Azure Computer Vision

### Pagos
Integrar con:
- Stripe (para pagos internacionales)
- MercadoPago (para América Latina)

### Notificaciones
Implementar notificaciones reales:
- WhatsApp Business API
- Email (Resend, SendGrid, etc.)

## Uso

### Acceso al Módulo

1. **Onboarding inicial:**
   ```
   /logistics/:tenantId/onboarding
   ```

2. **Vista principal:**
   ```
   /logistics/:tenantId
   ```

3. **Tracking público:**
   ```
   /seguimiento/:trackingCode
   ```

### Crear un Envío

1. Ir a la pestaña "Nuevo Envío"
2. Subir foto o PDF del remito
3. Revisar datos extraídos por OCR
4. Corregir si es necesario
5. (Opcional) Activar Emotiva y agregar mensaje
6. Crear envío
7. La etiqueta PDF se descarga automáticamente

### Actualizar Estado

- Desde la lista de envíos, usar botones de acción rápida
- O seleccionar múltiples envíos y actualizar en lote

### Confirmar Entrega

- Al marcar como "entregado", se abre modal de confirmación
- Obtener ubicación GPS
- (Opcional) Tomar foto
- Seleccionar método de notificación
- Confirmar

## Próximos Pasos

- [ ] Integrar OCR real
- [ ] Integrar pagos (Stripe/MercadoPago)
- [ ] Implementar notificaciones (WhatsApp/Email)
- [ ] Agregar analytics avanzados
- [ ] Optimización de rutas
- [ ] Integración con mapas (Google Maps, Mapbox)
- [ ] App móvil nativa (React Native)

## Notas

- El módulo está diseñado para ser multi-tenant
- Cada instancia tiene su propio `tenant_id`
- Los créditos se deducen automáticamente al crear envíos
- Las etiquetas se generan automáticamente al crear envíos
- El tracking es público y no requiere autenticación
