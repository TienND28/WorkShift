import React, { createContext, useContext, useState, useCallback } from "react";
import { CheckCircle2, AlertTriangle, XCircle, Info, X } from "lucide-react";

export type ToastType = "success" | "warning" | "error" | "info" | "system";

export interface ToastMessage {
  id: string;
  type: ToastType;
  title?: string;
  message: string;
}

interface ToastContextType {
  showToast: (toast: Omit<ToastMessage, "id">) => void;
  showSuccess: (message: string, title?: string) => void;
  showWarning: (message: string, title?: string) => void;
  showError: (message: string, title?: string) => void;
  showInfo: (message: string, title?: string) => void;
  showSystem: (message: string, title?: string) => void;
}

const ToastContext = createContext<ToastContextType | undefined>(undefined);

export const ToastProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const removeToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(({ type, title, message }: Omit<ToastMessage, "id">) => {
    const id = Math.random().toString(36).substring(2, 9);
    setToasts((prev) => [...prev, { id, type, title, message }]);

    setTimeout(() => {
      removeToast(id);
    }, 4000);
  }, [removeToast]);

  const showSuccess = useCallback((message: string, title?: string) => {
    showToast({ type: "success", title: title || "Thành công", message });
  }, [showToast]);

  const showWarning = useCallback((message: string, title?: string) => {
    showToast({ type: "warning", title: title || "Cảnh báo", message });
  }, [showToast]);

  const showError = useCallback((message: string, title?: string) => {
    showToast({ type: "error", title: title || "Thất bại", message });
  }, [showToast]);

  const showInfo = useCallback((message: string, title?: string) => {
    showToast({ type: "info", title: title || "Thông tin", message });
  }, [showToast]);

  const showSystem = useCallback((message: string, title?: string) => {
    showToast({ type: "system", title: title || "Hệ thống WorkShift", message });
  }, [showToast]);

  return (
    <ToastContext.Provider value={{ showToast, showSuccess, showWarning, showError, showInfo, showSystem }}>
      {children}
      {/* Toast Container Top-Right */}
      <div className="fixed top-5 right-5 z-[9999] flex flex-col gap-2.5 max-w-sm w-full pointer-events-none px-3 sm:px-0">
        {toasts.map((t) => {
          const config = {
            success: {
              bg: "bg-emerald-50 border-emerald-300 text-emerald-950",
              badgeBg: "bg-action text-white",
              icon: <CheckCircle2 className="h-5 w-5 text-[#00B14F] shrink-0" />,
              border: "border-l-4 border-l-[#00B14F]",
            },
            warning: {
              bg: "bg-amber-50 border-amber-300 text-amber-950",
              badgeBg: "bg-amber-500 text-white",
              icon: <AlertTriangle className="h-5 w-5 text-amber-600 shrink-0" />,
              border: "border-l-4 border-l-amber-500",
            },
            error: {
              bg: "bg-rose-50 border-rose-300 text-rose-950",
              badgeBg: "bg-rose-600 text-white",
              icon: <XCircle className="h-5 w-5 text-rose-600 shrink-0" />,
              border: "border-l-4 border-l-rose-600",
            },
            info: {
              bg: "bg-blue-50 border-blue-300 text-blue-950",
              badgeBg: "bg-blue-600 text-white",
              icon: <Info className="h-5 w-5 text-blue-600 shrink-0" />,
              border: "border-l-4 border-l-blue-600",
            },
            system: {
              bg: "bg-slate-900 border-slate-700 text-slate-100",
              badgeBg: "bg-action text-white",
              icon: <Info className="h-5 w-5 text-[#00B14F] shrink-0" />,
              border: "border-l-4 border-l-[#00B14F]",
            },
          }[t.type];

          return (
            <div
              key={t.id}
              className={`pointer-events-auto flex items-start gap-3 p-3.5 rounded-xl border shadow-lg backdrop-blur-md transition-all duration-300 animate-in fade-in slide-in-from-top-2 ${config.bg} ${config.border}`}
            >
              <div className="mt-0.5">{config.icon}</div>
              <div className="flex-1 min-w-0">
                {t.title && (
                  <h4 className="text-xs font-bold tracking-tight mb-0.5">
                    {t.title}
                  </h4>
                )}
                <p className="text-xs font-medium leading-relaxed opacity-90 break-words">
                  {t.message}
                </p>
              </div>
              <button
                type="button"
                onClick={() => removeToast(t.id)}
                className="text-slate-400 hover:text-slate-700 p-0.5 rounded-lg transition shrink-0 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
};

export const useToast = () => {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error("useToast must be used within a ToastProvider");
  }
  return context;
};
