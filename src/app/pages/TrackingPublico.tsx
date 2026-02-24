import { useState, useEffect, useRef } from 'react';
import { useParams } from 'react-router-dom';
import { Package, MapPin, Phone, Clock, CheckCircle, Truck, AlertCircle, Loader2 } from 'lucide-react';
import { initMaps } from '../lib/googleAPIs';
import { getShipmentByTrackingCode } from '../services/logisticaService';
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

export const TrackingPublico = () => {
  const { code } = useParams<{ code: string }>();
  // Limpiar el código del tracking - remover ":" al inicio si está presente
  const cleanCode = code?.replace(/^:/, '') || code;
  const [shipment, setShipment] = useState<Shipment | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [mapsReady, setMapsReady] = useState(false);
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<google.maps.Map | null>(null);
  const markerRef = useRef<google.maps.Marker | null>(null);

  // Inicializar Google Maps
  useEffect(() => {
    initMaps()
      .then(() => {
        setMapsReady(true);
      })
      .catch((error) => {
        console.error('Error inicializando Google Maps:', error);
      });
  }, []);

  useEffect(() => {
    if (cleanCode) {
      loadShipment();
    }
  }, [cleanCode]);

  // Mostrar mapa cuando shipment y maps estén listos
  useEffect(() => {
    if (mapsReady && shipment && shipment.recipientCity && mapRef.current && !mapInstanceRef.current) {
      initializeMap();
    }
  }, [mapsReady, shipment]);

  const initializeMap = () => {
    if (!mapRef.current || !shipment?.recipientCity || mapInstanceRef.current) {
      return;
    }

    // Geocodificar la ciudad para obtener coordenadas
    const geocoder = new google.maps.Geocoder();
    geocoder.geocode(
      { address: `${shipment.recipientCity}, Argentina` },
      (results, status) => {
        if (status === 'OK' && results && results.length > 0) {
          const location = results[0].geometry.location;

          // Crear el mapa centrado en la ciudad (nivel de zoom para mostrar la ciudad, no la dirección exacta)
          const map = new google.maps.Map(mapRef.current!, {
            center: location,
            zoom: 12, // Zoom nivel ciudad
            mapTypeControl: false,
            streetViewControl: false,
            fullscreenControl: true,
          });

          // Crear marcador en la ciudad
          const marker = new google.maps.Marker({
            position: location,
            map: map,
            title: `Ciudad de entrega: ${shipment.recipientCity}`,
            icon: {
              url: 'http://maps.google.com/mapfiles/ms/icons/red-dot.png',
            },
          });

          mapInstanceRef.current = map;
          markerRef.current = marker;
        } else {
          console.error('Error en geocodificación:', status);
        }
      }
    );
  };

  const loadShipment = async () => {
    if (!cleanCode) return;

    setLoading(true);
    setError(null);

    try {
      const shipmentData = await getShipmentByTrackingCode(cleanCode);
      
      if (!shipmentData) {
        setError('Envío no encontrado');
        return;
      }

      setShipment(shipmentData);
    } catch (err) {
      setError('Error al cargar el envío');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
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
            Código: <span className="font-mono font-semibold">{cleanCode}</span>
          </p>
        </div>
      </div>
    );
  }

  const StatusIcon = statusConfig[shipment.status]?.icon || Package;
  const statusInfo = statusConfig[shipment.status] || statusConfig.recibido;

  // Timeline steps
  const timelineSteps = [
    { status: 'recibido', label: 'Recibido', completed: true },
    { status: 'en_camino', label: 'En Camino', completed: shipment.status === 'en_camino' || shipment.status === 'entregado' },
    { status: 'entregado', label: 'Entregado', completed: shipment.status === 'entregado' },
  ];

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header con branding del courier */}
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-2xl mx-auto px-4 py-6">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
              <Truck className="w-6 h-6 text-blue-600" />
            </div>
            <div>
              <h1 className="text-xl md:text-2xl font-bold text-gray-900">
                {shipment.courierName || 'Seguimiento de Envío'}
              </h1>
              <p className="text-sm text-gray-500">Código: {shipment.trackingCode}</p>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-2xl mx-auto px-4 py-6 md:py-8">
        {/* Estado actual */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4 md:p-6 mb-6">
          <div className="flex items-center gap-4 mb-6">
            <div className={`p-3 rounded-full ${statusInfo.color} bg-opacity-10`}>
              <StatusIcon className={`w-6 h-6 md:w-8 md:h-8 ${statusInfo.color}`} />
            </div>
            <div className="flex-1">
              <h2 className="text-lg md:text-xl font-bold text-gray-900">{statusInfo.label}</h2>
              <p className="text-sm text-gray-600">{statusInfo.description}</p>
            </div>
          </div>

          {/* Timeline */}
          <div className="border-t pt-4">
            <h3 className="text-sm font-semibold text-gray-700 mb-4">Estado del envío</h3>
            <div className="space-y-4">
              {timelineSteps.map((step, index) => {
                const stepConfig = statusConfig[step.status];
                const StepIcon = stepConfig?.icon || Package;
                const isActive = step.completed;
                const isLast = index === timelineSteps.length - 1;

                return (
                  <div key={step.status} className="flex items-start gap-3">
                    <div className={`mt-1 ${isActive ? statusInfo.color : 'text-gray-300'}`}>
                      <StepIcon className="w-5 h-5" />
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <span className={`font-medium ${isActive ? 'text-gray-900' : 'text-gray-400'}`}>
                          {step.label}
                        </span>
                        {isActive && !isLast && (
                          <span className="px-2 py-0.5 bg-blue-100 text-blue-800 text-xs rounded-full">
                            Actual
                          </span>
                        )}
                        {step.status === 'entregado' && shipment.deliveredAt && (
                          <span className="px-2 py-0.5 bg-green-100 text-green-800 text-xs rounded-full">
                            Completado
                          </span>
                        )}
                      </div>
                      {step.status === 'entregado' && shipment.deliveredAt && (
                        <p className="text-xs text-gray-500 mt-1">
                          {new Date(shipment.deliveredAt).toLocaleString('es-AR')}
                          {shipment.recipientCity && ` • ${shipment.recipientCity}`}
                        </p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Estimated Delivery */}
          {shipment.estimatedDelivery && shipment.status !== 'entregado' && (
            <div className="mt-4 pt-4 border-t">
              <div className="flex items-center gap-2 text-sm text-gray-600">
                <Clock className="w-4 h-4" />
                <span>
                  Entrega estimada: {new Date(shipment.estimatedDelivery).toLocaleDateString('es-AR', {
                    weekday: 'long',
                    year: 'numeric',
                    month: 'long',
                    day: 'numeric',
                  })}
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Información del destinatario */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4 md:p-6 mb-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Información del envío</h3>
          <div className="space-y-3">
            <div className="flex items-start gap-3">
              <Package className="w-5 h-5 text-gray-400 mt-0.5 flex-shrink-0" />
              <div className="min-w-0">
                <p className="text-sm text-gray-500">Destinatario</p>
                <p className="font-medium text-gray-900 break-words">{shipment.recipientName}</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <MapPin className="w-5 h-5 text-gray-400 mt-0.5 flex-shrink-0" />
              <div className="min-w-0">
                <p className="text-sm text-gray-500">Dirección</p>
                <p className="font-medium text-gray-900 break-words">{shipment.recipientAddress}</p>
              </div>
            </div>
            {shipment.recipientCity && (
              <div className="flex items-start gap-3">
                <MapPin className="w-5 h-5 text-gray-400 mt-0.5 flex-shrink-0" />
                <div className="min-w-0">
                  <p className="text-sm text-gray-500">Ciudad</p>
                  <p className="font-medium text-gray-900">{shipment.recipientCity}</p>
                </div>
              </div>
            )}
            <div className="flex items-start gap-3">
              <Phone className="w-5 h-5 text-gray-400 mt-0.5 flex-shrink-0" />
              <div className="min-w-0">
                <p className="text-sm text-gray-500">Teléfono</p>
                <p className="font-medium text-gray-900">{shipment.recipientPhone}</p>
              </div>
            </div>
            {shipment.content && (
              <div className="flex items-start gap-3">
                <Package className="w-5 h-5 text-gray-400 mt-0.5 flex-shrink-0" />
                <div className="min-w-0">
                  <p className="text-sm text-gray-500">Contenido</p>
                  <p className="font-medium text-gray-900">{shipment.content}</p>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Mapa con ubicación de la ciudad */}
        {shipment.recipientCity && (
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4 md:p-6 mb-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Ubicación de entrega</h3>
            <p className="text-sm text-gray-600 mb-4">
              Ciudad: <span className="font-medium">{shipment.recipientCity}</span>
            </p>
            {mapsReady ? (
              <div
                ref={mapRef}
                className="w-full h-64 md:h-80 rounded-lg border border-gray-300"
                style={{ minHeight: '256px' }}
              />
            ) : (
              <div className="flex items-center justify-center h-64 md:h-80 rounded-lg border border-gray-300 bg-gray-50">
                <div className="text-center">
                  <Loader2 className="w-8 h-8 animate-spin text-blue-600 mx-auto mb-2" />
                  <p className="text-sm text-gray-600">Cargando mapa...</p>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Confirmación de entrega */}
        {shipment.status === 'entregado' && shipment.deliveredAt && (
          <div className="bg-green-50 border border-green-200 rounded-lg p-4 md:p-6">
            <div className="flex items-center gap-3 mb-2">
              <CheckCircle className="w-6 h-6 text-green-600 flex-shrink-0" />
              <h3 className="text-lg font-semibold text-green-900">Entregado</h3>
            </div>
            <p className="text-green-800">
              El envío fue entregado el {new Date(shipment.deliveredAt).toLocaleString('es-AR')}
              {shipment.recipientCity && ` en ${shipment.recipientCity}`}
            </p>
            {shipment.deliveryPhoto && (
              <div className="mt-4">
                <img
                  src={shipment.deliveryPhoto}
                  alt="Foto de entrega"
                  className="max-w-full rounded-lg border border-green-200"
                />
              </div>
            )}
          </div>
        )}

        {/* Nota: Si tiene Emotiva activa, no se muestra nada aquí
            Emotiva es separado en /m/:token */}
      </div>
    </div>
  );
};
