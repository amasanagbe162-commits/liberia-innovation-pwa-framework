"use client";
import { createNavigation, type Navigation, type NavigationAdapter, type NavigationOptions, type Tab } from "@liberia-innovation/native-core";
import { createContext, type ReactNode, useContext, useEffect, useState } from "react";

export interface NativeTab extends Tab {
  label: string;
  icon?: ReactNode;
}

export interface NativeProviderProps {
  adapter: NavigationAdapter;
  tabs?: readonly NativeTab[];
  tabHistory?: NavigationOptions["tabHistory"];
  transitions?: boolean;
  children?: ReactNode;
}

const Context = createContext<{ navigation: Navigation; tabs: readonly NativeTab[] } | null>(null);

export const useNativeContext = () => {
  const context = useContext(Context);
  if (!context) throw new Error("Wrap this component in <NativeProvider>.");
  return context;
};

/** Options are read once, on the first render. The adapter must stay the same object. */
export function NativeProvider({ adapter, tabs = [], tabHistory, transitions, children }: NativeProviderProps) {
  const [value] = useState(() => ({ tabs, navigation: createNavigation({ adapter, tabs, tabHistory, transitions }) }));
  useEffect(() => value.navigation.start(), [value]);
  return <Context.Provider value={value}>{children}</Context.Provider>;
}
