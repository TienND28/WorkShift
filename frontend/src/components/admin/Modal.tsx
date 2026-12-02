import { useEffect, useId, useRef, type ReactNode } from "react";
import { Button } from "@/components/ui/Button";

interface ModalProps {
  open: boolean;
  title: ReactNode;
  children: ReactNode;
  onClose: () => void;
  onSubmit?: () => void;
  submitLabel?: string;
  loading?: boolean;
  danger?: boolean;
  className?: string;
}

export function Modal({
  open,
  title,
  className = "",
  children,
  onClose,
  onSubmit,
  submitLabel = "Lưu",
  loading,
  danger,
}: ModalProps) {
  const titleId = useId();
  const dialog = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement as HTMLElement | null;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    dialog.current?.focus();
    const keydown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
      }
      if (event.key !== "Tab") return;
      const controls = dialog.current?.querySelectorAll<HTMLElement>(
        'button:not(:disabled), a[href], input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex="0"]',
      );
      if (!controls?.length) {
        event.preventDefault();
        return;
      }
      const first = controls[0]!,
        last = controls[controls.length - 1]!;
      if (
        event.shiftKey &&
        (document.activeElement === first ||
          document.activeElement === dialog.current)
      ) {
        event.preventDefault();
        last.focus();
      } else if (
        !event.shiftKey &&
        (document.activeElement === last ||
          document.activeElement === dialog.current)
      ) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", keydown);
    return () => {
      document.removeEventListener("keydown", keydown);
      document.body.style.overflow = overflow;
      previous?.focus();
    };
  }, [open, onClose]);
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <button
        type="button"
        className="absolute inset-0 bg-neutral-900/40 "
        aria-label="Đóng"
        onClick={onClose}
      />
      <div
        role="dialog"
        ref={dialog}
        tabIndex={-1}
        aria-labelledby={titleId}
        aria-modal="true"
        className={`relative z-10 max-h-[90dvh] w-full max-w-md overflow-y-auto rounded-2xl border border-[#e6e1d2] bg-white p-6 shadow-lg outline-none sm:p-8 ${className}`}
      >
        <h2 id={titleId} className="text-lg font-bold text-neutral-900">
          {title}
        </h2>
        <div className="mt-4 space-y-4">{children}</div>
        <div className="mt-6 flex justify-end gap-2">
          {onSubmit ? (
            <Button
              onClick={onSubmit}
              loading={loading}
              className={
                danger
                  ? "!bg-red-600 hover:!bg-red-700"
                  : "!bg-teal-600 hover:!bg-teal-700 !rounded-xl"
              }
            >
              {submitLabel}
            </Button>
          ) : null}
        </div>
      </div>
    </div>
  );
}
