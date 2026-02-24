import { useState, useRef } from 'react';
import { Upload, Loader2, X, Check, AlertCircle } from 'lucide-react';
import { callVisionOCR, parseOCRText } from '../../lib/googleAPIs';
import * as pdfjsLib from 'pdfjs-dist';

interface OCRUploaderProps {
  onDataExtracted?: (data: {
    recipientName?: string;
    recipientAddress?: string;
    recipientPhone?: string;
    recipientCity?: string;
    content?: string;
  }) => void;
}

export const OCRUploader = ({ onDataExtracted }: OCRUploaderProps) => {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [extractedData, setExtractedData] = useState<{
    recipientName?: string;
    recipientAddress?: string;
    recipientPhone?: string;
    recipientCity?: string;
    content?: string;
  } | null>(null);
  const [editing, setEditing] = useState(false);
  const [, setShowManualForm] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const convertPDFToImage = async (file: File): Promise<string> => {
    try {
      // Configurar el worker de pdf.js una sola vez
      // Usar unpkg con la versión exacta instalada (5.4.624)
      if (!pdfjsLib.GlobalWorkerOptions.workerSrc || 
          pdfjsLib.GlobalWorkerOptions.workerSrc.includes('cdnjs') || 
          pdfjsLib.GlobalWorkerOptions.workerSrc.includes('Failed')) {
        pdfjsLib.GlobalWorkerOptions.workerSrc = `https://unpkg.com/pdfjs-dist@5.4.624/build/pdf.worker.min.mjs`;
      }

      const arrayBuffer = await file.arrayBuffer();
      const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
      const page = await pdf.getPage(1); // Primera página

      const viewport = page.getViewport({ scale: 2.0 });
      const canvas = document.createElement('canvas');
      const context = canvas.getContext('2d');
      
      if (!context) {
        throw new Error('No se pudo crear el contexto del canvas');
      }

      canvas.height = viewport.height;
      canvas.width = viewport.width;

      await page.render({
        canvasContext: context,
        viewport: viewport,
        canvas: canvas,
      }).promise;

      const imageData = canvas.toDataURL('image/png');
      return imageData;
    } catch (error: any) {
      throw new Error(`Error al convertir PDF a imagen: ${error.message || 'Error desconocido'}`);
    }
  };

  const handleFileSelect = async (selectedFile: File) => {
    setFile(selectedFile);
    setLoading(true);
    setEditing(false);
    setError(null);
    setShowManualForm(false);

    let base64Image: string;

    try {
      // Si es PDF, convertirlo a imagen
      if (selectedFile.type === 'application/pdf') {
        base64Image = await convertPDFToImage(selectedFile);
        setPreview(base64Image);
      } 
      // Si es imagen, leerla directamente
      else if (selectedFile.type.startsWith('image/')) {
        base64Image = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = (e) => {
            const result = e.target?.result as string;
            setPreview(result);
            resolve(result);
          };
          reader.onerror = () => {
            reject(new Error('Error al leer el archivo'));
          };
          reader.readAsDataURL(selectedFile);
        });
      } else {
        setError('Solo se admiten archivos de imagen (JPG, PNG, etc.) o PDF');
        setLoading(false);
        return;
      }
    } catch (error: any) {
      console.error('Error procesando archivo:', error);
      setError(`Error al procesar el archivo: ${error.message || 'Error desconocido'}`);
      setLoading(false);
      return;
    }

    // Llamar a Vision OCR
    try {
      const ocrText = await callVisionOCR(base64Image);
      
      if (!ocrText || ocrText.trim().length === 0) {
        throw new Error('No se pudo extraer texto de la imagen');
      }

      // Parsear el texto extraído
      const parsedData = parseOCRText(ocrText);
      
      const extracted = {
        recipientName: parsedData.name,
        recipientAddress: parsedData.address,
        recipientPhone: parsedData.phone,
        recipientCity: parsedData.city,
        content: '', // El contenido generalmente no se extrae del OCR
      };
      
      setExtractedData(extracted);
      setEditing(true);
      onDataExtracted?.(extracted);
    } catch (error) {
      console.error('Error extracting OCR:', error);
      setError('Error al extraer datos del remito. Puedes completar el formulario manualmente.');
      setShowManualForm(true);
      // Inicializar datos vacíos para el formulario manual
      setExtractedData({
        recipientName: '',
        recipientAddress: '',
        recipientPhone: '',
        recipientCity: '',
        content: '',
      });
      setEditing(true);
    } finally {
      setLoading(false);
    }
  };

  const handleDataChange = (field: string, value: string) => {
    if (!extractedData) return;
    const updated = { ...extractedData, [field]: value };
    setExtractedData(updated);
    onDataExtracted?.(updated);
  };

  const handleConfirm = () => {
    if (extractedData && onDataExtracted) {
      onDataExtracted(extractedData);
    }
  };

  return (
    <div className="space-y-4">
      {/* Upload Zone */}
      {!file && (
        <div
          onClick={() => fileInputRef.current?.click()}
          className="border-2 border-dashed border-gray-300 rounded-lg p-8 md:p-12 text-center cursor-pointer hover:border-blue-500 transition-colors"
        >
          <Upload className="w-12 h-12 mx-auto text-gray-400 mb-4" />
          <p className="text-gray-600 mb-2 font-medium">Sube una foto o PDF del remito</p>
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

      {/* Preview */}
      {file && preview && (
        <div className="relative">
          {file.type === 'application/pdf' ? (
            <div className="w-full max-h-64 border border-gray-300 rounded-lg p-4 bg-gray-50 flex items-center justify-center">
              <div className="text-center">
                <p className="text-sm text-gray-600 mb-2">📄 PDF: {file.name}</p>
                <p className="text-xs text-gray-500">Primera página convertida a imagen para OCR</p>
                <img
                  src={preview}
                  alt="PDF Preview"
                  className="mt-2 max-h-48 object-contain rounded"
                />
              </div>
            </div>
          ) : (
            <img
              src={preview}
              alt="Preview"
              className="w-full max-h-64 object-contain rounded-lg border border-gray-300"
            />
          )}
          <button
            onClick={() => {
              setFile(null);
              setPreview(null);
              setExtractedData(null);
              setEditing(false);
            }}
            className="absolute top-2 right-2 bg-red-500 text-white p-2 rounded-full hover:bg-red-600 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Loading State */}
      {loading && (
        <div className="flex items-center justify-center py-8">
          <Loader2 className="w-8 h-8 animate-spin text-blue-500" />
          <span className="ml-2 text-gray-600">Analizando documento...</span>
        </div>
      )}

      {/* Error State */}
      {error && (
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-5 h-5 text-yellow-600" />
            <p className="text-sm text-yellow-800">{error}</p>
          </div>
        </div>
      )}

      {/* Extracted Data Preview (Editable) */}
      {extractedData && editing && (
        <div className="space-y-4">
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <div className="flex items-center gap-2">
              <Check className="w-4 h-4 text-blue-600" />
              <p className="text-sm text-blue-800 font-medium">
                Datos extraídos automáticamente. Revisa y corrige si es necesario.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Nombre del Destinatario
              </label>
              <input
                type="text"
                value={extractedData.recipientName || ''}
                onChange={(e) => handleDataChange('recipientName', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Teléfono del Destinatario
              </label>
              <input
                type="tel"
                value={extractedData.recipientPhone || ''}
                onChange={(e) => handleDataChange('recipientPhone', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Dirección del Destinatario
              </label>
              <input
                type="text"
                value={extractedData.recipientAddress || ''}
                onChange={(e) => handleDataChange('recipientAddress', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Ciudad
              </label>
              <input
                type="text"
                value={extractedData.recipientCity || ''}
                onChange={(e) => handleDataChange('recipientCity', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Contenido
              </label>
              <input
                type="text"
                value={extractedData.content || ''}
                onChange={(e) => handleDataChange('content', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
          </div>

          <button
            onClick={handleConfirm}
            className="w-full bg-blue-600 text-white py-2 px-4 rounded-lg font-medium hover:bg-blue-700 transition-colors flex items-center justify-center gap-2"
          >
            <Check className="w-4 h-4" />
            Confirmar datos extraídos
          </button>
        </div>
      )}
    </div>
  );
};
