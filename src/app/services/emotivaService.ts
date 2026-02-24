import { supabase } from '../lib/supabase';
import { CreateLabelData, EmotivaLabel, EmotivaStatus, ScanAttempt } from '../types/emotiva';
import CryptoJS from 'crypto-js';

const ENCRYPTION_KEY = import.meta.env.VITE_EMOTIVA_ENCRYPTION_KEY || 'default-key-change-in-production';

// Generar token único de 8 caracteres
export function generateToken(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // Sin I, O, 0, 1 para evitar confusión
  let token = '';
  for (let i = 0; i < 8; i++) {
    token += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return token;
}

// Hashear número de teléfono
export function hashPhone(phone: string): string {
  return CryptoJS.SHA256(phone).toString();
}

// Encriptar mensaje
export function encryptMessage(message: string): string {
  return CryptoJS.AES.encrypt(message, ENCRYPTION_KEY).toString();
}

// Desencriptar mensaje
export function decryptMessage(encryptedMessage: string): string {
  try {
    const bytes = CryptoJS.AES.decrypt(encryptedMessage, ENCRYPTION_KEY);
    return bytes.toString(CryptoJS.enc.Utf8);
  } catch (error) {
    console.error('Error decrypting message:', error);
    return '';
  }
}

// Verificar si un teléfono coincide con el hash
export function verifyPhone(phone: string, hash: string): boolean {
  return hashPhone(phone) === hash;
}

// Crear nueva etiqueta
export async function createLabel(data: CreateLabelData): Promise<{ token: string; label: EmotivaLabel }> {
  if (!supabase) {
    throw new Error('Supabase no está inicializado');
  }

  const token = generateToken();
  
  // Verificar que el token sea único
  const { data: existing } = await supabase
    .from('emotiva_labels')
    .select('token')
    .eq('token', token)
    .single();
  
  if (existing) {
    // Si existe, generar uno nuevo (recursivo)
    return createLabel(data);
  }

  // Usar message (columna que existe según migración 004)
  // message_encrypted no existe en la tabla actual, así que no lo incluimos
  const recipientPhoneHash = data.recipient_phone ? hashPhone(data.recipient_phone) : null;

  const labelData: any = {
    token,
    sender_name: data.sender_name_override || 'Alguien',
    recipient_name: data.recipient_name,
    recipient_phone_hash: recipientPhoneHash,
    message: data.message, // Usar message (columna que existe)
    tier: data.tier,
    status: 'in_transit' as EmotivaStatus,
    city: null,
    scan_attempts: [] as ScanAttempt[],
    sender_email: data.sender_email || null,
  };

  if (!supabase) {
    throw new Error('Supabase no está inicializado');
  }

  const { data: label, error } = await supabase
    .from('emotiva_labels')
    .insert(labelData)
    .select()
    .single();

  if (error) {
    console.error('Error insertando etiqueta Emotiva:', error);
    console.error('Error details:', {
      message: error.message,
      code: error.code,
      details: error.details,
      hint: error.hint,
      fullError: JSON.stringify(error, null, 2)
    });
    throw new Error(`Error al crear etiqueta Emotiva: ${error.message || JSON.stringify(error)}`);
  }

  if (!label) {
    console.error('No se recibió la etiqueta después del insert');
    throw new Error('No se pudo crear la etiqueta Emotiva. No se recibió respuesta del servidor.');
  }

  return { token, label: label as EmotivaLabel };
}

// Actualizar estado de la etiqueta
export async function updateStatus(
  token: string,
  status: EmotivaStatus,
  additionalData?: {
    city?: string;
    delivered_at?: string;
    opened_at?: string;
  }
): Promise<void> {
  const updateData: any = { status };

  if (additionalData?.city) {
    updateData.city = additionalData.city;
  }
  if (additionalData?.delivered_at) {
    updateData.delivered_at = additionalData.delivered_at;
  }
  if (additionalData?.opened_at) {
    updateData.opened_at = additionalData.opened_at;
  }

  if (!supabase) {
    throw new Error('Supabase no está inicializado');
  }

  const { error } = await supabase
    .from('emotiva_labels')
    .update(updateData)
    .eq('token', token);

  if (error) {
    throw new Error(`Error updating status: ${error.message}`);
  }
}

// Registrar intento de escaneo
export async function recordScanAttempt(
  token: string,
  attemptData: {
    city?: string;
    ip?: string;
    user_agent?: string;
    verified?: boolean;
    phone_number?: string;
  }
): Promise<void> {
  if (!supabase) {
    throw new Error('Supabase no está inicializado');
  }

  const { data: label } = await supabase
    .from('emotiva_labels')
    .select('scan_attempts')
    .eq('token', token)
    .single();

  if (!label) {
    throw new Error('Label not found');
  }

  const attempts: ScanAttempt[] = label.scan_attempts || [];
  const newAttempt: ScanAttempt = {
    timestamp: new Date().toISOString(),
    city: attemptData.city || null,
    ip: attemptData.ip,
    user_agent: attemptData.user_agent,
    verified: attemptData.verified || false,
    phone_number: attemptData.phone_number,
  };

  attempts.push(newAttempt);

  if (!supabase) {
    throw new Error('Supabase no está inicializado');
  }

  const { error } = await supabase
    .from('emotiva_labels')
    .update({ scan_attempts: attempts })
    .eq('token', token);

  if (error) {
    throw new Error(`Error recording scan attempt: ${error.message}`);
  }
}

// Obtener etiqueta por token
export async function getLabelByToken(token: string): Promise<EmotivaLabel | null> {
  if (!supabase) {
    throw new Error('Supabase no está inicializado');
  }

  const { data, error } = await supabase
    .from('emotiva_labels')
    .select('*')
    .eq('token', token)
    .single();

  if (error || !data) {
    return null;
  }

  return data as EmotivaLabel;
}

// Notificar al remitente (esto se llamaría desde el backend/Supabase Edge Function)
export async function notifySender(
  token: string,
  event: 'delivered' | 'opened' | 'wrong_attempt' | 'thank_you',
  data?: {
    city?: string;
    recipient_name?: string;
    time?: string;
  }
): Promise<void> {
  // Esta función debería llamar a una API backend o Supabase Edge Function
  // que envíe el email usando Resend
  // Por ahora, solo registramos el evento
  console.log(`Notification event: ${event} for token ${token}`, data);
  
  // En producción, esto haría una llamada a tu backend:
  // await fetch('/api/emotiva/notify', {
  //   method: 'POST',
  //   body: JSON.stringify({ token, event, data })
  // });
}

// Generar código SMS (simulado - en producción usar servicio real)
export function generateSMSCode(): string {
  return Math.floor(1000 + Math.random() * 9000).toString();
}

// Verificar código SMS (simulado - en producción verificar con servicio real)
export async function verifySMSCode(_phone: string, code: string): Promise<boolean> {
  // En producción, esto verificaría con Twilio, AWS SNS, etc.
  // Por ahora, simulamos que siempre funciona si el código tiene 4 dígitos
  return code.length === 4 && /^\d{4}$/.test(code);
}
