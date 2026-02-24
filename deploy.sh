#!/bin/bash

# Script de despliegue a producción en Vercel
# Ejecutar: bash deploy.sh

echo "🚀 Configurando variables de entorno en Vercel..."

# Configurar VITE_PUBLIC_URL
echo "Configurando VITE_PUBLIC_URL..."
vercel env add VITE_PUBLIC_URL production <<< "https://constructor-chi.vercel.app"

# Configurar otras variables (el usuario debe ingresar los valores)
echo ""
echo "📝 Ahora necesitas ingresar los valores para las siguientes variables:"
echo ""

vercel env add VITE_SUPABASE_URL production
vercel env add VITE_SUPABASE_ANON_KEY production
vercel env add VITE_GOOGLE_MAPS_KEY production
vercel env add VITE_GOOGLE_VISION_KEY production

echo ""
echo "✅ Variables de entorno configuradas"
echo ""
echo "🚀 Desplegando a producción..."
vercel --prod

echo ""
echo "✅ Despliegue completado!"
