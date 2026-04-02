import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
} from "react";
import { companyService } from "@/services/companyService";
import { useAuth } from "@/contexts/AuthContext";

const CompanyContext = createContext(null);

const PRIVILEGED_ROLES = ["ADMIN", "SUPERADMIN", "IT_SUPPORT"];
const SESSION_KEY = "vegaops_selected_company";

function isPrivileged(role) {
  if (!role) return false;
  const upper = role.toUpperCase();
  return PRIVILEGED_ROLES.some((r) => upper.includes(r));
}

export const CompanyProvider = ({ children }) => {
  const { user, isAuthenticated } = useAuth();

  const [selectedCompany, setSelectedCompanyState] = useState(() => {
    try {
      const stored = sessionStorage.getItem(SESSION_KEY);
      return stored ? JSON.parse(stored) : null;
    } catch {
      return null;
    }
  });

  const [companies, setCompanies] = useState([]);
  const [loadingCompanies, setLoadingCompanies] = useState(false);
  const [companiesError, setCompaniesError] = useState(null);

  const setSelectedCompany = useCallback((company) => {
    setSelectedCompanyState(company);
    if (company) {
      sessionStorage.setItem(SESSION_KEY, JSON.stringify(company));
    } else {
      sessionStorage.removeItem(SESSION_KEY);
    }
  }, []);

  const clearCompany = useCallback(() => {
    setSelectedCompany(null);
  }, [setSelectedCompany]);

  const refreshCompanies = useCallback(async () => {
    if (!isAuthenticated || !isPrivileged(user?.role)) return;
    setLoadingCompanies(true);
    setCompaniesError(null);
    try {
      const response = await companyService.listCompanies();
      const data = response?.data;
      if (Array.isArray(data)) {
        setCompanies(data);
      } else if (data?.data && Array.isArray(data.data)) {
        setCompanies(data.data);
      } else {
        setCompanies([]);
      }
    } catch (err) {
      console.error("Failed to load companies:", err);
      setCompaniesError(err.message || "Failed to load companies");
      setCompanies([]);
    } finally {
      setLoadingCompanies(false);
    }
  }, [isAuthenticated, user?.role]);

  // Fetch companies when auth state changes for privileged users
  useEffect(() => {
    if (isAuthenticated && isPrivileged(user?.role)) {
      refreshCompanies();
    } else {
      setCompanies([]);
    }
  }, [isAuthenticated, user?.role, refreshCompanies]);

  // Clear selected company on logout
  useEffect(() => {
    if (!isAuthenticated) {
      setSelectedCompanyState(null);
      sessionStorage.removeItem(SESSION_KEY);
    }
  }, [isAuthenticated]);

  return (
    <CompanyContext.Provider
      value={{
        selectedCompany,
        setSelectedCompany,
        clearCompany,
        companies,
        loadingCompanies,
        companiesError,
        refreshCompanies,
        isPrivilegedRole: isPrivileged(user?.role),
      }}
    >
      {children}
    </CompanyContext.Provider>
  );
};

export const useCompany = () => {
  const context = useContext(CompanyContext);
  if (!context) {
    throw new Error("useCompany must be used within a CompanyProvider");
  }
  return context;
};

export default CompanyContext;
