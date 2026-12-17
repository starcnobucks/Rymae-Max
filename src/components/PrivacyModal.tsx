import { useEffect } from 'react';
import { X } from 'lucide-react';

interface PrivacyModalProps {
  open: boolean;
  onClose: () => void;
}

export function PrivacyModal({ open, onClose }: PrivacyModalProps) {
  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-ink-black/85"
      role="dialog"
      aria-modal="true"
      aria-labelledby="privacy-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-comic-white text-ink-black border-4 border-ink-black comic-shadow-violet max-w-xl w-full overflow-hidden">
        <header className="flex items-start justify-between gap-4 p-6 bg-[var(--neon-primary)] border-b-4 border-ink-black">
          <div>
            <span className="font-label text-label-sm uppercase bg-ink-black text-[var(--neon-primary)] px-2.5 py-0.5 inline-block mb-2">
              DATA PROTECTION // PRIVACY NOTICE
            </span>
            <h2 id="privacy-modal-title" className="font-display text-headline-md uppercase">
              HOW RYMAE HANDLES ENQUIRIES
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close privacy notice"
            className="inline-flex items-center justify-center w-10 h-10 bg-comic-white border-4 border-ink-black cursor-pointer hover:bg-[var(--neon-secondary)] transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-electric-violet"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </header>
        <div className="p-6 flex flex-col gap-4 font-body text-body-md">
          <p>
            <strong>Data Collected:</strong> When you submit a project brief, we collect only your
            name, work email address, selected service interest, and project message.
          </p>
          <p>
            <strong>Purpose &amp; Storage:</strong> Your enquiry is transmitted securely to our
            server to evaluate and respond to your request. We do not sell your details, run
            third-party ad tracking, or store enquiries in browser storage.
          </p>
          <p>
            <strong>Security &amp; Retention:</strong> Access to submitted briefs is restricted to
            authenticated RYMAE administrators with multi-factor authentication. Security event
            logs redact personal enquiry text and expire automatically after 30 days.
          </p>
        </div>
        <footer className="flex items-center justify-end p-5 border-t-4 border-ink-black bg-comic-white">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2.5 bg-ink-black text-[var(--neon-primary)] border-2 border-ink-black font-label text-label-lg uppercase cursor-pointer hover:bg-electric-violet hover:text-comic-white transition-colors"
          >
            GOT IT
          </button>
        </footer>
      </div>
    </div>
  );
}
