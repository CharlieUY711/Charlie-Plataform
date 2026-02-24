-- Módulo de Logística para Charlie Platform
-- Tablas para gestión de envíos de couriers independientes

-- Tabla de couriers (fleteros)
CREATE TABLE IF NOT EXISTS couriers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL, -- Multi-tenant support
  name TEXT NOT NULL,
  logo_url TEXT,
  phone TEXT,
  email TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  onboarding_completed BOOLEAN DEFAULT FALSE,
  credits_balance INTEGER DEFAULT 0,
  UNIQUE(tenant_id)
);

-- Tabla de zonas de cobertura
CREATE TABLE IF NOT EXISTS courier_zones (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  courier_id UUID NOT NULL REFERENCES couriers(id) ON DELETE CASCADE,
  city TEXT NOT NULL,
  neighborhood TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Tabla de envíos
CREATE TABLE IF NOT EXISTS shipments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  courier_id UUID NOT NULL REFERENCES couriers(id) ON DELETE CASCADE,
  tracking_code TEXT NOT NULL UNIQUE,
  status TEXT NOT NULL DEFAULT 'recibido' CHECK (status IN ('recibido', 'en_camino', 'entregado', 'con_problema')),
  
  -- Datos del remitente
  sender_name TEXT,
  sender_phone TEXT,
  sender_email TEXT,
  
  -- Datos del destinatario (extraídos por OCR)
  recipient_name TEXT NOT NULL,
  recipient_address TEXT NOT NULL,
  recipient_phone TEXT NOT NULL,
  recipient_content TEXT, -- Descripción del contenido
  
  -- OCR data
  ocr_raw_data JSONB, -- Datos crudos del OCR
  ocr_confidence DECIMAL,
  remito_image_url TEXT, -- URL de la imagen/PDF del remito
  
  -- Emotiva integration
  emotiva_enabled BOOLEAN DEFAULT FALSE,
  emotiva_message TEXT,
  emotiva_qr_url TEXT,
  
  -- Delivery confirmation
  delivery_timestamp TIMESTAMPTZ,
  delivery_latitude DECIMAL,
  delivery_longitude DECIMAL,
  delivery_photo_url TEXT,
  delivery_receipt_url TEXT, -- PDF del comprobante
  
  -- Metadata
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  created_by UUID, -- Usuario que creó el envío
  
  -- Timeline de estados
  status_history JSONB DEFAULT '[]'::jsonb
);

-- Tabla de confirmaciones de entrega
CREATE TABLE IF NOT EXISTS delivery_confirmations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  shipment_id UUID NOT NULL REFERENCES shipments(id) ON DELETE CASCADE,
  timestamp TIMESTAMPTZ DEFAULT NOW(),
  latitude DECIMAL,
  longitude DECIMAL,
  photo_url TEXT,
  receipt_pdf_url TEXT,
  notification_sent BOOLEAN DEFAULT FALSE,
  notification_method TEXT CHECK (notification_method IN ('whatsapp', 'email', 'both'))
);

-- Tabla de créditos y transacciones
CREATE TABLE IF NOT EXISTS credit_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  courier_id UUID NOT NULL REFERENCES couriers(id) ON DELETE CASCADE,
  type TEXT NOT NULL CHECK (type IN ('purchase', 'deduction', 'bonus', 'refund')),
  amount INTEGER NOT NULL, -- Cantidad de créditos (positivo para compras/bonus, negativo para deducciones)
  description TEXT,
  shipment_id UUID REFERENCES shipments(id), -- Si es deducción por envío
  payment_provider TEXT CHECK (payment_provider IN ('stripe', 'mercadopago')),
  payment_intent_id TEXT, -- ID del pago en Stripe/MercadoPago
  status TEXT DEFAULT 'completed' CHECK (status IN ('pending', 'completed', 'failed')),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Tabla de packs de créditos (precios)
CREATE TABLE IF NOT EXISTS credit_packs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  credits INTEGER NOT NULL UNIQUE,
  price_usd DECIMAL NOT NULL,
  active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Insertar packs de créditos por defecto
INSERT INTO credit_packs (credits, price_usd) VALUES
  (1000, 500.00),
  (800, 440.00),
  (500, 325.00),
  (300, 225.00),
  (100, 95.00),
  (1, 1.00)
ON CONFLICT (credits) DO NOTHING;

-- Índices para performance
CREATE INDEX IF NOT EXISTS idx_shipments_courier ON shipments(courier_id);
CREATE INDEX IF NOT EXISTS idx_shipments_tracking ON shipments(tracking_code);
CREATE INDEX IF NOT EXISTS idx_shipments_status ON shipments(status);
CREATE INDEX IF NOT EXISTS idx_shipments_created ON shipments(created_at);
CREATE INDEX IF NOT EXISTS idx_zones_courier ON courier_zones(courier_id);
CREATE INDEX IF NOT EXISTS idx_transactions_courier ON credit_transactions(courier_id);
CREATE INDEX IF NOT EXISTS idx_transactions_created ON credit_transactions(created_at);

-- Función para actualizar updated_at automáticamente
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ language 'plpgsql';

-- Triggers para updated_at
CREATE TRIGGER update_couriers_updated_at BEFORE UPDATE ON couriers
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_shipments_updated_at BEFORE UPDATE ON shipments
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Función para generar tracking code único
CREATE OR REPLACE FUNCTION generate_tracking_code()
RETURNS TEXT AS $$
DECLARE
  code TEXT;
  exists_check BOOLEAN;
BEGIN
  LOOP
    -- Genera código de 8 caracteres alfanuméricos
    code := UPPER(SUBSTRING(MD5(RANDOM()::TEXT || NOW()::TEXT) FROM 1 FOR 8));
    
    -- Verifica si ya existe
    SELECT EXISTS(SELECT 1 FROM shipments WHERE tracking_code = code) INTO exists_check;
    
    EXIT WHEN NOT exists_check;
  END LOOP;
  
  RETURN code;
END;
$$ LANGUAGE plpgsql;

-- Función para deducir crédito al crear envío
CREATE OR REPLACE FUNCTION deduct_shipment_credit()
RETURNS TRIGGER AS $$
DECLARE
  credits_needed INTEGER := 1;
  current_balance INTEGER;
BEGIN
  -- Si tiene Emotiva, necesita 2 créditos
  IF NEW.emotiva_enabled THEN
    credits_needed := 2;
  END IF;
  
  -- Verifica balance
  SELECT credits_balance INTO current_balance FROM couriers WHERE id = NEW.courier_id;
  
  IF current_balance < credits_needed THEN
    RAISE EXCEPTION 'Insufficient credits. Required: %, Available: %', credits_needed, current_balance;
  END IF;
  
  -- Deduce créditos
  UPDATE couriers 
  SET credits_balance = credits_balance - credits_needed
  WHERE id = NEW.courier_id;
  
  -- Registra transacción
  INSERT INTO credit_transactions (courier_id, type, amount, description, shipment_id)
  VALUES (NEW.courier_id, 'deduction', -credits_needed, 
    CASE 
      WHEN NEW.emotiva_enabled THEN 'Envío con Emotiva'
      ELSE 'Procesamiento de envío'
    END,
    NEW.id
  );
  
  -- Inicializa status_history
  NEW.status_history := jsonb_build_array(
    jsonb_build_object(
      'status', 'recibido',
      'timestamp', NOW(),
      'updated_by', NEW.created_by
    )
  );
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER deduct_credit_on_shipment_create
  BEFORE INSERT ON shipments
  FOR EACH ROW
  EXECUTE FUNCTION deduct_shipment_credit();

-- Función para actualizar status_history cuando cambia el estado
CREATE OR REPLACE FUNCTION update_shipment_status_history()
RETURNS TRIGGER AS $$
BEGIN
  IF OLD.status IS DISTINCT FROM NEW.status THEN
    NEW.status_history := NEW.status_history || jsonb_build_object(
      'status', NEW.status,
      'timestamp', NOW(),
      'updated_by', NEW.created_by
    );
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_status_history
  BEFORE UPDATE ON shipments
  FOR EACH ROW
  EXECUTE FUNCTION update_shipment_status_history();

-- Función para incrementar créditos del courier
CREATE OR REPLACE FUNCTION increment_courier_credits(
  courier_id UUID,
  credits_to_add INTEGER
)
RETURNS VOID AS $$
BEGIN
  UPDATE couriers
  SET credits_balance = credits_balance + credits_to_add
  WHERE id = courier_id;
END;
$$ LANGUAGE plpgsql;
