import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import { BrowserRouter } from "react-router-dom";
import { ThemeProvider } from "@material-tailwind/react";
import { MaterialTailwindControllerProvider } from "@/context";
import { AuthProvider } from "@/contexts/AuthContext";
import { NotificationProvider } from "@/contexts/NotificationContext";
import { Toaster } from "react-hot-toast";
import { GoogleOAuthProvider } from '@react-oauth/google';
import { MsalProvider } from "@azure/msal-react";
import "./styles/tailwind.css";
import "./styles/auth.css";

// Lazy load MSAL to avoid crypto issues during initial load
const createMsalInstance = async () => {
  try {
    // Check if crypto is available
    if (!window.crypto || !window.crypto.subtle) {
      console.warn('Web Crypto API not available. Microsoft Authentication will be disabled.');
      return null;
    }

    const { PublicClientApplication } = await import("@azure/msal-browser");
    const { msalConfig } = await import("./config/msalConfig");
    
    const msalInstance = new PublicClientApplication(msalConfig);
    await msalInstance.initialize();
    return msalInstance;
  } catch (error) {
    console.warn('Failed to initialize MSAL:', error.message);
    return null;
  }
};

// MSAL Wrapper Component
const MsalAuthWrapper = ({ children }) => {
  const [msalInstance, setMsalInstance] = React.useState(null);
  const [isLoading, setIsLoading] = React.useState(true);

  React.useEffect(() => {
    let isMounted = true;
    
    const initMsal = async () => {
      try {
        const instance = await createMsalInstance();
        if (isMounted) {
          setMsalInstance(instance);
        }
      } catch (error) {
        console.error('MSAL initialization error:', error);
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    initMsal();
    
    return () => {
      isMounted = false;
    };
  }, []);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900">
        <div className="flex flex-col items-center gap-4">
          <div className="relative">
            <div className="absolute inset-0 bg-blue-500/20 blur-xl rounded-full animate-pulse" />
            <div className="h-10 w-10 border-4 border-blue-500/30 border-t-blue-500 rounded-full animate-spin relative" />
          </div>
          <p className="text-gray-600 dark:text-gray-400 text-sm">Initializing...</p>
        </div>
      </div>
    );
  }

  // If MSAL failed to initialize, render without it
  if (!msalInstance) {
    return <>{children}</>;
  }

  return <MsalProvider instance={msalInstance}>{children}</MsalProvider>;
};

const root = ReactDOM.createRoot(document.getElementById("root"));

root.render(
  <React.StrictMode>
    <BrowserRouter>
      <ThemeProvider>
        <MaterialTailwindControllerProvider>
          <MsalAuthWrapper>
            <AuthProvider>
              <NotificationProvider>
                <GoogleOAuthProvider clientId={import.meta.env.VITE_GOOGLE_CLIENT_ID}>
                  <App />
                </GoogleOAuthProvider>
              </NotificationProvider>
              <Toaster
                position="top-right"
                toastOptions={{
                  duration: 4000,
                  style: {
                    background: '#333',
                    color: '#fff',
                    borderRadius: '12px',
                    padding: '16px',
                  },
                  success: {
                    iconTheme: {
                      primary: '#22c55e',
                      secondary: '#fff',
                    },
                  },
                  error: {
                    iconTheme: {
                      primary: '#ef4444',
                      secondary: '#fff',
                    },
                  },
                }}
              />
            </AuthProvider>
          </MsalAuthWrapper>
        </MaterialTailwindControllerProvider>
      </ThemeProvider>
    </BrowserRouter>
  </React.StrictMode>
);
