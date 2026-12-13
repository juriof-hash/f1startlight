import React, { useState } from 'react';
import { Download, Share, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export const PWAInstallButton: React.FC = () => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => void install()}
        className="min-h-[40px] px-3 py-1.5 rounded-lg bg-[#E10600] hover:bg-[#F31812] text-xs sm:text-sm font-semibold text-white flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
      >
        <Download className="w-4 h-4" aria-hidden="true" />
        <span>앱 설치</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className="min-h-[40px] px-3 py-1.5 rounded-lg bg-[#161920] hover:bg-[#1E222C] border border-white/10 text-xs sm:text-sm font-medium text-zinc-200 flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
        >
          <Download className="w-4 h-4 text-[#E10600]" aria-hidden="true" />
          <span>앱 설치</span>
        </button>

        {showIOSGuide && (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="ios-install-title"
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
          >
            <div className="w-full max-w-sm rounded-2xl bg-[#161920] border border-white/10 p-6 shadow-2xl">
              <div className="flex items-center justify-between gap-4">
                <h2 id="ios-install-title" className="text-base font-bold text-white">
                  아이폰·아이패드 앱 설치 안내
                </h2>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label="닫기"
                  className="min-h-[36px] min-w-[36px] rounded-lg flex items-center justify-center text-zinc-400 hover:text-white hover:bg-white/5 cursor-pointer"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
              <ol className="mt-3 space-y-2 text-sm text-zinc-300 leading-relaxed">
                <li className="flex items-center gap-2">
                  <span>1. Safari 하단의</span>
                  <Share className="w-4 h-4 text-zinc-100 shrink-0" aria-hidden="true" />
                  <strong className="text-white">공유</strong>
                  <span>버튼을 누르세요.</span>
                </li>
                <li>
                  2. 아래로 내려 <strong className="text-white">홈 화면에 추가</strong>를 누르세요.
                </li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-5 w-full min-h-[44px] rounded-xl bg-[#E10600] hover:bg-[#F31812] text-sm font-semibold text-white transition-colors cursor-pointer"
              >
                확인
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};
