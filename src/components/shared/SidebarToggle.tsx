"use client";

import React, { useSyncExternalStore } from "react";
import { MaterialIcon } from "@/src/components/dashboard/MaterialIcon";

const STORAGE_KEY = "deinsa_lap_sidebar_collapsed";
const listeners = new Set<() => void>();

function emitChange() {
  listeners.forEach((listener) => listener());
}

function subscribe(callback: () => void) {
  listeners.add(callback);
  const onStorage = (e: StorageEvent) => {
    if (e.key === STORAGE_KEY) callback();
  };
  if (typeof window !== "undefined") {
    window.addEventListener("storage", onStorage);
  }
  return () => {
    listeners.delete(callback);
    if (typeof window !== "undefined") {
      window.removeEventListener("storage", onStorage);
    }
  };
}

function getSnapshot(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return window.localStorage.getItem(STORAGE_KEY) === "true";
  } catch {
    return false;
  }
}

export function useSidebarCollapsed() {
  const collapsed = useSyncExternalStore(subscribe, getSnapshot, () => false);

  const setCollapsed = (next: boolean) => {
    if (typeof window !== "undefined") {
      try {
        window.localStorage.setItem(STORAGE_KEY, String(next));
      } catch {
        // Ignorar errores de almacenamiento
      }
      emitChange();
    }
  };

  const toggle = () => setCollapsed(!collapsed);

  return { collapsed, setCollapsed, toggle };
}

export function SidebarEdgeToggle({
  collapsed,
  onToggle,
}: {
  collapsed: boolean;
  onToggle: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onToggle}
      title={collapsed ? "Desplegar panel" : "Ocultar panel"}
      aria-label={
        collapsed ? "Desplegar panel lateral" : "Ocultar panel lateral"
      }
      className={`no-print absolute top-1/2 -translate-y-1/2 z-40 hidden lg:flex items-center justify-center transition-all duration-200 cursor-pointer shadow-lg ${
        collapsed
          ? "left-0 h-14 w-6 rounded-r-2xl border border-l-0 border-white/15 bg-[#131418] text-white hover:w-7 hover:bg-[#F05A28] hover:border-[#F05A28]"
          : "-right-3 h-12 w-6 rounded-full border border-white/15 bg-[#1C1E24] text-neutral-300 hover:bg-[#F05A28] hover:border-[#F05A28] hover:text-white"
      }`}
    >
      <MaterialIcon
        name={collapsed ? "chevron_right" : "chevron_left"}
        size={16}
      />
    </button>
  );
}
