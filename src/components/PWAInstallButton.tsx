import React, { useState } from 'react';
import { Download, Share, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { BrandLogo } from './BrandLogo';

interface PWAInstallButtonProps {
  variant?: 'header' | 'login';
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  variant = 'header',
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    if (variant === 'login') {
      return (
        <button
          type="button"
          onClick={() => void install()}
          className="inline-flex items-center gap-2 h-10 px-4 text-xs font-bold text-[#1565D8] bg-white border-[1.5px] border-[#BCD5F5] hover:bg-[#E8F1FC] rounded-[12px] shadow-[0_4px_12px_rgba(21,101,216,0.08)] transition-colors"
        >
          <Download className="w-3.5 h-3.5" />
          <span>Pasang ke Layar Utama</span>
        </button>
      );
    }

    return (
      <button
        type="button"
        onClick={() => void install()}
        title="Pasang Elanor KPI ke Layar Utama (Homescreen)"
        className="h-9 sm:h-10 px-3 sm:px-3.5 inline-flex items-center gap-1.5 text-xs font-bold text-white bg-gradient-to-br from-[#1565D8] to-[#0E4CAD] hover:brightness-105 rounded-[10px] shadow-[0_4px_10px_rgba(21,101,216,0.24)] transition-all whitespace-nowrap shrink-0"
      >
        <Download className="w-3.5 h-3.5 shrink-0" />
        <span className="hidden sm:inline">Pasang</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          title="Cara pasang ke Layar Utama iPhone / iPad"
          className={
            variant === 'login'
              ? 'inline-flex items-center gap-2 h-10 px-4 text-xs font-bold text-[#1565D8] bg-white border-[1.5px] border-[#BCD5F5] hover:bg-[#E8F1FC] rounded-[12px] shadow-[0_4px_12px_rgba(21,101,216,0.08)] transition-colors'
              : 'h-9 sm:h-10 px-3 sm:px-3.5 inline-flex items-center gap-1.5 text-xs font-bold text-[#1565D8] bg-[#E8F1FC] border-[1.5px] border-[#BCD5F5] hover:bg-[#DCE9FA] rounded-[10px] transition-colors whitespace-nowrap shrink-0'
          }
        >
          <Smartphone className="w-3.5 h-3.5 shrink-0" />
          <span className={variant === 'login' ? '' : 'hidden sm:inline'}>
            Layar Utama
          </span>
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0D213A]/45 backdrop-blur-xs p-4">
            <div className="w-full max-w-sm v5-hero-card p-6 text-left">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <BrandLogo size="md" />
                  <div>
                    <h3 className="text-base font-bold text-[#0D213A]">
                      Pasang di iPhone / iPad
                    </h3>
                    <p className="text-xs text-[#566D8B]">
                      Elanor KPI · Tampilan Layar Penuh
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label="Tutup panduan"
                  className="p-1 text-[#566D8B] hover:text-[#0D213A]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <ol className="mt-4 space-y-2.5 text-xs sm:text-sm text-[#0D213A] bg-[#F7FAFF] border border-[#D8E5F3] rounded-[12px] p-4">
                <li className="flex items-start gap-2.5">
                  <span className="w-5 h-5 rounded-full bg-[#E8F1FC] text-[#1565D8] font-mono-num font-bold text-[11px] flex items-center justify-center shrink-0 mt-0.5">
                    1
                  </span>
                  <span>
                    Ketuk ikon{' '}
                    <strong className="inline-flex items-center gap-1 text-[#1565D8]">
                      <Share className="w-3.5 h-3.5" /> Bagikan (Share)
                    </strong>{' '}
                    di bilah Safari.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="w-5 h-5 rounded-full bg-[#E8F1FC] text-[#1565D8] font-mono-num font-bold text-[11px] flex items-center justify-center shrink-0 mt-0.5">
                    2
                  </span>
                  <span>
                    Gulir ke bawah lalu pilih{' '}
                    <strong>Tambah ke Layar Utama (Add to Home Screen)</strong>.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="w-5 h-5 rounded-full bg-[#E8F1FC] text-[#1565D8] font-mono-num font-bold text-[11px] flex items-center justify-center shrink-0 mt-0.5">
                    3
                  </span>
                  <span>
                    Ketuk <strong>Tambah</strong> — ikon Elanor akan tampil rapi
                    di homescreen Anda.
                  </span>
                </li>
              </ol>

              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="v5-btn-primary mt-4 w-full h-11 text-sm font-bold rounded-[12px]"
              >
                Mengerti
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};
