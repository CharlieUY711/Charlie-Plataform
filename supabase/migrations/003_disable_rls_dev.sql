-- Deshabilitar RLS para desarrollo
-- Esto permite inserts/updates sin autenticación durante el desarrollo
-- IMPORTANTE: Re-habilitar RLS en producción con políticas adecuadas

ALTER TABLE couriers DISABLE ROW LEVEL SECURITY;
ALTER TABLE shipments DISABLE ROW LEVEL SECURITY;
ALTER TABLE credit_transactions DISABLE ROW LEVEL SECURITY;
