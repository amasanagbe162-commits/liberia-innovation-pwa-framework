import type { UserConfig } from "tsdown";

const config: UserConfig = {
  entry: { index: "src/index.ts" },
  deps: { onlyBundle: [] },
  // Both entry points are client code. The bundler drops directives from source files.
  outputOptions: { banner: (chunk) => (chunk.fileName.endsWith(".mjs") && !chunk.fileName.includes(".d.") ? `"use client";` : "") },
  dts: { sourcemap: true },
};

export default config;
