"use client";
import { Sheet, useCapabilities, useLifecycle, useTheme } from "@liberia-innovation/native-react";
import { useCallback, useState } from "react";

export default function Settings() {
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  const { preference, setPreference } = useTheme({ colors: { light: "#ffffff", dark: "#000000" } });
  const { phase } = useLifecycle();
  const capabilities = useCapabilities();

  return (
    <main>
      <h1>Settings</h1>
      <p>
        Theme: {preference}. App is {phase}.
      </p>
      <button type="button" onClick={() => setOpen(true)}>
        Change theme
      </button>
      <Sheet open={open} onClose={close} label="Choose a theme">
        {(["light", "dark", "system"] as const).map((option) => (
          <button
            key={option}
            type="button"
            onClick={() => {
              setPreference(option);
              close();
            }}
          >
            {option}
          </button>
        ))}
      </Sheet>
      <h2>What this browser provides</h2>
      <ul>
        {Object.entries(capabilities ?? {}).map(([name, support]) => (
          <li key={name}>
            {name}: {support}
          </li>
        ))}
      </ul>
    </main>
  );
}
