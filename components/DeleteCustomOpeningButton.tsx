'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { AnimatePresence, motion } from 'motion/react';
import { AlertTriangle, Trash2, X } from 'lucide-react';
import { toast } from 'sonner';
import { deleteCustomOpening } from '@/lib/custom-openings';

type DeleteCustomOpeningButtonProps = {
  openingId: string;
  openingName?: string;
  /** Redirect after deleting (e.g. '/' or '/custom') */
  redirectTo?: string;
  /** 'button' = standard danger button, 'icon' = compact icon button for cards */
  variant?: 'button' | 'icon';
  size?: 'sm' | 'md';
  className?: string;
};

export default function DeleteCustomOpeningButton({
  openingId,
  openingName,
  redirectTo,
  variant = 'button',
  size = 'md',
  className = '',
}: DeleteCustomOpeningButtonProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;

    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape' && !busy) setOpen(false);
    }

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, busy]);

  function handleOpen(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    setOpen(true);
  }

  function handleConfirm(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();

    if (busy) return;
    setBusy(true);

    try {
      deleteCustomOpening(openingId);
      toast.success('Custom opening deleted', {
        description: openingName
          ? `"${openingName}" was removed.`
          : 'The custom opening was removed.',
      });

      setOpen(false);

      if (redirectTo) {
        router.replace(redirectTo);
      }
    } catch {
      toast.error('Could not delete custom opening');
    } finally {
      setBusy(false);
    }
  }

  const sizeClasses =
    size === 'sm'
      ? 'px-3 py-2 text-xs'
      : 'px-3.5 py-2.5 text-sm';

  return (
    <>
      {variant === 'icon' ? (
        <button
          type="button"
          onClick={handleOpen}
          className={`inline-flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-[10px] border border-[#C66B62]/35 bg-[#C66B62]/5 text-[#C66B62] transition-colors hover:border-[#C66B62]/55 hover:bg-[#C66B62]/12 ${className}`}
          aria-label="Delete custom opening"
          title="Delete custom opening"
        >
          <Trash2 size={16} />
        </button>
      ) : (
        <button
          type="button"
          onClick={handleOpen}
          className={`inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-[10px] border border-[#C66B62]/35 bg-[#C66B62]/5 font-semibold text-[#C66B62] transition-colors hover:border-[#C66B62]/55 hover:bg-[#C66B62]/12 ${sizeClasses} ${className}`}
        >
          <Trash2 size={size === 'sm' ? 14 : 15} />
          Delete
        </button>
      )}

      <AnimatePresence>
        {open && (
          <motion.div
            className="fixed inset-0 z-[120] flex items-center justify-center bg-[#1a1f1b]/50 px-4 backdrop-blur-sm"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              if (!busy) setOpen(false);
            }}
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-labelledby="delete-custom-modal-title"
              className="relative w-full max-w-[420px] rounded-[18px] border border-[#E3E0D7] bg-white p-6 shadow-[0_20px_50px_rgba(48,58,52,0.2)]"
              initial={{ opacity: 0, scale: 0.95, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 12 }}
              transition={{ duration: 0.2 }}
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
              }}
            >
              <button
                type="button"
                onClick={() => {
                  if (!busy) setOpen(false);
                }}
                disabled={busy}
                className="absolute top-4 right-4 grid place-items-center rounded-lg p-1.5 text-[#707970] transition-colors hover:bg-[#EAECE5] hover:text-[#303A34] disabled:opacity-40"
                aria-label="Close"
              >
                <X size={17} />
              </button>

              <div className="mb-4 flex items-center gap-3">
                <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-[#C66B62]/12 text-[#C66B62]">
                  <AlertTriangle size={22} />
                </div>
                <div>
                  <h2
                    id="delete-custom-modal-title"
                    className="text-lg font-bold text-[#303A34]"
                  >
                    Delete custom opening?
                  </h2>
                  <p className="text-xs text-[#707970]">
                    This action cannot be undone.
                  </p>
                </div>
              </div>

              <p className="mb-6 text-sm leading-relaxed text-[#707970]">
                {openingName ? (
                  <>
                    <strong className="text-[#303A34]">
                      &ldquo;{openingName}&rdquo;
                    </strong>{' '}
                    will be permanently removed from your saved custom openings.
                  </>
                ) : (
                  'This custom opening will be permanently removed from your saved custom openings.'
                )}
              </p>

              <div className="flex flex-wrap justify-end gap-2.5">
                <button
                  type="button"
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    if (!busy) setOpen(false);
                  }}
                  disabled={busy}
                  className="inline-flex items-center justify-center rounded-[10px] border border-[#E3E0D7] bg-white px-4 py-2.5 text-sm font-semibold text-[#303A34] transition-colors hover:bg-[#EAECE5] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Cancel
                </button>

                <button
                  type="button"
                  onClick={handleConfirm}
                  disabled={busy}
                  className="inline-flex items-center justify-center gap-2 rounded-[10px] border border-[#C66B62] bg-[#C66B62] px-4 py-2.5 text-sm font-semibold text-white shadow-[0_6px_16px_rgba(198,107,98,0.28)] transition-colors hover:border-[#b25a51] hover:bg-[#b25a51] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Trash2 size={15} />
                  {busy ? 'Deleting…' : 'Yes, delete'}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}