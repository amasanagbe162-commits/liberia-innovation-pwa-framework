"use client";
import { NativeProvider, type NativeProviderProps } from "@liberia-innovation/native-react";
import { useNextAdapter } from "./adapter.js";

export interface NativeNextProviderProps extends Omit<NativeProviderProps, "adapter"> {
  basePath?: string;
}

export function NativeNextProvider({ basePath, ...props }: NativeNextProviderProps) {
  const adapter = useNextAdapter({ basePath });
  return <NativeProvider {...props} adapter={adapter} />;
}
