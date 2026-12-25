"use client";
import { type Capabilities, createLifecycle, createTheme, getCapabilities, type ThemeOptions } from "@liberia-innovation/native-core";
import { useEffect, useState, useSyncExternalStore } from "react";
import { useNativeContext } from "./provider.js";

export function useNavigation() {
  const { navigation } = useNativeContext();
  const state = useSyncExternalStore(navigation.subscribe, navigation.getSnapshot, navigation.getServerSnapshot);
  return { ...state, navigate: navigation.navigate, selectTab: navigation.selectTab, back: navigation.back };
}

export function useLifecycle() {
  const [lifecycle] = useState(() => createLifecycle());
  return useSyncExternalStore(lifecycle.subscribe, lifecycle.getSnapshot, lifecycle.getServerSnapshot);
}

const themes = new Map<string, ReturnType<typeof createTheme>>();

// One instance per storage key, so every component sees the same choice.
const getTheme = (options: ThemeOptions = {}) => {
  // Never share state between server requests.
  if (typeof window === "undefined") return createTheme(options);
  const key = options.storageKey ?? "native-theme";
  const theme = themes.get(key) ?? createTheme(options);
  themes.set(key, theme);
  return theme;
};

/** The first caller's options win for each storage key. */
export function useTheme(options?: ThemeOptions) {
  const [theme] = useState(() => getTheme(options));
  const state = useSyncExternalStore(theme.subscribe, theme.getSnapshot, theme.getServerSnapshot);
  return { ...state, setPreference: theme.setPreference };
}

/** `null` until mounted, so that server and browser render the same thing. */
export function useCapabilities() {
  const [capabilities, setCapabilities] = useState<Capabilities | null>(null);
  useEffect(() => setCapabilities(getCapabilities()), []);
  return capabilities;
}
