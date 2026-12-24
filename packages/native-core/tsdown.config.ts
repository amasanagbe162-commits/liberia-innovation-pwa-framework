import type { UserConfig } from "tsdown";

const config: UserConfig = {
  entry: { index: "src/index.ts" },
  deps: { onlyBundle: [] },
  dts: { sourcemap: true },
};

export default config;
