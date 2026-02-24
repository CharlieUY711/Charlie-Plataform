import { Loader } from '@googlemaps/js-api-loader';

let mapsLoader: Loader | null = null;
let mapsInitialized = false;

/**
 * Inicializa el loader de Google Maps con la API key
 */
export async function initMaps(): Promise<void> {
  const apiKey = import.meta.env.VITE_GOOGLE_MAPS_KEY;
  
  if (!apiKey) {
    throw new Error('VITE_GOOGLE_MAPS_KEY no está configurada en las variables de entorno');
  }

  if (mapsInitialized && mapsLoader) {
    return;
  }

  mapsLoader = new Loader({
    apiKey,
    version: 'weekly',
    libraries: ['places'],
  });

  try {
    // @ts-ignore - Loader.load() existe en runtime aunque esté deprecated
    await mapsLoader.load();
    mapsInitialized = true;
  } catch (error) {
    console.error('Error inicializando Google Maps:', error);
    throw error;
  }
}

/**
 * Llama a la API de Cloud Vision para extraer texto de una imagen en base64
 * @param imageBase64 - Imagen en formato base64 (sin el prefijo data:image/...)
 * @returns Texto extraído de la imagen
 */
export async function callVisionOCR(imageBase64: string): Promise<string> {
  const apiKey = import.meta.env.VITE_GOOGLE_VISION_KEY || import.meta.env.VITE_GOOGLE_MAPS_KEY;
  
  if (!apiKey) {
    throw new Error('VITE_GOOGLE_VISION_KEY o VITE_GOOGLE_MAPS_KEY no está configurada');
  }

  // Remover el prefijo data:image/... si existe
  const base64Data = imageBase64.includes(',') 
    ? imageBase64.split(',')[1] 
    : imageBase64;

  try {
    const response = await fetch(
      `https://vision.googleapis.com/v1/images:annotate?key=${apiKey}`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          requests: [
            {
              image: {
                content: base64Data,
              },
              features: [
                {
                  type: 'TEXT_DETECTION',
                  maxResults: 1,
                },
              ],
            },
          ],
        }),
      }
    );

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(
        errorData.error?.message || 
        `Error en Vision API: ${response.status} ${response.statusText}`
      );
    }

    const data = await response.json();
    
    if (data.responses && data.responses[0] && data.responses[0].fullTextAnnotation) {
      return data.responses[0].fullTextAnnotation.text || '';
    }

    return '';
  } catch (error) {
    console.error('Error llamando a Vision OCR:', error);
    throw error;
  }
}

/**
 * Parsea el texto extraído por OCR para extraer campos estructurados
 * @param ocrText - Texto completo extraído por OCR
 * @returns Objeto con campos extraídos (name, address, phone, city)
 */
export function parseOCRText(ocrText: string): {
  name?: string;
  address?: string;
  phone?: string;
  city?: string;
} {
  const result: {
    name?: string;
    address?: string;
    phone?: string;
    city?: string;
  } = {};

  // Patrones comunes para extraer información
  const lines = ocrText.split('\n').map(line => line.trim()).filter(line => line.length > 0);

  // Buscar teléfono (patrones comunes: +54, 11, números con guiones)
  const phonePattern = /(\+?\d{1,4}[\s-]?)?\(?\d{1,4}\)?[\s-]?\d{1,4}[\s-]?\d{1,9}/;
  for (const line of lines) {
    const phoneMatch = line.match(phonePattern);
    if (phoneMatch && !result.phone) {
      result.phone = phoneMatch[0].trim();
      break;
    }
  }

  // Buscar ciudad (generalmente aparece después de dirección o al final)
  // Patrones comunes: "Buenos Aires", "Córdoba", "Rosario", etc.
  const commonCities = [
    'Buenos Aires', 'Córdoba', 'Rosario', 'Mendoza', 'Tucumán',
    'La Plata', 'Mar del Plata', 'Salta', 'Santa Fe', 'San Juan',
    'Resistencia', 'Neuquén', 'Santiago del Estero', 'Corrientes',
    'Bahía Blanca', 'Posadas', 'Paraná', 'San Salvador de Jujuy',
    'Formosa', 'San Luis', 'La Rioja', 'Catamarca', 'Río Cuarto',
    'Comodoro Rivadavia', 'San Rafael', 'Tandil', 'Villa María'
  ];
  
  for (const line of lines) {
    for (const city of commonCities) {
      if (line.toLowerCase().includes(city.toLowerCase()) && !result.city) {
        result.city = city;
        break;
      }
    }
    if (result.city) break;
  }

  // Buscar dirección (líneas que contienen números y palabras como "Av", "Calle", "Calle", etc.)
  const addressPattern = /(Av\.?|Avenida|Calle|C\.|Pasaje|Pje\.?|Boulevard|Blvd\.?)\s+[A-ZÁÉÍÓÚÑa-záéíóúñ\s]+[\d]+/i;
  for (const line of lines) {
    const addressMatch = line.match(addressPattern);
    if (addressMatch && !result.address) {
      result.address = addressMatch[0].trim();
      break;
    }
  }

  // Si no encontramos dirección con patrón, buscar líneas con números
  if (!result.address) {
    for (const line of lines) {
      if (/\d/.test(line) && line.length > 10 && !result.address) {
        result.address = line;
        break;
      }
    }
  }

  // Buscar nombre (generalmente la primera línea con texto significativo que no es dirección ni teléfono)
  for (const line of lines) {
    if (
      line.length > 3 &&
      !phonePattern.test(line) &&
      !addressPattern.test(line) &&
      !/\d{4,}/.test(line) && // No líneas con muchos números
      !result.name
    ) {
      result.name = line;
      break;
    }
  }

  return result;
}
