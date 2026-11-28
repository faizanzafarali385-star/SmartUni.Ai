import React, { useEffect, useState } from 'react';
import { Download, AlertCircle, Loader2 } from 'lucide-react';
import { generateQr, downloadQrPng } from '../../utils/qr';

interface QrCodeDisplayProps {
  data: string;
  size?: number;
  errorCorrectionLevel?: 'M' | 'Q' | 'H';
  fileName?: string;
  alt?: string;
  className?: string;
}

export const QrCodeDisplay: React.FC<QrCodeDisplayProps> = ({
  data,
  size = 240,
  errorCorrectionLevel = 'M',
  fileName = 'smartuni-qr.png',
  alt = 'Scannable QR Code',
  className = '',
}) => {
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);

    generateQr(data, { size: Math.max(200, size), errorCorrectionLevel })
      .then((url) => {
        if (!active) return;
        setQrDataUrl(url);
        setLoading(false);
      })
      .catch((err: any) => {
        if (!active) return;
        setQrDataUrl(null);
        setError(err?.message || 'Unable to generate QR code.');
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [data, size, errorCorrectionLevel]);

  return (
    <div className={`flex flex-col items-center gap-3 ${className}`}>
      <div className="w-full max-w-[240px] min-w-[200px] min-h-[200px] aspect-square bg-white rounded-2xl border-2 border-indigo-500/40 shadow-md p-2.5 flex items-center justify-center">
        {loading && (
          <div className="flex flex-col items-center gap-2 text-slate-400">
            <Loader2 className="w-6 h-6 animate-spin" />
            <span className="text-[11px] font-mono">Generating QR…</span>
          </div>
        )}

        {!loading && error && (
          <div className="flex flex-col items-center gap-2 text-rose-500 text-center px-3">
            <AlertCircle className="w-6 h-6" />
            <span className="text-xs font-medium">{error}</span>
          </div>
        )}

        {!loading && !error && qrDataUrl && (
          <img
            src={qrDataUrl}
            alt={alt}
            className="w-full h-full min-w-[200px] min-h-[200px] object-contain rounded-lg"
          />
        )}
      </div>

      {!loading && !error && qrDataUrl && (
        <button
          type="button"
          onClick={() => downloadQrPng(qrDataUrl, fileName)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 border border-slate-200 dark:border-slate-700 transition-colors cursor-pointer"
        >
          <Download className="w-3.5 h-3.5" />
          Download PNG
        </button>
      )}
    </div>
  );
};
