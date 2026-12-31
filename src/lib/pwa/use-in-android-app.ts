"use client";

import { useSyncExternalStore } from "react";

const noop = () => () => {};

/** True inside the Android app. False while server-rendering. */
export function useInAndroidApp(): boolean {
  return useSyncExternalStore(
    noop,
    () => navigator.userAgent.includes("HerculesApp/") || document.documentElement.classList.contains("native-app"),
    () => false,
  );
}
