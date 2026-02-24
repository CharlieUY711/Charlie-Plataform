-- Módulo de Logística - Tablas principales
-- Esta migración crea las tablas base para el sistema de logística

CREATE TABLE couriers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  logo_url TEXT,
  phone TEXT,
  email TEXT,
  cities TEXT[],
  credits INTEGER DEFAULT 5,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE shipments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tracking_code TEXT UNIQUE NOT NULL,
  status TEXT DEFAULT 'recibido',
  sender_name TEXT,
  sender_phone TEXT,
  recipient_name TEXT NOT NULL,
  recipient_address TEXT NOT NULL,
  recipient_phone TEXT,
  recipient_city TEXT,
  content TEXT,
  weight DECIMAL,
  courier_id UUID REFERENCES couriers(id),
  courier_name TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  estimated_delivery DATE,
  delivered_at TIMESTAMPTZ,
  delivery_lat DECIMAL,
  delivery_lng DECIMAL,
  delivery_photo TEXT,
  has_emotiva BOOLEAN DEFAULT FALSE,
  emotiva_token TEXT,
  notes TEXT
);

CREATE TABLE credit_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  courier_id UUID REFERENCES couriers(id),
  type TEXT NOT NULL,
  amount INTEGER NOT NULL,
  description TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  balance_after INTEGER NOT NULL
);

-- Índices para performance
CREATE INDEX idx_shipments_courier_id ON shipments(courier_id);
CREATE INDEX idx_shipments_tracking_code ON shipments(tracking_code);
CREATE INDEX idx_shipments_status ON shipments(status);
CREATE INDEX idx_credit_transactions_courier_id ON credit_transactions(courier_id);

-- Habilitar RLS
ALTER TABLE shipments ENABLE ROW LEVEL SECURITY;
ALTER TABLE couriers ENABLE ROW LEVEL SECURITY;
ALTER TABLE credit_transactions ENABLE ROW LEVEL SECURITY;

-- Política para permitir lectura pública de shipments por tracking_code
-- (sin autenticación necesaria para tracking público)
CREATE POLICY "Public tracking code lookup" ON shipments
  FOR SELECT
  USING (true);
