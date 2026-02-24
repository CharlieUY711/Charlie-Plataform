// Tipos para el módulo de Logística

export type ShipmentStatus = 'recibido' | 'en_camino' | 'entregado' | 'con_problema';

export interface Courier {
  id: string;
  name: string;
  logo_url?: string;
  phone?: string;
  email?: string;
  cities?: string[];
  credits: number;
  created_at: string;
  // Legacy fields for backward compatibility (not in actual table)
  tenant_id?: string;
  updated_at?: string;
  onboarding_completed?: boolean;
  credits_balance?: number;
}

export interface CourierZone {
  id: string;
  courier_id: string;
  city: string;
  neighborhood?: string;
  created_at: string;
}

export interface Shipment {
  id: string;
  trackingCode: string;
  status: ShipmentStatus;
  
  // Remitente
  senderName?: string;
  senderPhone?: string;
  senderEmail?: string;
  
  // Destinatario
  recipientName: string;
  recipientAddress: string;
  recipientPhone: string;
  recipientCity?: string;
  content?: string;
  weight?: number;
  
  // Courier
  courierId: string;
  courierName?: string;
  
  // Fechas
  createdAt: string;
  estimatedDelivery?: string;
  deliveredAt?: string;
  
  // Entrega
  deliveryLat?: number;
  deliveryLng?: number;
  deliveryPhoto?: string;
  
  // Emotiva
  hasEmotiva?: boolean;
  emotivaToken?: string;
  
  // Notas
  notes?: string;
  
  // Campos legacy (para compatibilidad)
  courier_id?: string;
  tracking_code?: string;
  sender_name?: string;
  sender_phone?: string;
  sender_email?: string;
  recipient_name?: string;
  recipient_address?: string;
  recipient_phone?: string;
  recipient_content?: string;
  emotiva_enabled?: boolean;
  emotiva_message?: string;
  emotiva_qr_url?: string;
  delivery_timestamp?: string;
  delivery_latitude?: number;
  delivery_longitude?: number;
  delivery_photo_url?: string;
  delivery_receipt_url?: string;
  remito_image_url?: string;
  ocr_raw_data?: string;
  ocr_confidence?: number;
  created_at?: string;
  updated_at?: string;
  status_history?: StatusHistoryEntry[];
}

export interface StatusHistoryEntry {
  status: ShipmentStatus;
  timestamp: string;
  updated_by?: string;
}

export interface DeliveryConfirmation {
  id: string;
  shipment_id: string;
  timestamp: string;
  latitude?: number;
  longitude?: number;
  photo_url?: string;
  receipt_pdf_url?: string;
  notification_sent: boolean;
  notification_method?: 'whatsapp' | 'email' | 'both';
}

export interface CreditTransaction {
  id: string;
  type: 'purchase' | 'deduction' | 'bonus' | 'refund';
  amount: number;
  description?: string;
  createdAt: string;
  balance: number;
  
  // Campos legacy (para compatibilidad)
  courier_id?: string;
  shipment_id?: string;
  payment_provider?: 'stripe' | 'mercadopago';
  payment_intent_id?: string;
  status?: 'pending' | 'completed' | 'failed';
  created_at?: string;
}

export interface CreditPack {
  id: string;
  credits: number;
  price_usd: number;
  active: boolean;
  created_at: string;
}

export interface OCRExtraction {
  recipient_name?: string;
  recipient_address?: string;
  recipient_phone?: string;
  recipient_content?: string;
  confidence: number;
  raw_data: any;
}

export interface CourierDashboard {
  shipments_today: number;
  shipments_week: number;
  shipments_month: number;
  delivery_success_rate: number;
  average_delivery_time_hours: number;
  top_clients: Array<{
    sender_name: string;
    count: number;
  }>;
  revenue_summary?: {
    total_revenue: number;
    this_month: number;
  };
}

export interface OnboardingStep {
  step: number;
  title: string;
  description: string;
  completed: boolean;
}
