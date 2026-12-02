import { apiClient } from "@/lib/api/client";
import type {
  AuthUser,
  GoogleAuthResponse,
  ProfileType,
} from "@/features/auth/types/auth.types";

export type PasswordLogin = { email: string; password: string; profileType: ProfileType | "ADMIN" };
export type Registration = Omit<PasswordLogin, "profileType"> & { profileType: ProfileType; fullName: string };

export const authApi = {
  passwordLogin(data: PasswordLogin): Promise<GoogleAuthResponse> {
    return apiClient("/auth/login", { method: "POST", body: JSON.stringify(data), skipAuth: true });
  },
  register(data: Registration): Promise<GoogleAuthResponse> {
    return apiClient("/auth/register", { method: "POST", body: JSON.stringify(data), skipAuth: true });
  },
  googleLogin(
    idToken: string,
    profileType?: ProfileType,
  ): Promise<GoogleAuthResponse> {
    return apiClient<GoogleAuthResponse>("/auth/google", {
      method: "POST",
      body: JSON.stringify({
        idToken,
        ...(profileType ? { profileType } : {}),
      }),
      skipAuth: true,
    });
  },

  getMe(): Promise<AuthUser> {
    return apiClient<AuthUser>("/auth/me");
  },

  selectProfileType(profileType: ProfileType): Promise<GoogleAuthResponse> {
    return apiClient<GoogleAuthResponse>("/auth/select-profile-type", {
      method: "POST",
      body: JSON.stringify({ profileType }),
    });
  },

  requestEmailLogin(email: string): Promise<{
    message: string;
    devMagicLink?: string;
  }> {
    return apiClient("/auth/email/request", {
      method: "POST",
      body: JSON.stringify({ email }),
      skipAuth: true,
    });
  },

  verifyEmailLogin(token: string): Promise<GoogleAuthResponse> {
    return apiClient<GoogleAuthResponse>("/auth/email/verify", {
      method: "POST",
      body: JSON.stringify({ token }),
      skipAuth: true,
    });
  },

  logout(refreshToken: string | null): Promise<null> {
    return apiClient<null>("/auth/logout", {
      method: "POST",
      body: JSON.stringify(refreshToken ? { refreshToken } : {}),
    });
  },
};
