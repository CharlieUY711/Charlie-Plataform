import { supabase } from '../lib/supabase';
import type {
  Courier,
  Shipment,
  CourierZone,
  CreditPack,
  CreditTransaction,
  ShipmentStatus,
  CourierDashboard,
  OCRExtraction,
} from '../types/logistics';

// ============ COURIERS ============

export async function getCourier(_tenantId: string): Promise<Courier | null> {
  if (!supabase) {
    console.error('Supabase no está inicializado');
    return null;
  }
  // Note: tenant_id is not in the actual table, so we'll search by name or use a different approach
  // For now, we'll get the first courier (this needs to be adjusted based on your multi-tenant strategy)
  const { data, error } = await supabase
    .from('couriers')
    .select('*')
    .limit(1)
    .single();

  if (error) {
    console.error('Error fetching courier:', error);
    return null;
  }

  return data;
}

export async function getCourierById(courierId: string): Promise<Courier | null> {
  if (!supabase) {
    console.error('Supabase no está inicializado');
    return null;
  }
  const { data, error } = await supabase
    .from('couriers')
    .select('*')
    .eq('id', courierId)
    .single();

  if (error) {
    console.error('Error fetching courier by ID:', error);
    return null;
  }

  return data;
}

export async function createCourier(courier: Partial<Courier>): Promise<Courier | null> {
  if (!supabase) {
    console.error('Supabase no está inicializado');
    throw new Error('Supabase no está configurado. Verifica las variables de entorno.');
  }

  // Filtrar solo las columnas que existen en la tabla
  const validColumns = ['name', 'logo_url', 'phone', 'email', 'cities', 'credits'];
  const courierData: any = {};
  
  for (const key of validColumns) {
    if (key in courier && courier[key as keyof Courier] !== undefined) {
      courierData[key] = courier[key as keyof Courier];
    }
  }

  console.log('Creating courier with data:', courierData);

  const { data, error } = await supabase
    .from('couriers')
    .insert(courierData)
    .select()
    .single();

  if (error) {
    console.error('Error creating courier:', error);
    console.error('Error details:', {
      message: error.message,
      details: error.details,
      hint: error.hint,
      code: error.code,
    });
    
    // Lanzar error con mensaje descriptivo
    if (error.code === '42P01') {
      throw new Error('La tabla "couriers" no existe. Por favor, ejecuta la migración SQL primero.');
    } else if (error.code === '23505') {
      throw new Error('Ya existe un courier con estos datos.');
    } else if (error.code === '23503') {
      throw new Error('Error de referencia: verifica que los datos relacionados existan.');
    } else if (error.message.includes('JWT')) {
      throw new Error('Error de autenticación. Verifica tu configuración de Supabase.');
    } else {
      throw new Error(`Error al crear courier: ${error.message || 'Error desconocido'}`);
    }
  }

  if (!data) {
    console.error('No se recibieron datos del courier creado');
    throw new Error('No se pudo crear el courier. No se recibieron datos.');
  }

  console.log('Courier creado exitosamente:', data.id);
  return data;
}

export async function updateCourier(
  courierId: string,
  updates: Partial<Courier>
): Promise<Courier | null> {
  if (!supabase) {
    console.error('Supabase no está inicializado');
    throw new Error('Supabase no está configurado. Verifica las variables de entorno.');
  }

  if (!courierId) {
    console.error('courierId es null o undefined');
    throw new Error('ID del courier no válido.');
  }

  // Filtrar solo las columnas que existen en la tabla
  const validColumns = ['name', 'logo_url', 'phone', 'email', 'cities', 'credits'];
  const updateData: any = {};
  
  for (const key of validColumns) {
    if (key in updates && updates[key as keyof Courier] !== undefined) {
      updateData[key] = updates[key as keyof Courier];
    }
  }

  console.log('Updating courier:', courierId, 'with updates:', updateData);

  const { data, error } = await supabase
    .from('couriers')
    .update(updateData)
    .eq('id', courierId)
    .select()
    .single();

  if (error) {
    console.error('Error updating courier:', error);
    console.error('Error details:', {
      message: error.message,
      details: error.details,
      hint: error.hint,
      code: error.code,
    });
    
    if (error.code === '42P01') {
      throw new Error('La tabla "couriers" no existe. Por favor, ejecuta la migración SQL primero.');
    } else {
      throw new Error(`Error al actualizar courier: ${error.message || 'Error desconocido'}`);
    }
  }

  if (!data) {
    console.error('No se recibieron datos del courier actualizado');
    throw new Error('No se pudo actualizar el courier. No se recibieron datos.');
  }

  console.log('Courier actualizado exitosamente:', data.id);
  return data;
}

// ============ ZONES ============

export async function getCourierZones(courierId: string): Promise<CourierZone[]> {
  if (!supabase) {
    console.error('Supabase no está inicializado');
    return [];
  }
  const { data, error } = await supabase
    .from('courier_zones')
    .select('*')
    .eq('courier_id', courierId)
    .order('city', { ascending: true });

  if (error) {
    console.error('Error fetching zones:', error);
    return [];
  }

  return data || [];
}

export async function addCourierZone(zone: Omit<CourierZone, 'id' | 'created_at'>): Promise<CourierZone | null> {
  if (!supabase) {
    console.error('Supabase no está inicializado');
    return null;
  }
  const { data, error } = await supabase
    .from('courier_zones')
    .insert(zone)
    .select()
    .single();

  if (error) {
    console.error('Error adding zone:', error);
    return null;
  }

  return data;
}

export async function deleteCourierZone(zoneId: string): Promise<boolean> {
  if (!supabase) {
    console.error('Supabase no está inicializado');
    return false;
  }
  const { error } = await supabase
    .from('courier_zones')
    .delete()
    .eq('id', zoneId);

  if (error) {
    console.error('Error deleting zone:', error);
    return false;
  }

  return true;
}

// ============ SHIPMENTS ============

export async function getShipments(
  courierId: string,
  filters?: { status?: ShipmentStatus; limit?: number }
): Promise<Shipment[]> {
  if (!supabase) {
    console.error('Supabase no está inicializado');
    return [];
  }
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
    console.error('Error fetching shipments:', error);
    return [];
  }

  return data || [];
}

export async function getShipmentByTrackingCode(trackingCode: string): Promise<Shipment | null> {
  if (!supabase) {
    console.error('Supabase no está inicializado');
    return null;
  }
  const { data, error } = await supabase
    .from('shipments')
    .select('*, couriers(name, logo_url)')
    .eq('tracking_code', trackingCode)
    .single();

  if (error) {
    console.error('Error fetching shipment:', error);
    return null;
  }

  return data;
}

export async function createShipment(shipment: Omit<Shipment, 'id' | 'tracking_code' | 'created_at' | 'updated_at' | 'status_history'>): Promise<Shipment | null> {
  if (!supabase) {
    console.error('Supabase no está inicializado');
    return null;
  }
  // Generar tracking code
  const { data: trackingData, error: trackingError } = await supabase.rpc('generate_tracking_code');
  
  if (trackingError) {
    console.error('Error generating tracking code:', trackingError);
    return null;
  }

  const trackingCode = trackingData || generateRandomTrackingCode();

  // Si Emotiva está habilitado, crear etiqueta Emotiva
  let emotivaQrUrl = null;
  if (shipment.emotiva_enabled && shipment.emotiva_message) {
    try {
      const { createLabel } = await import('./emotivaService');
      const { token } = await createLabel({
        sender_name_override: shipment.sender_name || 'Remitente',
        recipient_name: shipment.recipient_name || shipment.recipientName || '',
        recipient_phone: shipment.recipient_phone || undefined,
        message: shipment.emotiva_message || '',
        tier: 'basic', // Por defecto basic para logística
        sender_email: shipment.sender_email || undefined,
      });
      
      // Generar URL del QR de Emotiva
      const baseUrl = import.meta.env.VITE_PUBLIC_URL || 'http://localhost:8000';
      emotivaQrUrl = `${baseUrl}/m/${token}`;
    } catch (error) {
      console.error('Error creating Emotiva label:', error);
      // Continuar sin Emotiva si falla
    }
  }

  if (!supabase) {
    console.error('Supabase no está inicializado');
    return null;
  }
  const { data, error } = await supabase
    .from('shipments')
    .insert({
      ...shipment,
      tracking_code: trackingCode,
      emotiva_qr_url: emotivaQrUrl || undefined,
    })
    .select()
    .single();

  if (error) {
    console.error('Error creating shipment:', error);
    return null;
  }

  return data;
}

export async function updateShipmentStatus(
  shipmentId: string,
  status: ShipmentStatus,
  userId?: string
): Promise<Shipment | null> {
  if (!supabase) {
    console.error('Supabase no está inicializado');
    return null;
  }
  const { data, error } = await supabase
    .from('shipments')
    .update({
      status,
      created_by: userId,
    })
    .eq('id', shipmentId)
    .select()
    .single();

  if (error) {
    console.error('Error updating shipment status:', error);
    return null;
  }

  return data;
}

export async function bulkUpdateShipmentStatus(
  shipmentIds: string[],
  status: ShipmentStatus,
  userId?: string
): Promise<boolean> {
  if (!supabase) {
    console.error('Supabase no está inicializado');
    return false;
  }
  const { error } = await supabase
    .from('shipments')
    .update({
      status,
      created_by: userId,
    })
    .in('id', shipmentIds);

  if (error) {
    console.error('Error bulk updating shipment status:', error);
    return false;
  }

  return true;
}

export async function confirmDelivery(
  shipmentId: string,
  confirmation: {
    latitude?: number;
    longitude?: number;
    photo_url?: string;
    notification_method?: 'whatsapp' | 'email' | 'both';
  }
): Promise<boolean> {
  if (!supabase) {
    console.error('Supabase no está inicializado');
    return false;
  }
  // Actualizar envío
  const { error: shipmentError } = await supabase
    .from('shipments')
    .update({
      status: 'entregado',
      delivery_timestamp: new Date().toISOString(),
      delivery_latitude: confirmation.latitude,
      delivery_longitude: confirmation.longitude,
      delivery_photo_url: confirmation.photo_url,
    })
    .eq('id', shipmentId);

  if (shipmentError) {
    console.error('Error confirming delivery:', shipmentError);
    return false;
  }

  // Crear registro de confirmación
  const { error: confirmError } = await supabase
    .from('delivery_confirmations')
    .insert({
      shipment_id: shipmentId,
      latitude: confirmation.latitude,
      longitude: confirmation.longitude,
      photo_url: confirmation.photo_url,
      notification_method: confirmation.notification_method,
    });

  if (confirmError) {
    console.error('Error creating delivery confirmation:', confirmError);
    return false;
  }

  return true;
}

// ============ CREDITS ============

export async function getCreditPacks(): Promise<CreditPack[]> {
  if (!supabase) {
    console.error('Supabase no está inicializado');
    return [];
  }
  const { data, error } = await supabase
    .from('credit_packs')
    .select('*')
    .eq('active', true)
    .order('credits', { ascending: false });

  if (error) {
    console.error('Error fetching credit packs:', error);
    return [];
  }

  return data || [];
}

export async function getCreditTransactions(courierId: string): Promise<CreditTransaction[]> {
  if (!supabase) {
    console.error('Supabase no está inicializado');
    return [];
  }
  const { data, error } = await supabase
    .from('credit_transactions')
    .select('*')
    .eq('courier_id', courierId)
    .order('created_at', { ascending: false });

  if (error) {
    console.error('Error fetching credit transactions:', error);
    return [];
  }

  return data || [];
}

export async function addCredits(
  courierId: string,
  credits: number,
  paymentData: {
    provider: 'stripe' | 'mercadopago';
    payment_intent_id: string;
  }
): Promise<boolean> {
  if (!supabase) {
    console.error('Supabase no está inicializado');
    return false;
  }
  // Crear transacción
  const { error: transactionError } = await supabase
    .from('credit_transactions')
    .insert({
      courier_id: courierId,
      type: 'purchase',
      amount: credits,
      payment_provider: paymentData.provider,
      payment_intent_id: paymentData.payment_intent_id,
      description: `Compra de ${credits} créditos`,
    });

  if (transactionError) {
    console.error('Error creating credit transaction:', transactionError);
    return false;
  }

  // Actualizar balance
  const { error: balanceError } = await supabase.rpc('increment_courier_credits', {
    courier_id: courierId,
    credits_to_add: credits,
  });

  if (balanceError) {
    // Si no existe la función, hacer update manual
    const courier = await getCourierById(courierId);
    if (courier) {
      await updateCourier(courierId, {
        credits: (courier.credits || (courier as any).credits_balance || 0) + credits,
      });
    }
  }

  return true;
}

// ============ DASHBOARD ============

export async function getCourierDashboard(courierId: string): Promise<CourierDashboard | null> {
  if (!supabase) {
    console.error('Supabase no está inicializado');
    return null;
  }
  const now = new Date();
  const todayStart = new Date(now.setHours(0, 0, 0, 0));
  const weekStart = new Date(now.setDate(now.getDate() - 7));
  const monthStart = new Date(now.setDate(now.getDate() - 30));

  // Envíos del día
  const { data: todayShipments } = await supabase
    .from('shipments')
    .select('id')
    .eq('courier_id', courierId)
    .gte('created_at', todayStart.toISOString());

  // Envíos de la semana
  const { data: weekShipments } = await supabase
    .from('shipments')
    .select('id')
    .eq('courier_id', courierId)
    .gte('created_at', weekStart.toISOString());

  // Envíos del mes
  const { data: monthShipments } = await supabase
    .from('shipments')
    .select('id')
    .eq('courier_id', courierId)
    .gte('created_at', monthStart.toISOString());

  // Envíos entregados
  const { data: deliveredShipments } = await supabase
    .from('shipments')
    .select('id, created_at, delivery_timestamp')
    .eq('courier_id', courierId)
    .eq('status', 'entregado');

  // Top clientes
  const { data: topClients } = await supabase
    .from('shipments')
    .select('sender_name')
    .eq('courier_id', courierId)
    .not('sender_name', 'is', null);

  const shipments_today = todayShipments?.length || 0;
  const shipments_week = weekShipments?.length || 0;
  const shipments_month = monthShipments?.length || 0;

  const totalDelivered = deliveredShipments?.length || 0;
  const totalShipments = monthShipments?.length || 0;
  const delivery_success_rate = totalShipments > 0 ? (totalDelivered / totalShipments) * 100 : 0;

  // Calcular tiempo promedio de entrega
  let average_delivery_time_hours = 0;
  if (deliveredShipments && deliveredShipments.length > 0) {
    const times = deliveredShipments
      .filter((s: any) => s.delivery_timestamp && s.created_at)
      .map((s: any) => {
        const created = new Date(s.created_at).getTime();
        const delivered = new Date(s.delivery_timestamp).getTime();
        return (delivered - created) / (1000 * 60 * 60); // horas
      });
    
    if (times.length > 0) {
      average_delivery_time_hours = times.reduce((a, b) => a + b, 0) / times.length;
    }
  }

  // Top clientes
  const clientCounts: Record<string, number> = {};
  topClients?.forEach((shipment: any) => {
    if (shipment.sender_name) {
      clientCounts[shipment.sender_name] = (clientCounts[shipment.sender_name] || 0) + 1;
    }
  });

  const top_clients = Object.entries(clientCounts)
    .map(([sender_name, count]) => ({ sender_name, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 5);

  return {
    shipments_today,
    shipments_week,
    shipments_month,
    delivery_success_rate: Math.round(delivery_success_rate * 100) / 100,
    average_delivery_time_hours: Math.round(average_delivery_time_hours * 100) / 100,
    top_clients,
  };
}

// ============ OCR ============

export async function extractOCRFromImage(_file: File): Promise<OCRExtraction | null> {
  // TODO: Integrar con servicio OCR real (Tesseract.js, Google Vision API, etc.)
  // Por ahora, retornamos datos simulados
  
  return new Promise((resolve) => {
    // Simulación de OCR - en producción usar servicio real
    setTimeout(() => {
      resolve({
        recipient_name: 'Juan Pérez',
        recipient_address: 'Av. Corrientes 1234, CABA',
        recipient_phone: '+5491123456789',
        recipient_content: 'Paquete pequeño',
        confidence: 0.85,
        raw_data: {},
      });
    }, 1000);
  });
}

// ============ UTILS ============

function generateRandomTrackingCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 8; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return code;
}
