"use client";
import type { AnchorHTMLAttributes, MouseEvent, ReactNode } from "react";
import { useNavigation } from "./hooks.js";
import { useNativeContext } from "./provider.js";

/** A normal click, as opposed to "open in new tab" and similar. */
export const isPlainClick = (event: MouseEvent<HTMLAnchorElement>) =>
  !event.defaultPrevented && event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;

export interface NativeLinkProps extends AnchorHTMLAttributes<HTMLAnchorElement> {
  href: string;
  children?: ReactNode;
}

/** Only same-app paths such as `/explore` go through the router. */
const isAppPath = (href: string) => href.startsWith("/") && !href.startsWith("//");

/** An anchor for in-app paths that navigates with a transition. Other links behave normally. */
export function NativeLink({ href, onClick, target, ...props }: NativeLinkProps) {
  const { navigation } = useNativeContext();
  return (
    <a
      {...props}
      target={target}
      href={isAppPath(href) ? navigation.createHref(href) : href}
      onClick={(event) => {
        onClick?.(event);
        if (!isAppPath(href) || props.download !== undefined) return;
        if (!isPlainClick(event) || (target && target !== "_self")) return;
        event.preventDefault();
        void navigation.navigate(href);
      }}
    />
  );
}

export interface BottomNavProps {
  label?: string;
  className?: string;
}

/** Simulated: this is page content, not the system's navigation bar. */
export function BottomNav({ label = "Primary", className }: BottomNavProps) {
  const { tabs, navigation } = useNativeContext();
  const { path, activeTab, selectTab } = useNavigation();
  return (
    <nav aria-label={label} className={className ? `native-bottom-nav ${className}` : "native-bottom-nav"}>
      {tabs.map((tab) => (
        <a
          key={tab.id}
          href={navigation.createHref(tab.href)}
          aria-current={tab.id === activeTab ? (path === (tab.href.replace(/\/+$/, "") || "/") ? "page" : "true") : undefined}
          onClick={(event) => {
            if (!isPlainClick(event)) return;
            event.preventDefault();
            void selectTab(tab.id);
          }}
        >
          {tab.icon ? <span aria-hidden="true">{tab.icon}</span> : null}
          <span>{tab.label}</span>
        </a>
      ))}
    </nav>
  );
}
