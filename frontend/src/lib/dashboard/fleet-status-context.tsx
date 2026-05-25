"use client";

import {
  createContext,
  useContext,
  useState,
  useCallback,
  type ReactNode,
} from "react";
import type { FleetStatusItem } from "@/components/dashboard/sidebar";

export interface FleetStatusContextValue {
  fleetStatus: FleetStatusItem[] | null;
  loading: boolean;
  publish: (items: FleetStatusItem[]) => void;
}

const FleetStatusContext = createContext<FleetStatusContextValue | null>(null);

export function FleetStatusProvider({ children }: { children: ReactNode }) {
  const [fleetStatus, setFleetStatus] = useState<FleetStatusItem[] | null>(
    null,
  );
  const [loading, setLoading] = useState(true);

  const publish = useCallback((items: FleetStatusItem[]) => {
    setFleetStatus(items);
    setLoading(false);
  }, []);

  return (
    <FleetStatusContext.Provider value={{ fleetStatus, loading, publish }}>
      {children}
    </FleetStatusContext.Provider>
  );
}

export function useFleetStatus(): FleetStatusContextValue {
  const context = useContext(FleetStatusContext);
  if (!context) {
    throw new Error(
      "useFleetStatus must be used within a FleetStatusProvider",
    );
  }
  return context;
}
