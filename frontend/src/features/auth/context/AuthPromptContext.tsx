import { useCallback, useMemo, useState, type ReactNode } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Modal } from "@/components/admin/Modal";
import { GoogleSignInButton } from "@/features/auth/components/GoogleSignInButton";
import { useAuth } from "@/features/auth/hooks/useAuth";
import {
  requiredProfileForPath,
  safeReturnPath,
} from "@/features/auth/lib/navigation";
import type { AuthUser, ProfileType } from "@/features/auth/types/auth.types";
import { PasswordAccessForm } from "@/features/auth/components/PasswordAccessForm";
import { WorkShiftLogo } from "@/components/brand/WorkShiftLogo";
import {
  AuthPromptContext,
  type OpenAuthPromptOptions,
} from "./auth-prompt-context";

const defaultMessage =
  "Tham gia WorkShift để tìm việc làm, ca làm và kết nối với doanh nghiệp.";

export function AuthPromptProvider({ children }: { children: ReactNode }) {
  const navigate = useNavigate();
  const { pathname, search, hash } = useLocation();
  const currentPath = pathname + search + hash;
  const { loginWithGoogle } = useAuth();
  const [open, setOpen] = useState(false);
  const [profileType, setProfileType] = useState<ProfileType>("WORKER");
  const [registering, setRegistering] = useState(false);
  const [message, setMessage] = useState(defaultMessage);
  const [redirectTo, setRedirectTo] = useState<string | null>(null);
  const [onCloseHandler, setOnCloseHandler] = useState<(() => void) | null>(
    null,
  );
  const [error, setError] = useState<string | null>(null);

  const resetPromptState = useCallback(() => {
    setMessage(defaultMessage);
    setRedirectTo(null);
    setOnCloseHandler(null);
    setError(null);
    setRegistering(false);
  }, []);

  const closeAuthPrompt = useCallback(() => {
    setOpen(false);
    if (onCloseHandler) {
      onCloseHandler();
    }
    resetPromptState();
  }, [onCloseHandler, resetPromptState]);

  const openAuthPrompt = useCallback(
    (options?: OpenAuthPromptOptions) => {
      setError(null);
      setMessage(options?.message ?? defaultMessage);
      setRedirectTo(options?.redirectTo ?? null);
      setProfileType(
        options?.profileType ??
          requiredProfileForPath(pathname) ??
          (pathname.startsWith("/employers") ? "EMPLOYER" : "WORKER"),
      );
      setOnCloseHandler(() => options?.onClose ?? null);
      setOpen(true);
    },
    [pathname],
  );

  const finishSignIn = useCallback(
    (user: AuthUser) => {
      const destination = safeReturnPath(redirectTo ?? currentPath, user);
      setOpen(false);
      resetPromptState();
      if (destination !== currentPath) navigate(destination, { replace: true });
    },
    [currentPath, navigate, redirectTo, resetPromptState],
  );

  const handleGoogleSuccess = useCallback(
    async (idToken: string) => {
      setError(null);
      try {
        const user = await loginWithGoogle(idToken, profileType);
        finishSignIn(user);
      } catch (e) {
        setError(e instanceof Error ? e.message : "Đăng nhập thất bại");
        throw e;
      }
    },
    [finishSignIn, loginWithGoogle, profileType],
  );

  const value = useMemo(
    () => ({
      openAuthPrompt,
      closeAuthPrompt,
    }),
    [openAuthPrompt, closeAuthPrompt],
  );

  return (
    <AuthPromptContext.Provider value={value}>
      {children}
      <Modal
        open={open}
        title={
          <div className="flex flex-col items-center gap-6">
            <WorkShiftLogo size="sm" />
            <span>
              {registering ? "Tạo tài khoản" : "Đăng nhập để tiếp tục"}
            </span>
          </div>
        }
        onClose={closeAuthPrompt}
        className="!rounded-xl !p-8 items-center justify-center text-center"
      >
        <p className="text-sm leading-relaxed text-neutral-600">{message}</p>
        {open && (
          <>
            <div className="mt-4 flex justify-center text-left">
              <PasswordAccessForm
                key={profileType + String(registering)}
                profileType={profileType}
                registering={registering}
                onSuccess={finishSignIn}
              />
            </div>
            {!registering && import.meta.env.VITE_GOOGLE_CLIENT_ID && (
              <div className="mt-4 flex justify-center">
                <GoogleSignInButton
                  onSuccess={handleGoogleSuccess}
                  width={280}
                />
              </div>
            )}
            <button
              className="mt-4 text-sm font-semibold text-[#735917] hover:underline"
              type="button"
              onClick={() => {
                setRegistering((value) => !value);
                setError(null);
              }}
            >
              {registering
                ? "Đã có tài khoản? Đăng nhập"
                : "Chưa có tài khoản? Đăng ký"}
            </button>
          </>
        )}
        {error ? <p className="text-sm text-red-600">{error}</p> : null}
      </Modal>
    </AuthPromptContext.Provider>
  );
}
