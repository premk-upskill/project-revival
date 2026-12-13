import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { isDemoMode } from "@/lib/mock-data";

const DemoModeContext = createContext(false);

export function DemoModeProvider({ children }: { children: ReactNode }) {
  const [enabled, setEnabled] = useState(false);
  useEffect(() => {
    const sync = () => setEnabled(isDemoMode());
    sync();
    window.addEventListener("storage", sync);
    window.addEventListener("tradeoff-demo-change", sync);
    return () => {
      window.removeEventListener("storage", sync);
      window.removeEventListener("tradeoff-demo-change", sync);
    };
  }, []);
  return <DemoModeContext.Provider value={enabled}>{children}</DemoModeContext.Provider>;
}

export function useDemoMode() {
  return useContext(DemoModeContext);
}
