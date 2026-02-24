import jsPDF from 'jspdf';
import QRCode from 'qrcode';
import type { Shipment } from '../types/logistics';
import type { Courier } from '../types/logistics';

export async function generateShipmentLabel(
  shipment: Shipment,
  courier: Courier
): Promise<string> {
  // Crear PDF en tamaño A6 (105 x 148 mm)
  const pdf = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: [105, 148], // A6
  });

  const pageWidth = 105;
  const margin = 5;
  const contentWidth = pageWidth - margin * 2;

  // Logo del courier (si existe)
  if (courier.logo_url) {
    try {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.src = courier.logo_url;
      await new Promise((resolve) => {
        img.onload = resolve;
        img.onerror = resolve; // Continuar aunque falle
      });
      
      if (img.complete && img.naturalWidth > 0) {
        const logoHeight = 15;
        const logoWidth = (img.naturalWidth / img.naturalHeight) * logoHeight;
        pdf.addImage(
          img.src,
          'PNG',
          margin,
          margin,
          Math.min(logoWidth, contentWidth),
          logoHeight
        );
      }
    } catch (error) {
      console.error('Error loading logo:', error);
    }
  }

  // Nombre del courier
  let yPos = margin + 20;
  pdf.setFontSize(12);
  pdf.setFont('helvetica', 'bold');
  pdf.text(courier.name, margin, yPos);

  // Línea separadora
  yPos += 5;
  pdf.setDrawColor(200, 200, 200);
  pdf.line(margin, yPos, pageWidth - margin, yPos);
  yPos += 5;

  // Destinatario (grande y legible)
  pdf.setFontSize(16);
  pdf.setFont('helvetica', 'bold');
  pdf.text('DESTINATARIO:', margin, yPos);
  yPos += 7;

  pdf.setFontSize(14);
  pdf.setFont('helvetica', 'normal');
  const recipientLines = pdf.splitTextToSize(shipment.recipient_name || shipment.recipient_name || '', contentWidth);
  pdf.text(recipientLines, margin, yPos);
  yPos += recipientLines.length * 6;

  // Dirección
  yPos += 3;
  pdf.setFontSize(12);
  const addressLines = pdf.splitTextToSize(shipment.recipient_address || shipment.recipient_address || '', contentWidth);
  pdf.text(addressLines, margin, yPos);
  yPos += addressLines.length * 5;

  // Teléfono
  yPos += 3;
  pdf.setFontSize(10);
  pdf.text(`Tel: ${shipment.recipient_phone}`, margin, yPos);
  yPos += 5;

  // Contenido (si existe)
  if (shipment.recipient_content) {
    yPos += 2;
    pdf.setFontSize(9);
    pdf.setFont('helvetica', 'italic');
    pdf.text(`Contenido: ${shipment.recipient_content}`, margin, yPos);
    yPos += 5;
  }

  // QR de tracking
  yPos += 5;
  const qrSize = 30;
  const qrX = pageWidth - margin - qrSize;
  const qrY = yPos;

  try {
    const baseUrl = import.meta.env.VITE_PUBLIC_URL || 'http://localhost:8000';
    const trackingUrl = `${baseUrl}/t/${shipment.tracking_code}`;
    const qrDataUrl = await QRCode.toDataURL(trackingUrl, {
      width: qrSize * 4, // 4x para mejor calidad
      margin: 1,
    });

    pdf.addImage(qrDataUrl, 'PNG', qrX, qrY, qrSize, qrSize);
  } catch (error) {
    console.error('Error generating QR:', error);
  }

  // Código de tracking
  yPos += qrSize + 3;
  pdf.setFontSize(10);
  pdf.setFont('helvetica', 'bold');
  pdf.text(`#${shipment.tracking_code}`, qrX, yPos, {
    align: 'center',
    maxWidth: qrSize,
  });

  // QR de Emotiva (si está activo)
  if (shipment.emotiva_enabled && shipment.emotiva_qr_url) {
    yPos += 8;
    const emotivaQrSize = 20;
    const emotivaQrX = pageWidth - margin - emotivaQrSize;
    
    try {
      const emotivaQrDataUrl = await QRCode.toDataURL(shipment.emotiva_qr_url, {
        width: emotivaQrSize * 4,
        margin: 1,
      });

      pdf.addImage(emotivaQrDataUrl, 'PNG', emotivaQrX, yPos, emotivaQrSize, emotivaQrSize);
      
      // Texto de Emotiva
      yPos += emotivaQrSize + 2;
      pdf.setFontSize(8);
      pdf.setFont('helvetica', 'normal');
      const emotivaText = `${shipment.recipient_name}, tenemos un mensaje para vos`;
      const emotivaLines = pdf.splitTextToSize(emotivaText, emotivaQrSize);
      pdf.text(emotivaLines, emotivaQrX, yPos, {
        align: 'center',
        maxWidth: emotivaQrSize,
      });
    } catch (error) {
      console.error('Error generating Emotiva QR:', error);
    }
  }

  // Generar blob URL
  const pdfBlob = pdf.output('blob');
  const url = URL.createObjectURL(pdfBlob);

  return url;
}

export async function downloadLabel(url: string, filename: string) {
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
