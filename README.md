# Charlie Platform

## Visión
Plataforma SaaS para desplegar y gestionar productos digitales independientes.
No es un padre de ODDY — son hermanos. ODDY es el laboratorio real,
Platform es la arquitectura limpia donde los módulos probados se portan.

## Productos
- **eCommerce Builder** — constructor de tiendas (módulos portados desde ODDY)
- **Emotiva** — producto independiente de entrega emocional con QR dinámico

## Emotiva — concepto core
QR con dos vidas:
- En tránsito: muestra datos de seguimiento, nada más
- Al entregarse: se transforma en mensaje privado solo para el receptor correcto
- Verificación por teléfono del receptor
- Mensaje de una sola lectura, luego desaparece
- El remitente sabe quién, cuándo y dónde abrió el paquete

Tiers de precio:
- Basic $0.50 — sin verificación de teléfono
- Plus $1.00 — verificación por SMS
- Premium $2.50 — verificación + mensaje editable en tránsito + agradecimiento

## Decisiones de arquitectura
- Multi-tenant: instancias separadas por cliente
- Cada instancia = su propio proyecto Supabase + su propio deploy
- ODDY se conecta como primera instancia vía API de métricas
- tenant_id se agrega a todas las tablas al migrar módulos desde ODDY

## Registro de módulos
Módulos listos para portar desde ODDY cuando estén estables:
- [ ] Logística
- [ ] CRM
- [ ] ERP
- [ ] Marketing
- [ ] Emotiva
- [ ] Integraciones
- [ ] Checklist & Roadmap

## Relación con ODDY
- ODDY no es hijo de Platform, son hermanos
- ODDY va a producción primero, estable y limpio
- Platform recibe módulos maduros, no experimenta
- Conexión: ODDY expone /api/platform/metrics, Platform lo consume

## Estado actual
ODDY en camino a producción v1.
Platform esperando módulos estables para portar.
Emotiva: diseño completo, pendiente de desarrollo.

## Stack
React + Vite + TypeScript + Tailwind + Supabase
