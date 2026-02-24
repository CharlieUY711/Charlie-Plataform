export type EmotivaTier = 'basic' | 'plus' | 'premium';

export type EmotivaStatus = 'in_transit' | 'delivered' | 'opened' | 'expired';

export interface EmotivaLabel {
  id: string;
  token: string;
  sender_name: string;
  recipient_name: string;
  recipient_phone_hash: string | null;
  recipient_phone?: string | null; // Campo nuevo para logística
  message_encrypted?: string; // Opcional, puede venir de Emotiva standalone
  message?: string; // Campo nuevo para logística (mensaje sin encriptar)
  shipment_id?: string | null; // Campo nuevo para referenciar el envío
  tier: EmotivaTier;
  status: EmotivaStatus;
  created_at: string;
  delivered_at: string | null;
  opened_at: string | null;
  city: string | null;
  scan_attempts: ScanAttempt[] | null;
  sender_email?: string;
}

export interface ScanAttempt {
  timestamp: string;
  city: string | null;
  ip?: string;
  user_agent?: string;
  verified: boolean;
  phone_number?: string;
}

export interface CreateLabelData {
  recipient_name: string;
  recipient_phone?: string;
  message: string;
  sender_name_override?: string;
  tier: EmotivaTier;
  sender_email?: string;
}

export interface LabelPreview {
  recipient_name: string;
  message_preview: string;
  tier: EmotivaTier;
}
