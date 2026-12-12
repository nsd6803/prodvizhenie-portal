import React, { createContext, useContext, useState, useCallback, useEffect } from "react";
import { setApiSimulationMode, type ApiSimulationMode } from "@/api/client";

const SETTINGS_KEY = "prodvizhenie_settings_v1";

interface AppSettingsContextValue {
  sidebarCollapsed: boolean;
  toggleSidebar: () => void;
  setSidebarCollapsed: (v: boolean) => void;
  apiMode: ApiSimulationMode;
  setApiMode: (mode: ApiSimulationMode) => void;
  globalSearch: string;
  setGlobalSearch: (q: string) => void;
}

const AppSettingsContext = createContext<AppSettingsContextValue | null>(null);

export function AppSettingsProvider({ children }: { children: React.ReactNode }) {
  const [sidebarCollapsed, setSidebarCollapsedState] = useState<boolean>(() => {
    try {
      const raw = localStorage.getItem(SETTINGS_KEY);
      if (raw) return Boolean(JSON.parse(raw).sidebarCollapsed);
    } catch {
      // ignore
    }
    return false;
  });

  const [apiMode, setApiModeState] = useState<ApiSimulationMode>("normal");
  const [globalSearch, setGlobalSearch] = useState("");

  useEffect(() => {
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify({ sidebarCollapsed }));
    } catch {
      // ignore
    }
  }, [sidebarCollapsed]);

  const setSidebarCollapsed = useCallback((v: boolean) => {
    setSidebarCollapsedState(v);
  }, []);

  const toggleSidebar = useCallback(() => {
    setSidebarCollapsedState((prev) => !prev);
  }, []);

  const setApiMode = useCallback((mode: ApiSimulationMode) => {
    setApiModeState(mode);
    setApiSimulationMode(mode);
  }, []);

  return (
    <AppSettingsContext.Provider
      value={{
        sidebarCollapsed,
        toggleSidebar,
        setSidebarCollapsed,
        apiMode,
        setApiMode,
        globalSearch,
        setGlobalSearch,
      }}
    >
      {children}
    </AppSettingsContext.Provider>
  );
}

export function useAppSettings(): AppSettingsContextValue {
  const ctx = useContext(AppSettingsContext);
  if (!ctx) throw new Error("useAppSettings должен использоваться внутри AppSettingsProvider");
  return ctx;
}
