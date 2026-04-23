import { createContext, useContext, type ReactNode } from "react";

interface MarketStartGateValue {
  isStarted: boolean;
  isLoading: boolean;
}

const MarketStartGateContext = createContext<MarketStartGateValue>({
  isStarted: true,
  isLoading: false,
});

export function MarketStartGateProvider({
  value,
  children,
}: {
  value: MarketStartGateValue;
  children: ReactNode;
}) {
  return (
    <MarketStartGateContext.Provider value={value}>
      {children}
    </MarketStartGateContext.Provider>
  );
}

export function useMarketStartGate() {
  return useContext(MarketStartGateContext);
}

export function useWriteDisabled() {
  const { isStarted, isLoading } = useContext(MarketStartGateContext);
  return !isLoading && !isStarted;
}
