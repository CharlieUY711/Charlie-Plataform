# Guía de Despliegue en Producción

## Configuración de Variables de Entorno

### Archivo .env (local)
Crea un archivo `.env` en la raíz del proyecto con:

```env
VITE_PUBLIC_URL=https://constructor-chi.vercel.app
```

O copia `.env.example` a `.env` y completa los valores.

### Variables de Entorno en Vercel

Configura las variables de entorno en el proyecto de Vercel `prj_l0QYbv16DSWyzcYU1iZot2dukH61` ejecutando estos comandos:

```bash
# Configurar VITE_PUBLIC_URL
vercel env add VITE_PUBLIC_URL production
# Ingresar: https://constructor-chi.vercel.app

# Configurar otras variables (ingresar los valores cuando se solicite)
vercel env add VITE_SUPABASE_URL production
vercel env add VITE_SUPABASE_ANON_KEY production
vercel env add VITE_GOOGLE_MAPS_KEY production
vercel env add VITE_GOOGLE_VISION_KEY production
```

O usa el script automatizado:
```bash
bash deploy.sh
```

## Despliegue

1. Asegúrate de que todas las variables de entorno estén configuradas en Vercel
2. Ejecuta el despliegue:
   ```bash
   vercel --prod
   ```

## URLs Generadas

Las URLs se generan automáticamente usando `VITE_PUBLIC_URL`:

- **Emotiva**: `https://constructor-chi.vercel.app/m/TOKEN`
- **Tracking**: `https://constructor-chi.vercel.app/t/CODE`

## Archivos Modificados

- `vercel.json` - Configuración de rewrites para SPA
- `src/app/lib/config.ts` - Helper para URLs base
- `src/app/components/logistica/ShipmentForm.tsx` - Usa `getEmotivaUrl()`
- `src/app/services/logisticsService.ts` - Usa variable de entorno
- `src/app/components/emotiva/LabelCreator.tsx` - Usa variable de entorno
- `src/app/services/labelGenerator.ts` - Usa variable de entorno (URL: `/t/CODE`)
