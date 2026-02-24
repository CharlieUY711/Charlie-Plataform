import { useState } from 'react';
import { createLabel } from '../../services/emotivaService';
import { EmotivaTier, CreateLabelData } from '../../types/emotiva';
import { QRCodeSVG } from 'qrcode.react';
import jsPDF from 'jspdf';
import { Download, Heart, Mail, Shield, Sparkles } from 'lucide-react';

const TIER_INFO = {
  basic: {
    name: 'Basic',
    price: 0.5,
    description: 'Sin verificación de teléfono',
    icon: Mail,
  },
  plus: {
    name: 'Plus',
    price: 1.0,
    description: 'Verificación de teléfono requerida',
    icon: Shield,
  },
  premium: {
    name: 'Premium',
    price: 2.5,
    description: 'Verificación + mensaje editable hasta entrega',
    icon: Sparkles,
  },
};

export const LabelCreator = () => {
  const [formData, setFormData] = useState<CreateLabelData>({
    recipient_name: '',
    recipient_phone: '',
    message: '',
    sender_name_override: '',
    tier: 'basic',
    sender_email: '',
  });
  const [charCount, setCharCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [generatedToken, setGeneratedToken] = useState<string | null>(null);
  const [pdfUrl, setPdfUrl] = useState<string | null>(null);

  const handleInputChange = (field: keyof CreateLabelData, value: string) => {
    if (field === 'message') {
      if (value.length <= 300) {
        setFormData({ ...formData, [field]: value });
        setCharCount(value.length);
      }
    } else {
      setFormData({ ...formData, [field]: value });
    }
  };

  const handleTierChange = (tier: EmotivaTier) => {
    setFormData({ ...formData, tier });
  };

  const generatePDF = async (token: string, recipientName: string) => {
    const doc = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a6', // A6 es 105 x 148 mm
    });

    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();

    // Generar QR code como imagen
    const qrSize = 40; // 4cm = 40mm
    const qrX = (pageWidth - qrSize) / 2;
    const qrY = 30;

    // Crear QR
    const QRCode = await import('qrcode');
    const baseUrl = import.meta.env.VITE_PUBLIC_URL || 'http://localhost:8000';
    const qrDataUrl = await QRCode.toDataURL(
      `${baseUrl}/m/${token}`,
      { width: 200, margin: 1 }
    );

    // Agregar QR code
    doc.addImage(qrDataUrl, 'PNG', qrX, qrY, qrSize, qrSize);

    // Texto principal
    doc.setFontSize(14);
    doc.setFont('helvetica', 'bold');
    doc.text(`${recipientName}, escaneá este código.`, pageWidth / 2, qrY + qrSize + 15, {
      align: 'center',
    });

    // Subtexto
    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    doc.text('Tenemos un mensaje privado para vos.', pageWidth / 2, qrY + qrSize + 22, {
      align: 'center',
    });

    // Logo Emotiva (pequeño, esquina inferior derecha)
    doc.setFontSize(8);
    doc.setFont('helvetica', 'italic');
    doc.text('Emotiva', pageWidth - 15, pageHeight - 10, {
      align: 'right',
    });

    // Generar blob URL
    const pdfBlob = doc.output('blob');
    const url = URL.createObjectURL(pdfBlob);
    setPdfUrl(url);

    return pdfBlob;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.recipient_name || !formData.message) {
      alert('Por favor completá el nombre del destinatario y el mensaje');
      return;
    }

    setLoading(true);
    try {
      const { token } = await createLabel(formData);
      setGeneratedToken(token);
      await generatePDF(token, formData.recipient_name);
    } catch (error: any) {
      console.error('Error creating label:', error);
      const errorMessage = error?.message || JSON.stringify(error) || 'Error desconocido';
      alert(`Error al crear la etiqueta: ${errorMessage}`);
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadPDF = () => {
    if (pdfUrl) {
      const link = document.createElement('a');
      link.href = pdfUrl;
      link.download = `emotiva-${generatedToken}.pdf`;
      link.click();
    }
  };

  const baseUrl = import.meta.env.VITE_PUBLIC_URL || 'http://localhost:8000';
  const previewUrl = generatedToken 
    ? `${baseUrl}/m/${generatedToken}`
    : null;

  return (
    <div className="max-w-6xl mx-auto">
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-gray-900">Crear Etiqueta Emotiva</h2>
        <p className="text-gray-600 mt-1">
          Generá una etiqueta con mensaje privado para tus envíos
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Formulario */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Nombre del destinatario */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Nombre del destinatario <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={formData.recipient_name}
                onChange={(e) => handleInputChange('recipient_name', e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand focus:border-transparent"
                placeholder="Ej: María"
                required
              />
            </div>

            {/* Teléfono del destinatario */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Teléfono del destinatario (opcional)
              </label>
              <input
                type="tel"
                value={formData.recipient_phone}
                onChange={(e) => handleInputChange('recipient_phone', e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand focus:border-transparent"
                placeholder="+54 9 11 1234-5678"
              />
              <p className="text-xs text-gray-500 mt-1">
                Habilitá los planes Plus/Premium con verificación de teléfono
              </p>
            </div>

            {/* Mensaje privado */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Mensaje privado <span className="text-red-500">*</span>
              </label>
              <textarea
                value={formData.message}
                onChange={(e) => handleInputChange('message', e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand focus:border-transparent resize-none"
                rows={6}
                placeholder="Escribí tu mensaje aquí..."
                required
                maxLength={300}
              />
              <div className="flex justify-between items-center mt-1">
                <p className="text-xs text-gray-500">
                  Máximo 300 caracteres
                </p>
                <p className={`text-xs ${charCount > 280 ? 'text-orange-500' : 'text-gray-500'}`}>
                  {charCount}/300
                </p>
              </div>
            </div>

            {/* Nombre del remitente (override) */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Nombre del remitente (opcional)
              </label>
              <input
                type="text"
                value={formData.sender_name_override}
                onChange={(e) => handleInputChange('sender_name_override', e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand focus:border-transparent"
                placeholder="Dejar vacío para usar 'Alguien'"
              />
            </div>

            {/* Email del remitente */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Tu email (para notificaciones)
              </label>
              <input
                type="email"
                value={formData.sender_email}
                onChange={(e) => handleInputChange('sender_email', e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand focus:border-transparent"
                placeholder="tu@email.com"
              />
            </div>

            {/* Selector de tier */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-3">
                Plan
              </label>
              <div className="grid grid-cols-3 gap-3">
                {(['basic', 'plus', 'premium'] as EmotivaTier[]).map((tier) => {
                  const info = TIER_INFO[tier];
                  const Icon = info.icon;
                  const isSelected = formData.tier === tier;
                  const isDisabled = tier !== 'basic' && !formData.recipient_phone;

                  return (
                    <button
                      key={tier}
                      type="button"
                      onClick={() => !isDisabled && handleTierChange(tier)}
                      disabled={isDisabled}
                      className={`p-4 border-2 rounded-lg text-left transition-all ${
                        isSelected
                          ? 'border-brand bg-brand/5'
                          : 'border-gray-200 hover:border-gray-300'
                      } ${isDisabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
                    >
                      <div className="flex items-center gap-2 mb-2">
                        <Icon className="w-4 h-4 text-brand" />
                        <span className="font-semibold text-sm">{info.name}</span>
                      </div>
                      <div className="text-lg font-bold text-gray-900">
                        ${info.price.toFixed(2)}
                      </div>
                      <div className="text-xs text-gray-600 mt-1">
                        {info.description}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Botón generar */}
            <button
              type="submit"
              disabled={loading || !formData.recipient_name || !formData.message}
              className="w-full bg-brand text-white py-3 px-4 rounded-lg font-medium hover:bg-brand/90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {loading ? (
                <>
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  Generando...
                </>
              ) : (
                <>
                  <Heart className="w-5 h-5" />
                  Generar etiqueta
                </>
              )}
            </button>
          </form>
        </div>

        {/* Preview */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Vista previa</h3>
          
          {previewUrl ? (
            <div className="space-y-4">
              <div className="bg-gray-50 rounded-lg p-6 border-2 border-dashed border-gray-300">
                <div className="flex flex-col items-center justify-center space-y-4">
                  <div className="bg-white p-4 rounded-lg">
                    <QRCodeSVG value={previewUrl} size={120} />
                  </div>
                  <div className="text-center">
                    <p className="font-semibold text-gray-900">
                      {formData.recipient_name || 'Nombre'}, escaneá este código.
                    </p>
                    <p className="text-sm text-gray-600 mt-1">
                      Tenemos un mensaje privado para vos.
                    </p>
                  </div>
                  <div className="text-xs text-gray-400 text-right w-full">
                    Emotiva
                  </div>
                </div>
              </div>

              {pdfUrl && (
                <button
                  onClick={handleDownloadPDF}
                  className="w-full bg-brand text-white py-2 px-4 rounded-lg font-medium hover:bg-brand/90 transition-colors flex items-center justify-center gap-2"
                >
                  <Download className="w-4 h-4" />
                  Descargar PDF
                </button>
              )}

              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <p className="text-sm text-blue-900">
                  <strong>Token:</strong> {generatedToken}
                </p>
                <p className="text-xs text-blue-700 mt-2">
                  Guardá este token para rastrear el estado de tu etiqueta
                </p>
              </div>
            </div>
          ) : (
            <div className="bg-gray-50 rounded-lg p-6 border-2 border-dashed border-gray-300 min-h-[300px] flex items-center justify-center">
              <div className="text-center text-gray-400">
                <Heart className="w-12 h-12 mx-auto mb-2 opacity-50" />
                <p>La vista previa aparecerá aquí</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
