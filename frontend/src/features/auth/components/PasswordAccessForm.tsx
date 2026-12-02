import { useId, useState, type FormEvent } from "react";
import { authStore } from "../stores/authStore";
import type { AuthUser, ProfileType } from "../types/auth.types";
import "./password-access.css";

export function PasswordAccessForm({
  profileType,
  registering = false,
  onSuccess,
}: {
  profileType: ProfileType | "ADMIN";
  registering?: boolean;
  onSuccess: (user: AuthUser) => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const hintId = useId();
  const isRegistration = registering && profileType !== "ADMIN";

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const values = new FormData(event.currentTarget);
    const email = String(values.get("email") ?? "").trim();
    const password = String(values.get("password") ?? "");
    const fullName = String(values.get("fullName") ?? "").trim();

    if (isRegistration && fullName.length < 2)
      return setError("Vui lòng nhập họ và tên.");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
      return setError("Vui lòng nhập địa chỉ email hợp lệ.");
    if (!password) return setError("Vui lòng nhập mật khẩu.");
    if (isRegistration && password.length < 12)
      return setError("Mật khẩu cần ít nhất 12 ký tự.");
    if (new TextEncoder().encode(password).length > 72)
      return setError("Mật khẩu vượt quá 72 byte.");

    setBusy(true);
    setError("");
    try {
      const user = isRegistration
        ? await authStore.register({ email, password, fullName, profileType })
        : await authStore.loginWithPassword({ email, password, profileType });
      onSuccess(user);
    } catch (cause) {
      setError(
        cause instanceof Error && "status" in cause
          ? cause.message
          : "Chưa thể kết nối. Vui lòng thử lại.",
      );
    } finally {
      setBusy(false);
    }
  }

  const mode = isRegistration ? "Tạo tài khoản" : "Đăng nhập";
  return (
    <form className="auth-password-form" onSubmit={submit} noValidate>
      {isRegistration && (
        <label>
          Họ và tên
          <input name="fullName" autoComplete="name" maxLength={120} />
        </label>
      )}
      <label>
        Email
        <input
          name="email"
          type="email"
          autoComplete="username"
          maxLength={254}
        />
      </label>
      <label>
        Mật khẩu
        <input
          name="password"
          type="password"
          autoComplete={isRegistration ? "new-password" : "current-password"}
          aria-describedby={isRegistration ? hintId : undefined}
        />
      </label>
      {isRegistration && (
        <p id={hintId} className="text-xs text-stone-600">
          Ít nhất 12 ký tự.
        </p>
      )}
      {error && (
        <p role="alert" className="auth-error">
          {error}
        </p>
      )}
      <button
        className="site-button site-button-yellow w-full"
        type="submit"
        disabled={busy}
      >
        {busy ? "Đang xử lý…" : mode}
      </button>
    </form>
  );
}
