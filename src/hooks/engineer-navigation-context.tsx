import { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';
import type { Dispatch, ReactNode, SetStateAction } from 'react';
import type { EngineerCallSummary, EngineerMachineSummary } from '../types';

type EngineerNavigationContextValue = {
  selectedCall: EngineerCallSummary | null;
  setSelectedCall: Dispatch<SetStateAction<EngineerCallSummary | null>>;
  selectedMachine: EngineerMachineSummary | null;
  setSelectedMachine: Dispatch<SetStateAction<EngineerMachineSummary | null>>;
  requestMachineCall: (machineId: string) => void;
  registerMachineCallHandler: (handler: ((machineId: string) => void) | null) => void;
};

const EngineerNavigationContext = createContext<EngineerNavigationContextValue | null>(null);

export const EngineerNavigationProvider = ({ children }: { children: ReactNode }) => {
  const [selectedCall, setSelectedCall] = useState<EngineerCallSummary | null>(null);
  const [selectedMachine, setSelectedMachine] = useState<EngineerMachineSummary | null>(null);
  const machineCallHandler = useRef<((machineId: string) => void) | null>(null);
  const registerMachineCallHandler = useCallback(
    (handler: ((machineId: string) => void) | null) => {
      machineCallHandler.current = handler;
    },
    [],
  );
  const requestMachineCall = useCallback((machineId: string) => {
    if (!machineCallHandler.current) {
      throw new Error('The engineer call navigation handler is unavailable.');
    }
    machineCallHandler.current(machineId);
  }, []);

  const value = useMemo(() => ({
    selectedCall,
    setSelectedCall,
    selectedMachine,
    setSelectedMachine,
    requestMachineCall,
    registerMachineCallHandler,
  }), [selectedCall, selectedMachine, requestMachineCall, registerMachineCallHandler]);

  return (
    <EngineerNavigationContext.Provider value={value}>
      {children}
    </EngineerNavigationContext.Provider>
  );
};

export const useEngineerNavigation = () => {
  const context = useContext(EngineerNavigationContext);
  if (!context) throw new Error('useEngineerNavigation must be used within EngineerNavigationProvider.');
  return context;
};
