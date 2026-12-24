"use client";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { useNavigation } from "./hooks.js";

export interface ScreenProps {
  children?: ReactNode;
  className?: string;
  /** Read the page title to screen readers after navigation. Turn off if your router already does. */
  announce?: boolean;
}

const HIDDEN = { position: "absolute", width: 1, height: 1, overflow: "hidden", clipPath: "inset(50%)", whiteSpace: "nowrap" } as const;

/** Moves focus to the new screen after navigation. */
export function Screen({ children, className, announce = true }: ScreenProps) {
  const { path } = useNavigation();
  const ref = useRef<HTMLDivElement>(null);
  const previous = useRef(path);
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (previous.current === path) return;
    previous.current = path;
    ref.current?.focus({ preventScroll: true });
    if (announce) setMessage(document.title);
  }, [path, announce]);

  return (
    <>
      <div ref={ref} tabIndex={-1} className={className ? `native-screen ${className}` : "native-screen"}>
        {children}
      </div>
      {announce ? (
        <div aria-live="polite" style={HIDDEN}>
          {message}
        </div>
      ) : null}
    </>
  );
}

export interface SheetProps {
  open: boolean;
  onClose: () => void;
  /** Accessible name of the dialog. */
  label: string;
  children?: ReactNode;
}

/**
 * A bottom sheet built on `<dialog>`, which supplies focus handling, Escape and, in
 * browsers with close requests, Android Back.
 */
export function Sheet({ open, onClose, label, children }: SheetProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const { path } = useNavigation();
  const openedOn = useRef(path);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      openedOn.current = path;
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    } else if (open && openedOn.current !== path) {
      // The screen underneath changed, for example by Back in an older browser.
      onClose();
    }
  }, [open, path, onClose]);

  return (
    // biome-ignore lint/a11y/useKeyWithClickEvents: Escape is handled by <dialog>; this is the backdrop tap.
    <dialog
      ref={ref}
      aria-label={label}
      className="native-sheet"
      onClose={() => {
        if (open) onClose();
      }}
      onClick={(event) => {
        // The dialog's own padding also targets the dialog, so check where the tap landed.
        const dialog = ref.current;
        if (!dialog || event.target !== dialog) return;
        const box = dialog.getBoundingClientRect();
        const { clientX: x, clientY: y } = event;
        if (x < box.left || x > box.right || y < box.top || y > box.bottom) dialog.close();
      }}
    >
      <div>{children}</div>
    </dialog>
  );
}
