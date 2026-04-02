import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
} from "react";
import { adUserService } from "@/services/adUserService";
import { useAuth } from "@/contexts/AuthContext";

const ClientContext = createContext(null);

const PRIVILEGED_ROLES = ["ADMIN", "SUPERADMIN", "IT_SUPPORT"];
const SESSION_KEY = "vegaops_selected_client";

function isPrivileged(role) {
  if (!role) return false;
  const upper = role.toUpperCase();
  return PRIVILEGED_ROLES.some((r) => upper.includes(r));
}

export const ClientProvider = ({ children }) => {
  const { user, isAuthenticated } = useAuth();

  const [selectedClient, setSelectedClientState] = useState(() => {
    try {
      const stored = sessionStorage.getItem(SESSION_KEY);
      return stored ? JSON.parse(stored) : null;
    } catch {
      return null;
    }
  });

  const [adClients, setAdClients] = useState([]);
  const [loadingClients, setLoadingClients] = useState(false);
  const [clientsError, setClientsError] = useState(null);

  const setSelectedClient = useCallback((client) => {
    setSelectedClientState(client);
    if (client) {
      sessionStorage.setItem(SESSION_KEY, JSON.stringify(client));
    } else {
      sessionStorage.removeItem(SESSION_KEY);
    }
  }, []);

  const clearClient = useCallback(() => {
    setSelectedClient(null);
  }, [setSelectedClient]);

  const refreshClients = useCallback(async () => {
    if (!isAuthenticated || !isPrivileged(user?.role)) return;
    setLoadingClients(true);
    setClientsError(null);
    try {
      const response = await adUserService.listAdUsers();
      const data = response?.data;
      if (Array.isArray(data)) {
        setAdClients(data);
      } else if (data?.data && Array.isArray(data.data)) {
        setAdClients(data.data);
      } else {
        setAdClients([]);
      }
    } catch (err) {
      console.error("Failed to load AD clients:", err);
      setClientsError(err.message || "Failed to load clients");
      setAdClients([]);
    } finally {
      setLoadingClients(false);
    }
  }, [isAuthenticated, user?.role]);

  // Fetch clients when auth state changes for privileged users
  useEffect(() => {
    if (isAuthenticated && isPrivileged(user?.role)) {
      refreshClients();
    } else {
      setAdClients([]);
    }
  }, [isAuthenticated, user?.role, refreshClients]);

  // Clear selected client on logout
  useEffect(() => {
    if (!isAuthenticated) {
      setSelectedClientState(null);
      sessionStorage.removeItem(SESSION_KEY);
    }
  }, [isAuthenticated]);

  return (
    <ClientContext.Provider
      value={{
        selectedClient,
        setSelectedClient,
        clearClient,
        adClients,
        loadingClients,
        clientsError,
        refreshClients,
        isPrivilegedRole: isPrivileged(user?.role),
      }}
    >
      {children}
    </ClientContext.Provider>
  );
};

export const useClient = () => {
  const context = useContext(ClientContext);
  if (!context) {
    throw new Error("useClient must be used within a ClientProvider");
  }
  return context;
};

export default ClientContext;
