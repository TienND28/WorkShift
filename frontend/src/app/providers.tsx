import { GoogleOAuthProvider } from "@react-oauth/google";
import type { ReactNode } from "react";
import { ChatWidget } from "@/features/chat/components/ChatWidget";
import { ToastProvider } from "@/context/ToastContext";

const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;

interface AppProvidersProps {
  children: ReactNode;
}

export function AppProviders({ children }: AppProvidersProps) {
  return (
    <GoogleOAuthProvider clientId={clientId ?? ""} locale="vi">
      <ToastProvider>
        {children}
        {import.meta.env.VITE_WORKSHIFT_REVIEW_UI !== "true" && <ChatWidget />}
      </ToastProvider>
    </GoogleOAuthProvider>
  );
}
