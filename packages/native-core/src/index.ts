export { type Capabilities, getCapabilities, getPlatform, type Platform, type Support } from "./capabilities.js";
export { onBackRequest } from "./dismiss.js";
export { createLifecycle, type LifecycleState } from "./lifecycle.js";
export { type AppManifestOptions, createAppManifest } from "./manifest.js";
export {
  createNavigation,
  matchTab,
  type Navigation,
  type NavigationAdapter,
  type NavigationOptions,
  type NavigationState,
  type Tab,
} from "./navigation.js";
export { createTheme, type ThemeOptions, type ThemePreference, type ThemeState } from "./theme.js";
export { runTransition, type TransitionDirection } from "./transitions.js";
