import { useState, useRef, useEffect } from 'react';
import { Camera, MapPin, CheckCircle, Loader2, X } from 'lucide-react';
import { updateStatus } from '../../services/logisticaService';
import { supabase } from '../../lib/supabase';

interface DeliveryConfirmationProps {
  shipmentId: string;
  onConfirmed?: () => void;
  onCancel?: () => void;
}

export const DeliveryConfirmation = ({
  shipmentId,
  onConfirmed,
  onCancel,
}: DeliveryConfirmationProps) => {
  const [photo, setPhoto] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [location, setLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [locationError, setLocationError] = useState<string | null>(null);
  const [notificationMethod, setNotificationMethod] = useState<'whatsapp' | 'email' | 'both'>('whatsapp');
  const [loading, setLoading] = useState(false);
  const [gettingLocation, setGettingLocation] = useState(false);
  const [notes, setNotes] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    // Obtener ubicación automáticamente al abrir el modal
    getCurrentLocation();
  }, []);

  const getCurrentLocation = () => {
    setGettingLocation(true);
    setLocationError(null);

    if (!navigator.geolocation) {
      setLocationError('La geolocalización no está disponible en tu dispositivo');
      setGettingLocation(false);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLocation({
          lat: position.coords.latitude,
          lng: position.coords.longitude,
        });
        setGettingLocation(false);
      },
      (error) => {
        setLocationError('No se pudo obtener la ubicación. Por favor, intenta nuevamente.');
        setGettingLocation(false);
        console.error('Geolocation error:', error);
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0,
      }
    );
  };

  const handlePhotoSelect = (file: File) => {
    setPhoto(file);
    const reader = new FileReader();
    reader.onload = (e) => {
      setPhotoPreview(e.target?.result as string);
    };
    reader.readAsDataURL(file);
  };

  const generateDeliveryReceiptPDF = async (_shipmentData: any) => {
    // TODO: Implementar generación de PDF del comprobante de entrega
    // Por ahora, simulamos la generación
    return `receipt_${shipmentId}_${Date.now()}.pdf`;
  };

  const handleConfirm = async () => {
    setLoading(true);

    try {
      if (!supabase) {
        throw new Error('Supabase no está inicializado');
      }
      // Subir foto si existe
      let photoUrl = null;
      if (photo) {
        const fileExt = photo.name.split('.').pop();
        const fileName = `delivery_${shipmentId}_${Date.now()}.${fileExt}`;
        const { data: uploadData, error: uploadError } = await supabase.storage
          .from('delivery-photos')
          .upload(fileName, photo);

        if (!uploadError && uploadData) {
          const { data: urlData } = supabase.storage
            .from('delivery-photos')
            .getPublicUrl(fileName);
          photoUrl = urlData.publicUrl;
        }
      }

      // Confirmar entrega
      const updated = await updateStatus(
        shipmentId,
        'entregado',
        {
          lat: location?.lat,
          lng: location?.lng,
          photo: photoUrl || undefined,
        }
      );

      if (updated) {
        // Generar comprobante PDF
        try {
          const receiptUrl = await generateDeliveryReceiptPDF({
            shipmentId,
            location,
            photoUrl,
            timestamp: new Date().toISOString(),
          });
          console.log('Delivery receipt generated:', receiptUrl);
          // TODO: Descargar o mostrar el PDF
        } catch (error) {
          console.error('Error generating receipt:', error);
        }

        // Si el envío tiene Emotiva, activar el QR automáticamente
        // TODO: Llamar al servicio de Emotiva para activar el QR
        // await activateEmotivaQR(shipmentId);

        onConfirmed?.();
      } else {
        alert('Error al confirmar la entrega. Por favor, intenta nuevamente.');
      }
    } catch (error) {
      console.error('Error confirming delivery:', error);
      alert('Error al confirmar la entrega.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-lg shadow-lg border border-gray-200 p-4 md:p-6 max-w-md w-full max-h-[90vh] overflow-y-auto">
        <h2 className="text-xl font-bold text-gray-900 mb-4">Confirmar Entrega</h2>

        {/* Ubicación */}
        <div className="mb-6">
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Ubicación GPS
          </label>
          {location ? (
            <div className="bg-green-50 border border-green-200 rounded-lg p-3 mb-2">
              <div className="flex items-center gap-2 text-green-800">
                <MapPin className="w-5 h-5 flex-shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium">Ubicación obtenida</p>
                  <p className="text-xs break-all">
                    Lat: {location.lat.toFixed(6)}, Lng: {location.lng.toFixed(6)}
                  </p>
                </div>
                <button
                  onClick={() => setLocation(null)}
                  className="text-green-600 hover:text-green-700 flex-shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
          ) : (
            <button
              onClick={getCurrentLocation}
              disabled={gettingLocation}
              className="w-full bg-blue-600 text-white py-2 px-4 rounded-lg font-medium hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {gettingLocation ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Obteniendo ubicación...
                </>
              ) : (
                <>
                  <MapPin className="w-4 h-4" />
                  Obtener Ubicación Actual
                </>
              )}
            </button>
          )}
          {locationError && (
            <p className="text-sm text-red-600 mt-2">{locationError}</p>
          )}
        </div>

        {/* Foto */}
        <div className="mb-6">
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Foto de Entrega (opcional)
          </label>
          {photoPreview ? (
            <div className="relative">
              <img
                src={photoPreview}
                alt="Preview"
                className="w-full h-48 object-cover rounded-lg border border-gray-300"
              />
              <button
                onClick={() => {
                  setPhoto(null);
                  setPhotoPreview(null);
                }}
                className="absolute top-2 right-2 bg-red-500 text-white p-2 rounded-full hover:bg-red-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <div
              onClick={() => fileInputRef.current?.click()}
              className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center cursor-pointer hover:border-blue-500 transition-colors"
            >
              <Camera className="w-8 h-8 mx-auto text-gray-400 mb-2" />
              <p className="text-sm text-gray-600">Toca para tomar o seleccionar foto</p>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                capture="environment"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) handlePhotoSelect(file);
                }}
              />
            </div>
          )}
        </div>

        {/* Notas */}
        <div className="mb-6">
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Notas (opcional)
          </label>
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            rows={3}
            placeholder="Notas adicionales sobre la entrega..."
          />
        </div>

        {/* Método de notificación */}
        <div className="mb-6">
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Notificar al remitente por
          </label>
          <select
            value={notificationMethod}
            onChange={(e) => setNotificationMethod(e.target.value as any)}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          >
            <option value="whatsapp">WhatsApp</option>
            <option value="email">Email</option>
            <option value="both">Ambos</option>
          </select>
        </div>

        {/* Botones */}
        <div className="flex gap-3">
          {onCancel && (
            <button
              onClick={onCancel}
              disabled={loading}
              className="flex-1 bg-gray-100 text-gray-700 py-2 px-4 rounded-lg font-medium hover:bg-gray-200 disabled:opacity-50"
            >
              Cancelar
            </button>
          )}
          <button
            onClick={handleConfirm}
            disabled={loading || !location}
            className="flex-1 bg-green-600 text-white py-2 px-4 rounded-lg font-medium hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Confirmando...
              </>
            ) : (
              <>
                <CheckCircle className="w-4 h-4" />
                Confirmar Entrega
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
