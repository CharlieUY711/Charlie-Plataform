import { useState, useEffect, useRef } from 'react';
import { Loader2, Check, Copy, CheckCircle2 } from 'lucide-react';
import { OCRUploader } from './OCRUploader';
import { initMaps } from '../../lib/googleAPIs';
import { createShipment } from '../../services/logisticaService';
import { getEmotivaUrl } from '../../lib/config';
import type { Shipment } from '../../types/logistics';

interface ShipmentFormProps {
  courierId: string;
  onShipmentCreated?: (shipment: Shipment) => void;
}

type Tab = 'manual' | 'ocr';

export const ShipmentForm = ({ courierId, onShipmentCreated }: ShipmentFormProps) => {
  const [activeTab, setActiveTab] = useState<Tab>('manual');
  const [loading, setLoading] = useState(false);
  const [emotivaEnabled, setEmotivaEnabled] = useState(false);
  const [mapsReady, setMapsReady] = useState(false);
  const [emotivaLabelUrl, setEmotivaLabelUrl] = useState<string | null>(null);
  const addressInputRef = useRef<HTMLInputElement>(null);
  const autocompleteRef = useRef<google.maps.places.Autocomplete | null>(null);
  
  const [formData, setFormData] = useState({
    senderName: '',
    senderPhone: '',
    recipientName: '',
    recipientAddress: '',
    recipientPhone: '',
    recipientCity: '',
    content: '',
    weight: '',
    notes: '',
    emotivaMessage: '',
  });

  // Inicializar Google Maps cuando se cambia a la pestaña manual
  useEffect(() => {
    if (activeTab === 'manual' && !mapsReady) {
      initMaps()
        .then(() => {
          setMapsReady(true);
        })
        .catch((error) => {
          console.error('Error inicializando Google Maps:', error);
        });
    }
  }, [activeTab, mapsReady]);

  // Inicializar Places Autocomplete cuando Maps esté listo y el input esté disponible
  useEffect(() => {
    if (activeTab === 'manual' && mapsReady && addressInputRef.current && !autocompleteRef.current) {
      try {
        const autocomplete = new google.maps.places.Autocomplete(
          addressInputRef.current,
          {
            types: ['address'],
            componentRestrictions: { country: 'ar' }, // Restringir a Argentina
            fields: ['formatted_address', 'address_components', 'geometry'],
          }
        );

        autocomplete.addListener('place_changed', () => {
          const place = autocomplete.getPlace();
          
          if (place.formatted_address) {
            setFormData(prev => ({ ...prev, recipientAddress: place.formatted_address || prev.recipientAddress }));
          }

          // Extraer ciudad de address_components
          if (place.address_components) {
            const cityComponent = place.address_components.find(
              (component) =>
                component.types.includes('locality') ||
                component.types.includes('administrative_area_level_1')
            );
            
            if (cityComponent) {
              setFormData(prev => ({ ...prev, recipientCity: cityComponent.long_name || '' }));
            }
          }
        });

        autocompleteRef.current = autocomplete;
      } catch (error) {
        console.error('Error inicializando Places Autocomplete:', error);
      }
    }

    // Limpiar autocomplete al desmontar o cambiar de pestaña
    return () => {
      if (autocompleteRef.current) {
        google.maps.event.clearInstanceListeners(autocompleteRef.current);
        autocompleteRef.current = null;
      }
    };
  }, [activeTab, mapsReady]);

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleOCRData = (data: {
    recipientName?: string;
    recipientAddress?: string;
    recipientPhone?: string;
    recipientCity?: string;
    content?: string;
  }) => {
    setFormData(prev => ({
      ...prev,
      recipientName: data.recipientName || prev.recipientName,
      recipientAddress: data.recipientAddress || prev.recipientAddress,
      recipientPhone: data.recipientPhone || prev.recipientPhone,
      recipientCity: data.recipientCity || prev.recipientCity,
      content: data.content || prev.content,
    }));
  };

  const handleSubmit = async () => {
    if (!formData.recipientName || !formData.recipientAddress || !formData.recipientPhone) {
      alert('Por favor completa los datos del destinatario');
      return;
    }

    setLoading(true);

    try {
      // Validar que si Emotiva está habilitado, haya un mensaje
      if (emotivaEnabled && !formData.emotivaMessage) {
        alert('Por favor ingresa un mensaje para Emotiva');
        return;
      }

      const shipment = await createShipment({
        courierId,
        senderName: formData.senderName || undefined,
        senderPhone: formData.senderPhone || undefined,
        recipientName: formData.recipientName,
        recipientAddress: formData.recipientAddress,
        recipientPhone: formData.recipientPhone,
        recipientCity: formData.recipientCity || undefined,
        content: formData.content || undefined,
        weight: formData.weight ? parseFloat(formData.weight) : undefined,
        notes: formData.notes || undefined,
        hasEmotiva: emotivaEnabled,
        emotivaMessage: emotivaEnabled ? formData.emotivaMessage : undefined,
      });

      if (!shipment) {
        throw new Error('No se pudo crear el envío');
      }
      
      // Si tiene Emotiva, mostrar la URL del label
      if (emotivaEnabled && shipment.emotivaToken) {
        const labelUrl = getEmotivaUrl(shipment.emotivaToken);
        setEmotivaLabelUrl(labelUrl);
      }
      
      onShipmentCreated?.(shipment);
      
      // Reset form
      setFormData({
        senderName: '',
        senderPhone: '',
        recipientName: '',
        recipientAddress: '',
        recipientPhone: '',
        recipientCity: '',
        content: '',
        weight: '',
        notes: '',
        emotivaMessage: '',
      });
      setEmotivaEnabled(false);
    } catch (error: any) {
      console.error('Error creating shipment:', error);
      // Mostrar el error real con todos los detalles
      const errorMessage = error?.message || JSON.stringify(error) || 'Error al crear el envío. Verifica que tengas créditos suficientes.';
      alert(`Error: ${errorMessage}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4 md:p-6">
      <h2 className="text-xl font-bold mb-4">Nuevo Envío</h2>

      {/* Tabs */}
      <div className="border-b border-gray-200 mb-6">
        <nav className="flex space-x-4">
          <button
            onClick={() => setActiveTab('manual')}
            className={`py-2 px-1 border-b-2 font-medium text-sm transition-colors ${
              activeTab === 'manual'
                ? 'border-blue-500 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            Manual
          </button>
          <button
            onClick={() => setActiveTab('ocr')}
            className={`py-2 px-1 border-b-2 font-medium text-sm transition-colors ${
              activeTab === 'ocr'
                ? 'border-blue-500 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            OCR / Foto
          </button>
        </nav>
      </div>

      {/* Tab Content */}
      {activeTab === 'manual' ? (
        <div className="space-y-4">
          {/* Remitente */}
          <div className="border-b pb-4">
            <h3 className="text-sm font-semibold text-gray-700 mb-3">Remitente</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Nombre
                </label>
                <input
                  type="text"
                  value={formData.senderName}
                  onChange={(e) => handleInputChange('senderName', e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Teléfono
                </label>
                <input
                  type="tel"
                  value={formData.senderPhone}
                  onChange={(e) => handleInputChange('senderPhone', e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
            </div>
          </div>

          {/* Destinatario */}
          <div className="border-b pb-4">
            <h3 className="text-sm font-semibold text-gray-700 mb-3">Destinatario *</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Nombre *
                </label>
                <input
                  type="text"
                  value={formData.recipientName}
                  onChange={(e) => handleInputChange('recipientName', e.target.value)}
                  required
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Teléfono *
                </label>
                <input
                  type="tel"
                  value={formData.recipientPhone}
                  onChange={(e) => handleInputChange('recipientPhone', e.target.value)}
                  required
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Dirección *
                </label>
                <input
                  ref={addressInputRef}
                  type="text"
                  value={formData.recipientAddress}
                  onChange={(e) => handleInputChange('recipientAddress', e.target.value)}
                  required
                  placeholder="Escribe una dirección..."
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
                {mapsReady && (
                  <p className="text-xs text-gray-500 mt-1">
                    Comienza a escribir para ver sugerencias de direcciones
                  </p>
                )}
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Ciudad
                </label>
                <input
                  type="text"
                  value={formData.recipientCity}
                  onChange={(e) => handleInputChange('recipientCity', e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Peso (kg)
                </label>
                <input
                  type="number"
                  step="0.1"
                  value={formData.weight}
                  onChange={(e) => handleInputChange('weight', e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Contenido
                </label>
                <input
                  type="text"
                  value={formData.content}
                  onChange={(e) => handleInputChange('content', e.target.value)}
                  placeholder="Ej: Paquete pequeño, Documentos, etc."
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
            </div>
          </div>

          {/* Notas */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Notas
            </label>
            <textarea
              value={formData.notes}
              onChange={(e) => handleInputChange('notes', e.target.value)}
              rows={3}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              placeholder="Notas adicionales sobre el envío..."
            />
          </div>
        </div>
      ) : (
        <OCRUploader onDataExtracted={handleOCRData} />
      )}

      {/* Emotiva Toggle */}
      <div className="mt-6 pt-6 border-t border-gray-200">
        <label className="flex items-center space-x-2 cursor-pointer">
          <input
            type="checkbox"
            checked={emotivaEnabled}
            onChange={(e) => setEmotivaEnabled(e.target.checked)}
            className="w-5 h-5 text-blue-600 rounded focus:ring-blue-500"
          />
          <span className="text-sm font-medium text-gray-700">
            Agregar Emotiva +1 crédito
          </span>
        </label>

        {emotivaEnabled && (
          <div className="mt-3">
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Mensaje para el destinatario
            </label>
            <textarea
              value={formData.emotivaMessage}
              onChange={(e) => handleInputChange('emotivaMessage', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              rows={3}
              placeholder="Escribe un mensaje personalizado..."
            />
          </div>
        )}
      </div>

      {/* Submit Button */}
      <button
        onClick={handleSubmit}
        disabled={loading}
        className="w-full mt-6 bg-blue-600 text-white py-3 px-4 rounded-lg font-medium hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
      >
        {loading ? (
          <>
            <Loader2 className="w-5 h-5 animate-spin" />
            Creando envío...
          </>
        ) : (
          <>
            <Check className="w-5 h-5" />
            Crear envío — 1 crédito
          </>
        )}
      </button>

      {/* Mostrar URL del label Emotiva si existe */}
      {emotivaLabelUrl && (
        <div className="mt-6 p-4 bg-green-50 border border-green-200 rounded-lg">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="w-5 h-5 text-green-600 mt-0.5 flex-shrink-0" />
            <div className="flex-1">
              <h3 className="text-sm font-semibold text-green-900 mb-2">
                Etiqueta Emotiva creada
              </h3>
              <p className="text-xs text-green-700 mb-2">
                URL del label para imprimir o compartir:
              </p>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={emotivaLabelUrl}
                  readOnly
                  className="flex-1 px-3 py-2 text-sm bg-white border border-green-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
                />
                <button
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(emotivaLabelUrl);
                      alert('URL copiada al portapapeles');
                    } catch (error) {
                      console.error('Error copiando URL:', error);
                    }
                  }}
                  className="px-3 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors flex items-center gap-2"
                  title="Copiar URL"
                >
                  <Copy className="w-4 h-4" />
                </button>
              </div>
              <button
                onClick={() => setEmotivaLabelUrl(null)}
                className="mt-2 text-xs text-green-700 hover:text-green-900 underline"
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
