import QRCode from 'qrcode';

export interface GenerateQrOptions {
  /** Minimum 200px per design requirement */
  size?: number;
  /** Error correction level: 'M', 'Q', or 'H' (defaults to 'M') */
  errorCorrectionLevel?: 'M' | 'Q' | 'H';
  margin?: number;
  darkColor?: string;
  lightColor?: string;
}

const MAX_QR_PAYLOAD_LENGTH = 1024;

/**
 * Generates a scannable QR code PNG Data URL from non-sensitive string data.
 * Uses error correction M+ and minimum 200x200 px dark-on-light rendering.
 */
export async function generateQr(
  data: string,
  options: GenerateQrOptions = {}
): Promise<string> {
  if (typeof data !== 'string' || data.trim().length === 0) {
    throw new Error('QR data cannot be empty.');
  }

  const normalized = data.trim();
  if (normalized.length > MAX_QR_PAYLOAD_LENGTH) {
    throw new Error(`QR payload exceeds ${MAX_QR_PAYLOAD_LENGTH} characters.`);
  }

  const width = Math.max(200, options.size ?? 240);
  const errorCorrectionLevel = options.errorCorrectionLevel ?? 'M';

  return QRCode.toDataURL(normalized, {
    width,
    margin: options.margin ?? 2,
    errorCorrectionLevel,
    color: {
      dark: options.darkColor ?? '#0f172a',
      light: options.lightColor ?? '#ffffff',
    },
  });
}

/**
 * Triggers a browser download of a QR PNG Data URL.
 */
export function downloadQrPng(dataUrl: string, fileName = 'smartuni-qr.png'): void {
  if (!dataUrl || !dataUrl.startsWith('data:image/png')) return;
  const link = document.createElement('a');
  link.href = dataUrl;
  link.download = fileName.endsWith('.png') ? fileName : `${fileName}.png`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
