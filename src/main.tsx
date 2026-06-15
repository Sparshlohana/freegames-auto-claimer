import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "@/App";
import { AppProvider } from "@/state/AppContext";
import { ToastProvider } from "@/state/toast";
import { Toaster } from "@/components/ui/Toaster";
import "@/index.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <ToastProvider>
      <AppProvider>
        <App />
        <Toaster />
      </AppProvider>
    </ToastProvider>
  </StrictMode>,
);
