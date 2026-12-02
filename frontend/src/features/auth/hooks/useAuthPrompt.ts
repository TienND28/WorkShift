import { useContext } from "react";
import { AuthPromptContext } from "../context/auth-prompt-context";

export function useAuthPrompt() {
  const context = useContext(AuthPromptContext);
  if (!context) {
    throw new Error("useAuthPrompt cần được đặt trong AuthPromptProvider.");
  }
  return context;
}
