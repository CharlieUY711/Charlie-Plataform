import { supabase } from '../lib/supabase';
import type { Shipment, ShipmentStatus } from '../types/logistics';

/**
 * Genera un código de tracking único en formato CHR-XXXXXX
 */
export function generateTrackingCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return `CHR-${code}`;
}

/**
 * Crea una etiqueta Emotiva y la inserta en la tabla emotiva_labels
 * @param data Datos de la etiqueta Emotiva
 * @returns El token generado
 */
export async function createEmotivaLabel(data: {
  shipmentId: string;
  senderName: string;
  recipientName: string;
  recipientPhone?: string;
  message: string;
  tier?: 'basic' | 'plus' | 'premium';
}): Promise<string> {
  // Validar que shipment_id no sea null o undefined
  if (!data.shipmentId) {
    throw new Error('shipment_id es requerido para crear la etiqueta Emotiva');
  }

  // Verificar que supabase esté inicializado antes de usar .from()
  if (!supabase) {
    throw new Error('Supabase client no está inicializado');
  }

  // Generar token único de 8 caracteres
  let token = '';
  let attempts = 0;
  const maxAttempts = 10;

  while (attempts < maxAttempts) {
    token = Math.random().toString(36).substring(2, 10).toUpperCase();
    
    // Verificar que el token sea único
    const { data: existing } = await supabase
      .from('emotiva_labels')
      .select('token')
      .eq('token', token)
      .single();
    
    if (!existing) break;
    
    attempts++;
  }

  if (attempts >= maxAttempts) {
    throw new Error('No se pudo generar un token único después de 10 intentos');
  }

  // Preparar datos para insertar
  const insertData = {
    token,
    shipment_id: data.shipmentId,
    sender_name: data.senderName,
    recipient_name: data.recipientName,
    recipient_phone: data.recipientPhone || null,
    message: data.message,
    tier: data.tier || 'basic',
    status: 'in_transit',
    scan_attempts: [],
  };

  // Log antes del insert para verificar los datos
  console.log('Creating emotiva label with:', insertData);

  // Insertar en emotiva_labels
  const { error, data: insertedData } = await supabase
    .from('emotiva_labels')
    .insert(insertData)
    .select();

  if (error) {
    console.error('Error insertando en emotiva_labels:', error);
    console.error('Error details:', {
      message: error.message,
      code: error.code,
      details: error.details,
      hint: error.hint,
      fullError: JSON.stringify(error, null, 2)
    });
    throw new Error(`Error al insertar etiqueta Emotiva: ${error.message || JSON.stringify(error)}`);
  }

  if (!insertedData || insertedData.length === 0) {
    console.error('No se insertó ningún registro en emotiva_labels');
    throw new Error('No se pudo crear la etiqueta Emotiva. No se insertó ningún registro.');
  }

  // Verificar supabase antes de actualizar
  if (!supabase) {
    throw new Error('Supabase client no está inicializado');
  }

  // Actualizar shipment con el token
  const { error: updateError } = await supabase
    .from('shipments')
    .update({ emotiva_token: token })
    .eq('id', data.shipmentId);

  if (updateError) {
    console.error('Error actualizando shipment con token:', updateError);
    // No lanzamos error aquí, el token ya fue creado
  }

  return token;
}

/**
 * Crea un nuevo envío y deduce 1 crédito mediante transacción
 */
export async function createShipment(data: {
  courierId: string;
  senderName?: string;
  senderPhone?: string;
  recipientName: string;
  recipientAddress: string;
  recipientPhone?: string;
  recipientCity?: string;
  content?: string;
  weight?: number;
  notes?: string;
  hasEmotiva?: boolean;
  emotivaToken?: string;
  emotivaMessage?: string;
  estimatedDelivery?: string;
}): Promise<Shipment | null> {
  // Verificar si Supabase está configurado
  if (!supabase) {
    const errorMsg = 'Supabase no está configurado. Verifica las variables de entorno VITE_SUPABASE_URL y VITE_SUPABASE_ANON_KEY.';
    console.error('createShipment error:', errorMsg);
    throw new Error(errorMsg);
  }

  try {
    // Generar tracking code único
    let trackingCode = generateTrackingCode();
    let attempts = 0;
    while (attempts < 10) {
      const { data: existing } = await supabase
        .from('shipments')
        .select('id')
        .eq('tracking_code', trackingCode)
        .single();
      
      if (!existing) break;
      trackingCode = generateTrackingCode();
      attempts++;
    }

    // Obtener nombre del courier
    const { data: courier } = await supabase
      .from('couriers')
      .select('name')
      .eq('id', data.courierId)
      .single();

    // Obtener balance actual
    const { data: courierData } = await supabase
      .from('couriers')
      .select('credits')
      .eq('id', data.courierId)
      .single();

    if (!courierData || courierData.credits < 1) {
      throw new Error('Créditos insuficientes');
    }

    const creditsNeeded = data.hasEmotiva ? 2 : 1;
    if (courierData.credits < creditsNeeded) {
      throw new Error(`Créditos insuficientes. Se requieren ${creditsNeeded} créditos.`);
    }

    // Validar que si hasEmotiva es true, haya un mensaje
    if (data.hasEmotiva && !data.emotivaMessage) {
      throw new Error('Se requiere un mensaje cuando Emotiva está habilitado');
    }

    // Crear envío primero (sin el token de Emotiva todavía)
    const { data: shipment, error: shipmentError } = await supabase
      .from('shipments')
      .insert({
        tracking_code: trackingCode,
        status: 'recibido',
        sender_name: data.senderName,
        sender_phone: data.senderPhone,
        recipient_name: data.recipientName,
        recipient_address: data.recipientAddress,
        recipient_phone: data.recipientPhone,
        recipient_city: data.recipientCity,
        content: data.content,
        weight: data.weight,
        notes: data.notes,
        courier_id: data.courierId,
        courier_name: courier?.name,
        has_emotiva: data.hasEmotiva || false,
        emotiva_token: null, // Se actualizará después si se crea el token
        estimated_delivery: data.estimatedDelivery,
      })
      .select()
      .single();

    if (shipmentError) {
      console.error('Error creando envío:', shipmentError);
      throw shipmentError;
    }

    // Si Emotiva está habilitado, crear la etiqueta Emotiva
    let emotivaToken = data.emotivaToken || null;
    if (data.hasEmotiva && data.emotivaMessage && shipment) {
      // Verificar que el shipment tenga un ID válido
      if (!shipment.id) {
        console.error('Error: shipment no tiene ID válido', shipment);
        throw new Error('El shipment no tiene un ID válido. No se puede crear la etiqueta Emotiva.');
      }

      console.log('Creando etiqueta Emotiva para shipment ID:', shipment.id);

      try {
        const token = await createEmotivaLabel({
          shipmentId: shipment.id,
          senderName: data.senderName || 'Remitente',
          recipientName: data.recipientName,
          recipientPhone: data.recipientPhone,
          message: data.emotivaMessage,
          tier: 'basic',
        });

        emotivaToken = token;
        // Actualizar el objeto shipment local con el token
        shipment.emotiva_token = token;
      } catch (error: any) {
        console.error('Emotiva error:', error);
        // Si falla la creación del token, revertir el envío creado
        if (supabase && shipment?.id) {
          await supabase.from('shipments').delete().eq('id', shipment.id);
        }
        // Mostrar el error real con todos los detalles
        const errorMessage = error?.message || JSON.stringify(error);
        throw new Error(`Error al crear etiqueta Emotiva: ${errorMessage}`);
      }
    }

    // Actualizar créditos del courier
    const newBalance = courierData.credits - creditsNeeded;
    const { error: updateError } = await supabase
      .from('couriers')
      .update({ credits: newBalance })
      .eq('id', data.courierId);

    if (updateError) {
      console.error('Error actualizando créditos:', updateError);
      // Intentar revertir el envío creado y el token de Emotiva si existe
      if (emotivaToken) {
        await supabase.from('emotiva_labels').delete().eq('token', emotivaToken);
      }
      await supabase.from('shipments').delete().eq('id', shipment.id);
      throw updateError;
    }

    // Registrar transacción de crédito
    await supabase
      .from('credit_transactions')
      .insert({
        courier_id: data.courierId,
        type: 'deduction',
        amount: -creditsNeeded,
        description: data.hasEmotiva ? 'Envío con Emotiva' : 'Procesamiento de envío',
        balance_after: newBalance,
      });

    // Convertir a formato Shipment
    return mapShipmentFromDB(shipment);
  } catch (error: any) {
    console.error('createShipment error:', error);
    console.error('Error details:', {
      message: error?.message,
      code: error?.code,
      details: error?.details,
      hint: error?.hint,
      fullError: JSON.stringify(error, null, 2)
    });
    throw new Error(error?.message || JSON.stringify(error));
  }
}

/**
 * Actualiza el estado de un envío
 * Si el estado es 'entregado', activa el token de Emotiva si existe
 */
export async function updateStatus(
  id: string,
  status: ShipmentStatus,
  deliveryData?: {
    lat?: number;
    lng?: number;
    photo?: string;
  }
): Promise<Shipment | null> {
  if (!supabase) {
    console.error('Supabase no está inicializado');
    return null;
  }

  try {
    const updateData: any = {
      status,
    };

    if (status === 'entregado') {
      updateData.delivered_at = new Date().toISOString();
      if (deliveryData?.lat) updateData.delivery_lat = deliveryData.lat;
      if (deliveryData?.lng) updateData.delivery_lng = deliveryData.lng;
      if (deliveryData?.photo) updateData.delivery_photo = deliveryData.photo;

      // Si tiene Emotiva, el token ya debería estar activo al crearse
      // No necesitamos hacer nada adicional aquí
    }

    const { data, error } = await supabase
      .from('shipments')
      .update(updateData)
      .eq('id', id)
      .select()
      .single();

    if (error) {
      console.error('Error actualizando estado:', error);
      return null;
    }

    return mapShipmentFromDB(data);
  } catch (error) {
    console.error('Error en updateStatus:', error);
    return null;
  }
}

/**
 * Obtiene los envíos de un courier con filtros opcionales
 */
export async function getShipments(
  courierId: string,
  filters?: {
    status?: ShipmentStatus;
    limit?: number;
  }
): Promise<Shipment[]> {
  if (!supabase) {
    console.error('Supabase no está inicializado');
    return [];
  }

  try {
    let query = supabase
      .from('shipments')
      .select('*')
      .eq('courier_id', courierId)
      .order('created_at', { ascending: false });

    if (filters?.status) {
      query = query.eq('status', filters.status);
    }

    if (filters?.limit) {
      query = query.limit(filters.limit);
    }

    const { data, error } = await query;

    if (error) {
      console.error('Error obteniendo envíos:', error);
      return [];
    }

    return (data || []).map(mapShipmentFromDB);
  } catch (error) {
    console.error('Error en getShipments:', error);
    return [];
  }
}

/**
 * Obtiene estadísticas del courier
 */
export async function getStats(courierId: string): Promise<{
  total: number;
  recibido: number;
  en_camino: number;
  entregado: number;
  con_problema: number;
  successRate: number;
} | null> {
  if (!supabase) {
    console.error('Supabase no está inicializado');
    return null;
  }

  try {
    const { data, error } = await supabase
      .from('shipments')
      .select('status')
      .eq('courier_id', courierId);

    if (error) {
      console.error('Error obteniendo estadísticas:', error);
      return null;
    }

    const stats = {
      total: data?.length || 0,
      recibido: 0,
      en_camino: 0,
      entregado: 0,
      con_problema: 0,
      successRate: 0,
    };

    data?.forEach((shipment: any) => {
      const status = shipment.status as ShipmentStatus;
      if (status in stats) {
        stats[status as keyof typeof stats]++;
      }
    });

    // Calcular tasa de éxito (entregados / total)
    if (stats.total > 0) {
      stats.successRate = Math.round((stats.entregado / stats.total) * 100);
    }

    return stats;
  } catch (error) {
    console.error('Error en getStats:', error);
    return null;
  }
}

/**
 * Obtiene el balance actual de créditos del courier
 */
export async function getBalance(courierId: string): Promise<number | null> {
  if (!supabase) {
    console.error('Supabase no está inicializado');
    return null;
  }

  try {
    const { data, error } = await supabase
      .from('couriers')
      .select('credits')
      .eq('id', courierId)
      .single();

    if (error) {
      console.error('Error obteniendo balance:', error);
      return null;
    }

    return data?.credits || 0;
  } catch (error) {
    console.error('Error en getBalance:', error);
    return null;
  }
}

/**
 * Agrega créditos al courier
 */
export async function addCredits(
  courierId: string,
  amount: number,
  description?: string
): Promise<boolean> {
  if (!supabase) {
    console.error('Supabase no está inicializado');
    return false;
  }

  try {
    // Obtener balance actual
    const { data: courier } = await supabase
      .from('couriers')
      .select('credits')
      .eq('id', courierId)
      .single();

    if (!courier) {
      throw new Error('Courier no encontrado');
    }

    const newBalance = courier.credits + amount;

    // Actualizar créditos
    const { error: updateError } = await supabase
      .from('couriers')
      .update({ credits: newBalance })
      .eq('id', courierId);

    if (updateError) {
      console.error('Error actualizando créditos:', updateError);
      return false;
    }

    // Registrar transacción
    const { error: transactionError } = await supabase
      .from('credit_transactions')
      .insert({
        courier_id: courierId,
        type: 'purchase',
        amount: amount,
        description: description || `Compra de ${amount} créditos`,
        balance_after: newBalance,
      });

    if (transactionError) {
      console.error('Error registrando transacción:', transactionError);
      // No revertimos la actualización de créditos, solo logueamos el error
    }

    return true;
  } catch (error) {
    console.error('Error en addCredits:', error);
    return false;
  }
}

/**
 * Obtiene un envío por código de tracking (público, sin autenticación)
 */
export async function getShipmentByTrackingCode(trackingCode: string): Promise<Shipment | null> {
  if (!supabase) {
    console.error('Supabase no está inicializado');
    return null;
  }

  try {
    const { data, error } = await supabase
      .from('shipments')
      .select('*')
      .eq('tracking_code', trackingCode)
      .single();

    if (error) {
      console.error('Error obteniendo envío:', error);
      return null;
    }

    return mapShipmentFromDB(data);
  } catch (error) {
    console.error('Error en getShipmentByTrackingCode:', error);
    return null;
  }
}

/**
 * Mapea un shipment de la base de datos al formato del tipo Shipment
 */
function mapShipmentFromDB(data: any): Shipment {
  return {
    id: data.id,
    trackingCode: data.tracking_code,
    status: data.status,
    senderName: data.sender_name,
    senderPhone: data.sender_phone,
    recipientName: data.recipient_name,
    recipientAddress: data.recipient_address,
    recipientPhone: data.recipient_phone,
    recipientCity: data.recipient_city,
    content: data.content,
    weight: data.weight,
    courierId: data.courier_id,
    courierName: data.courier_name,
    createdAt: data.created_at,
    estimatedDelivery: data.estimated_delivery,
    deliveredAt: data.delivered_at,
    deliveryLat: data.delivery_lat,
    deliveryLng: data.delivery_lng,
    deliveryPhoto: data.delivery_photo,
    hasEmotiva: data.has_emotiva,
    emotivaToken: data.emotiva_token,
    notes: data.notes,
    // Campos legacy para compatibilidad
    courier_id: data.courier_id,
    tracking_code: data.tracking_code,
    sender_name: data.sender_name,
    sender_phone: data.sender_phone,
    recipient_name: data.recipient_name,
    recipient_address: data.recipient_address,
    recipient_phone: data.recipient_phone,
    delivery_latitude: data.delivery_lat,
    delivery_longitude: data.delivery_lng,
    delivery_photo_url: data.delivery_photo,
  };
}
