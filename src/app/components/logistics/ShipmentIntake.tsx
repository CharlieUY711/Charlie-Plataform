import { useState, useRef } from 'react';
import { Upload, X, Check, Loader2 } from 'lucide-react';
import { extractOCRFromImage, createShipment } from '../../services/logisticsService';
import { supabase } from '../../lib/supabase';
import type { OCRExtraction, Shipment } from '../../types/logistics';

interface ShipmentIntakeProps {
  courierId: string;
  onShipmentCreated?: (shipment: Shipment) => void;
  emotivaEnabled?: boolean;
  onEmotivaToggle?: (enabled: boolean) => void;
}

export const ShipmentIntake = ({
  courierId,
  onShipmentCreated,
  emotivaEnabled = false,
  onEmotivaToggle,
}: ShipmentIntakeProps) => {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [ocrData, setOcrData] = useState<OCRExtraction | null>(null);
  const [loading, setLoading] = useState(false);
  const [editing, setEditing] = useState(false);
  const [formData, setFormData] = useState({
    recipient_name: '',
    recipient_address: '',
    recipient_phone: '',
    recipient_content: '',
    sender_name: '',
    sender_phone: '',
    sender_email: '',
    emotiva_message: '',
  });
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileSelect = async (selectedFile: File) => {
    setFile(selectedFile);
    setLoading(true);

    // Crear preview
    if (selectedFile.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onload = (e) => {
        setPreview(e.target?.result as string);
      };
      reader.readAsDataURL(selectedFile);
    }

    // Extraer OCR
    try {
      const extraction = await extractOCRFromImage(selectedFile);
      if (extraction) {
        setOcrData(extraction);
        setFormData({
          recipient_name: extraction.recipient_name || '',
          recipient_address: extraction.recipient_address || '',
          recipient_phone: extraction.recipient_phone || '',
          recipient_content: extraction.recipient_content || '',
          sender_name: '',
          sender_phone: '',
          sender_email: '',
          emotiva_message: '',
        });
        setEditing(true);
      }
    } catch (error) {
      console.error('Error extracting OCR:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateShipment = async () => {
    if (!formData.recipient_name || !formData.recipient_address || !formData.recipient_phone) {
      alert('Por favor completa los datos del destinatario');
      return;
    }

    setLoading(true);

    try {
      // Subir imagen a Supabase Storage (si existe)
      let imageUrl = null;
      if (file) {
        if (!supabase) {
          throw new Error('Supabase no está inicializado');
        }
        const fileExt = file.name.split('.').pop();
        const fileName = `${Date.now()}.${fileExt}`;
        const { data: uploadData, error: uploadError } = await supabase.storage
          .from('remitos')
          .upload(fileName, file);

        if (!uploadError && uploadData) {
          const { data: urlData } = supabase.storage
            .from('remitos')
            .getPublicUrl(fileName);
          imageUrl = urlData.publicUrl;
        }
      }

      const shipment = await createShipment({
        courierId: courierId,
        recipientName: formData.recipient_name,
        recipientAddress: formData.recipient_address,
        recipientPhone: formData.recipient_phone,
        content: formData.recipient_content,
        senderName: formData.sender_name || undefined,
        senderPhone: formData.sender_phone || undefined,
        senderEmail: formData.sender_email || undefined,
        remito_image_url: imageUrl || undefined,
        emotiva_enabled: emotivaEnabled,
        emotiva_message: emotivaEnabled ? formData.emotiva_message : undefined,
        ocr_raw_data: ocrData?.raw_data,
        ocr_confidence: ocrData?.confidence,
        status: 'recibido',
        trackingCode: '', // Se generará automáticamente
        createdAt: new Date().toISOString(),
      } as any);

      if (shipment) {
        onShipmentCreated?.(shipment);
        // Reset form
        setFile(null);
        setPreview(null);
        setOcrData(null);
        setFormData({
          recipient_name: '',
          recipient_address: '',
          recipient_phone: '',
          recipient_content: '',
          sender_name: '',
          sender_phone: '',
          sender_email: '',
          emotiva_message: '',
        });
        setEditing(false);
      }
    } catch (error) {
      console.error('Error creating shipment:', error);
      alert('Error al crear el envío. Verifica que tengas créditos suficientes.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
      <h2 className="text-xl font-bold mb-4">Nuevo Envío</h2>

      {/* Upload Area */}
      {!file && (
        <div
          onClick={() => fileInputRef.current?.click()}
          className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center cursor-pointer hover:border-blue-500 transition-colors"
        >
          <Upload className="w-12 h-12 mx-auto text-gray-400 mb-4" />
          <p className="text-gray-600 mb-2">Sube una foto o PDF del remito</p>
          <p className="text-sm text-gray-500">El OCR extraerá automáticamente los datos</p>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*,.pdf"
            className="hidden"
            onChange={(e) => {
              const selectedFile = e.target.files?.[0];
              if (selectedFile) handleFileSelect(selectedFile);
            }}
          />
        </div>
      )}

      {/* Preview y Formulario */}
      {file && (
        <div className="space-y-4">
          {/* Preview de imagen */}
          {preview && (
            <div className="relative">
              <img src={preview} alt="Preview" className="w-full max-h-64 object-contain rounded-lg" />
              <button
                onClick={() => {
                  setFile(null);
                  setPreview(null);
                  setOcrData(null);
                  setEditing(false);
                }}
                className="absolute top-2 right-2 bg-red-500 text-white p-2 rounded-full hover:bg-red-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {loading && !editing && (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="w-8 h-8 animate-spin text-blue-500" />
              <span className="ml-2 text-gray-600">Extrayendo datos del remito...</span>
            </div>
          )}

          {/* Formulario de datos */}
          {editing && (
            <div className="space-y-4">
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <p className="text-sm text-blue-800">
                  <Check className="w-4 h-4 inline mr-2" />
                  Datos extraídos automáticamente. Revisa y corrige si es necesario.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Nombre del Destinatario *
                  </label>
                  <input
                    type="text"
                    value={formData.recipient_name}
                    onChange={(e) => setFormData({ ...formData, recipient_name: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Teléfono del Destinatario *
                  </label>
                  <input
                    type="tel"
                    value={formData.recipient_phone}
                    onChange={(e) => setFormData({ ...formData, recipient_phone: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    required
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Dirección del Destinatario *
                  </label>
                  <input
                    type="text"
                    value={formData.recipient_address}
                    onChange={(e) => setFormData({ ...formData, recipient_address: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    required
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Contenido del Envío
                  </label>
                  <input
                    type="text"
                    value={formData.recipient_content}
                    onChange={(e) => setFormData({ ...formData, recipient_content: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="Ej: Paquete pequeño, Documentos, etc."
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Nombre del Remitente
                  </label>
                  <input
                    type="text"
                    value={formData.sender_name}
                    onChange={(e) => setFormData({ ...formData, sender_name: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Teléfono del Remitente
                  </label>
                  <input
                    type="tel"
                    value={formData.sender_phone}
                    onChange={(e) => setFormData({ ...formData, sender_phone: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Email del Remitente
                  </label>
                  <input
                    type="email"
                    value={formData.sender_email}
                    onChange={(e) => setFormData({ ...formData, sender_email: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>
              </div>

              {/* Emotiva Toggle */}
              <div className="border-t pt-4">
                <label className="flex items-center space-x-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={emotivaEnabled}
                    onChange={(e) => onEmotivaToggle?.(e.target.checked)}
                    className="w-5 h-5 text-blue-600 rounded focus:ring-blue-500"
                  />
                  <span className="text-sm font-medium text-gray-700">
                    Agregar mensaje emotivo (+1 crédito adicional)
                  </span>
                </label>

                {emotivaEnabled && (
                  <div className="mt-3">
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Mensaje para el destinatario
                    </label>
                    <textarea
                      value={formData.emotiva_message}
                      onChange={(e) => setFormData({ ...formData, emotiva_message: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      rows={3}
                      placeholder="Escribe un mensaje personalizado..."
                    />
                  </div>
                )}
              </div>

              {/* Botón crear */}
              <button
                onClick={handleCreateShipment}
                disabled={loading}
                className="w-full bg-blue-600 text-white py-3 px-4 rounded-lg font-medium hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin mr-2" />
                    Creando envío...
                  </>
                ) : (
                  <>
                    <Check className="w-5 h-5 mr-2" />
                    Crear Envío
                  </>
                )}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
