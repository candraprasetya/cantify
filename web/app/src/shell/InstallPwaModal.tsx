import { PlusSquare, Share, Smartphone, X } from 'lucide-react';
import { createPortal } from 'react-dom';
import { LogoMark } from '@/components/icons/LogoMark';

export function InstallPwaModal({
  open,
  onClose,
  isIos,
}: {
  open: boolean;
  onClose: () => void;
  isIos: boolean;
}) {
  if (!open) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-(--z-modal) flex items-center justify-center bg-black/65 p-4 backdrop-blur-xl animate-[fade-in_0.2s_ease-out]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="cantify-install-title"
      onClick={onClose}
    >
      <div
        className="liquid-glass liquid-rise w-full max-w-[400px] overflow-hidden rounded-[24px] p-6 shadow-[0_24px_60px_rgba(0,0,0,0.45)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <LogoMark size={24} className="text-key" />
            <h2 id="cantify-install-title" className="font-[Montserrat,DM_Sans,sans-serif] text-[19px] font-medium text-primary">
              Install Cantify
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="grid size-8 place-items-center rounded-full text-secondary hover:bg-quinary hover:text-primary"
          >
            <X size={16} />
          </button>
        </div>

        <p className="mb-4 text-[13px] leading-[1.55] text-secondary">
          {isIos
            ? 'Install Cantify on your iPhone or iPad for full-screen playback and quick Home Screen access:'
            : 'Install Cantify as an app on your device for full-screen playback and quick Home Screen access:'}
        </p>

        {isIos ? (
          <ol className="space-y-3 rounded-[16px] border border-divider bg-quinary/40 p-4 text-[13px] text-primary">
            <li className="flex items-start gap-3">
              <span className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-full bg-key-bg text-[12px] font-semibold text-white">1</span>
              <span>
                Tap the <strong className="font-medium">Share</strong> button{' '}
                <Share size={14} className="inline -translate-y-0.5 text-key" /> in Safari&apos;s toolbar.
              </span>
            </li>
            <li className="flex items-start gap-3">
              <span className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-full bg-key-bg text-[12px] font-semibold text-white">2</span>
              <span>
                Scroll down and tap <strong className="font-medium">Add to Home Screen</strong>{' '}
                <PlusSquare size={14} className="inline -translate-y-0.5 text-key" />.
              </span>
            </li>
            <li className="flex items-start gap-3">
              <span className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-full bg-key-bg text-[12px] font-semibold text-white">3</span>
              <span>
                Tap <strong className="font-medium">Add</strong> in the top-right corner.
              </span>
            </li>
          </ol>
        ) : (
          <div className="flex items-start gap-3 rounded-[16px] border border-divider bg-quinary/40 p-4 text-[13px] text-primary">
            <Smartphone size={18} className="mt-0.5 shrink-0 text-key" />
            <span>
              Open your browser menu (<strong className="font-medium">⋮</strong>) and tap{' '}
              <strong className="font-medium">Install app</strong> or <strong className="font-medium">Add to Home screen</strong>.
            </span>
          </div>
        )}

        <button
          type="button"
          onClick={onClose}
          className="mt-5 w-full rounded-[9999px] bg-pill-bg py-2.5 text-[14px] font-semibold text-pill transition-transform active:scale-[0.98]"
        >
          Got it
        </button>
      </div>
    </div>,
    document.body
  );
}
