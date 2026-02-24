-- Actualizar tabla emotiva_labels para soportar integración con shipments
-- Agregar columnas faltantes si no existen

-- Agregar shipment_id si no existe
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'emotiva_labels' AND column_name = 'shipment_id'
  ) THEN
    ALTER TABLE emotiva_labels ADD COLUMN shipment_id UUID REFERENCES shipments(id);
  END IF;
END $$;

-- Agregar message si no existe (en lugar de solo message_encrypted)
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'emotiva_labels' AND column_name = 'message'
  ) THEN
    ALTER TABLE emotiva_labels ADD COLUMN message TEXT;
  END IF;
END $$;

-- Agregar recipient_phone si no existe (en lugar de solo recipient_phone_hash)
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'emotiva_labels' AND column_name = 'recipient_phone'
  ) THEN
    ALTER TABLE emotiva_labels ADD COLUMN recipient_phone TEXT;
  END IF;
END $$;

-- Cambiar token de VARCHAR(8) a TEXT si es necesario
-- (La migración original usa VARCHAR(8), pero el usuario especificó TEXT)
-- Si la columna es VARCHAR(8), la dejamos así por compatibilidad
-- Si necesitas TEXT, puedes ejecutar: ALTER TABLE emotiva_labels ALTER COLUMN token TYPE TEXT;

-- Asegurar que tier tenga valor por defecto 'basic'
ALTER TABLE emotiva_labels ALTER COLUMN tier SET DEFAULT 'basic';

-- Asegurar que status tenga valor por defecto 'in_transit'
ALTER TABLE emotiva_labels ALTER COLUMN status SET DEFAULT 'in_transit';

-- Deshabilitar RLS como se especificó
ALTER TABLE emotiva_labels DISABLE ROW LEVEL SECURITY;

-- Crear índice en shipment_id para búsquedas rápidas
CREATE INDEX IF NOT EXISTS idx_emotiva_labels_shipment_id ON emotiva_labels(shipment_id);
