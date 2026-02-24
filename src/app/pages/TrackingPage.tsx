import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { Package, MapPin, Phone, CheckCircle, Truck, AlertCircle, Loader2 } from 'lucide-react';
import { getShipmentByTrackingCode } from '../services/logisticsService';
import type { Shipment } from '../types/logistics';

const statusConfig: Record<string, { label: string; color: string; icon: any; description: string }> = {
  recibido: {
    label: 'Recibido',
    color: 'text-blue-600',
    icon: Package,
    description: 'El envío ha sido recibido y está siendo preparado',
  },
  en_camino: {
    label: 'En Camino',
    color: 'text-yellow-600',
    icon: Truck,
    description: 'El envío está en ruta hacia su destino',
  },
  entregado: {
    label: 'Entregado',
    color: 'text-green-600',
    icon: CheckCircle,
    description: 'El envío ha sido entregado exitosamente',
  },
  con_problema: {
    label: 'Con Problema',
    color: 'text-red-600',
    icon: AlertCircle,
    description: 'Hubo un problema con la entrega',
  },
};

export const TrackingPage = () => {
  const { trackingCode } = useParams<{ trackingCode: string }>();
  const [shipment, setShipment] = useState<Shipment | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (trackingCode) {
      loadShipment();
    }
  }, [trackingCode]);

  const loadShipment = async () => {
    if (!trackingCode) return;

    setLoading(true);
    setError(null);

    try {
      const data = await getShipmentByTrackingCode(trackingCode);
      if (data) {
        setShipment(data as any);
      } else {
        setError('Envío no encontrado');
      }
    } catch (err) {
      setError('Error al cargar el envío');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-12 h-12 animate-spin text-blue-600 mx-auto mb-4" />
          <p className="text-gray-600">Cargando información del envío...</p>
        </div>
      </div>
    );
  }

  if (error || !shipment) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <div className="text-center max-w-md">
          <AlertCircle className="w-16 h-16 text-red-500 mx-auto mb-4" />
          <h1 className="text-2xl font-bold text-gray-900 mb-2">Envío no encontrado</h1>
          <p className="text-gray-600 mb-4">
            {error || 'El código de seguimiento no existe o ha expirado.'}
          </p>
          <p className="text-sm text-gray-500">
            Código: <span className="font-mono font-semibold">{trackingCode}</span>
          </p>
        </div>
      </div>
    );
  }

  const StatusIcon = statusConfig[shipment.status]?.icon || Package;
  const statusInfo = statusConfig[shipment.status] || statusConfig.recibido;
  const courier = (shipment as any).couriers;

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header con branding del courier */}
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-4xl mx-auto px-4 py-6">
          <div className="flex items-center gap-4">
            {courier?.logo_url && (
              <img
                src={courier.logo_url}
                alt={courier.name}
                className="w-16 h-16 object-contain rounded-lg"
              />
            )}
            <div>
              <h1 className="text-2xl font-bold text-gray-900">
                {courier?.name || 'Seguimiento de Envío'}
              </h1>
              <p className="text-sm text-gray-500">Código de seguimiento: {shipment.tracking_code}</p>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 py-8">
        {/* Estado actual */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 mb-6">
          <div className="flex items-center gap-4 mb-4">
            <div className={`p-3 rounded-full ${statusInfo.color} bg-opacity-10`}>
              <StatusIcon className={`w-8 h-8 ${statusInfo.color}`} />
            </div>
            <div className="flex-1">
              <h2 className="text-xl font-bold text-gray-900">{statusInfo.label}</h2>
              <p className="text-gray-600">{statusInfo.description}</p>
            </div>
          </div>

          {/* Timeline */}
          {shipment.status_history && shipment.status_history.length > 0 && (
            <div className="border-t pt-4 mt-4">
              <h3 className="text-sm font-semibold text-gray-700 mb-3">Historial de estados</h3>
              <div className="space-y-3">
                {shipment.status_history
                  .slice()
                  .reverse()
                  .map((entry, index) => {
                    const entryStatus = statusConfig[entry.status];
                    const EntryIcon = entryStatus?.icon || Package;
                    const isLast = index === 0;

                    return (
                      <div key={index} className="flex items-start gap-3">
                        <div className={`mt-1 ${isLast ? statusInfo.color : 'text-gray-400'}`}>
                          <EntryIcon className="w-5 h-5" />
                        </div>
                        <div className="flex-1">
                          <div className="flex items-center gap-2">
                            <span className={`font-medium ${isLast ? 'text-gray-900' : 'text-gray-600'}`}>
                              {entryStatus?.label || entry.status}
                            </span>
                            {isLast && (
                              <span className="px-2 py-0.5 bg-blue-100 text-blue-800 text-xs rounded-full">
                                Actual
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-gray-500 mt-1">
                            {new Date(entry.timestamp).toLocaleString('es-AR')}
                          </p>
                        </div>
                      </div>
                    );
                  })}
              </div>
            </div>
          )}
        </div>

        {/* Información del destinatario */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 mb-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Información del envío</h3>
          <div className="space-y-3">
            <div className="flex items-start gap-3">
              <Package className="w-5 h-5 text-gray-400 mt-0.5" />
              <div>
                <p className="text-sm text-gray-500">Destinatario</p>
                <p className="font-medium text-gray-900">{shipment.recipient_name}</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <MapPin className="w-5 h-5 text-gray-400 mt-0.5" />
              <div>
                <p className="text-sm text-gray-500">Dirección</p>
                <p className="font-medium text-gray-900">{shipment.recipient_address}</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Phone className="w-5 h-5 text-gray-400 mt-0.5" />
              <div>
                <p className="text-sm text-gray-500">Teléfono</p>
                <p className="font-medium text-gray-900">{shipment.recipient_phone}</p>
              </div>
            </div>
            {shipment.recipient_content && (
              <div className="flex items-start gap-3">
                <Package className="w-5 h-5 text-gray-400 mt-0.5" />
                <div>
                  <p className="text-sm text-gray-500">Contenido</p>
                  <p className="font-medium text-gray-900">{shipment.recipient_content}</p>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Confirmación de entrega */}
        {shipment.status === 'entregado' && shipment.delivery_timestamp && (
          <div className="bg-green-50 border border-green-200 rounded-lg p-6">
            <div className="flex items-center gap-3 mb-2">
              <CheckCircle className="w-6 h-6 text-green-600" />
              <h3 className="text-lg font-semibold text-green-900">Entregado</h3>
            </div>
            <p className="text-green-800">
              El envío fue entregado el{' '}
              {new Date(shipment.delivery_timestamp).toLocaleString('es-AR')}
            </p>
            {shipment.delivery_photo_url && (
              <div className="mt-4">
                <img
                  src={shipment.delivery_photo_url}
                  alt="Foto de entrega"
                  className="max-w-xs rounded-lg border border-green-200"
                />
              </div>
            )}
          </div>
        )}

        {/* Emotiva QR si está activo */}
        {shipment.emotiva_enabled && shipment.emotiva_qr_url && (
          <div className="bg-purple-50 border border-purple-200 rounded-lg p-6 mt-6">
            <h3 className="text-lg font-semibold text-purple-900 mb-2">
              {shipment.recipient_name}, tenemos un mensaje para vos
            </h3>
            <p className="text-purple-800 mb-4">
              Escaneá el código QR para ver un mensaje personalizado
            </p>
            <div className="flex justify-center">
              <img
                src={shipment.emotiva_qr_url}
                alt="QR Emotiva"
                className="w-32 h-32"
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
