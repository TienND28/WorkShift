import { createContext } from "react";
import type { ProfileType } from "../types/auth.types";

export interface OpenAuthPromptOptions {
  message?: string;
  redirectTo?: string;
  onClose?: () => void;
  profileType?: ProfileType;
}

interface AuthPromptContextValue {
  openAuthPrompt: (options?: OpenAuthPromptOptions) => void;
  closeAuthPrompt: () => void;
}

export const AuthPromptContext = createContext<AuthPromptContextValue | null>(
  null,
);
