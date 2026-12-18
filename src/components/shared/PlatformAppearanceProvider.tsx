"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
} from "react";
import { usePathname } from "next/navigation";
import WebChatClient from "@/src/components/shared/WebChatClient";

export type AppearanceTheme = "classic" | "light" | "dark";

interface AppearanceContextValue {
  appearanceTheme: AppearanceTheme;
  setAppearanceTheme: (theme: AppearanceTheme) => boolean;
}

const AppearanceContext = createContext<AppearanceContextValue | null>(null);
const appearanceListeners = new Set<() => void>();
const DEFAULT_THEME: AppearanceTheme = "classic";

function isAppearanceTheme(value: string | null): value is AppearanceTheme {
  return value === "classic" || value === "light" || value === "dark";
}

function getAppearanceIdentity(): string {
  if (typeof window === "undefined") return "anonymous";

  const userId = window.localStorage.getItem("deinsa_lap_current_user_id");
  const email = (
    window.localStorage.getItem("deinsa_admin_current_user_email") ||
    window.localStorage.getItem("deinsa_lap_current_user_email") ||
    ""
  )
    .trim()
    .toLowerCase();

  if (email) {
    const accountKey = `deinsa_lap_${email}_appearance_v1`;
    if (!window.localStorage.getItem(accountKey) && userId) {
      const legacyTheme = window.localStorage.getItem(
        `deinsa_lap_${userId}_appearance_v1`
      );
      if (isAppearanceTheme(legacyTheme)) {
        window.localStorage.setItem(accountKey, legacyTheme);
      }
    }
  }

  return email || userId || "anonymous";
}

function subscribeAppearance(callback: () => void) {
  appearanceListeners.add(callback);
  if (typeof window !== "undefined") {
    window.addEventListener("storage", callback);
    window.addEventListener("deinsa_appearance_change", callback);
  }
  return () => {
    appearanceListeners.delete(callback);
    if (typeof window !== "undefined") {
      window.removeEventListener("storage", callback);
      window.removeEventListener("deinsa_appearance_change", callback);
    }
  };
}

function notifyAppearanceChange() {
  appearanceListeners.forEach((listener) => listener());
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event("deinsa_appearance_change"));
  }
}

export function PlatformAppearanceProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [identity, setIdentity] = useState("anonymous");

  useEffect(() => {
    const refreshIdentity = () => {
      try {
        setIdentity(getAppearanceIdentity());
      } catch (error) {
        console.error(
          "No se pudo identificar la preferencia de apariencia.",
          error
        );
        setIdentity("anonymous");
      }
    };

    refreshIdentity();
    window.addEventListener("storage", refreshIdentity);
    window.addEventListener(
      "deinsa_appearance_identity_changed",
      refreshIdentity
    );
    return () => {
      window.removeEventListener("storage", refreshIdentity);
      window.removeEventListener(
        "deinsa_appearance_identity_changed",
        refreshIdentity
      );
    };
  }, [pathname]);

  const storageKey = `deinsa_lap_${identity}_appearance_v1`;
  const storedTheme = useSyncExternalStore(
    subscribeAppearance,
    () => {
      try {
        return window.localStorage.getItem(storageKey);
      } catch {
        return null;
      }
    },
    () => null
  );
  const appearanceTheme = isAppearanceTheme(storedTheme)
    ? storedTheme
    : DEFAULT_THEME;

  const setAppearanceTheme = useCallback(
    (theme: AppearanceTheme): boolean => {
      if (!isAppearanceTheme(theme)) return false;
      try {
        window.localStorage.setItem(storageKey, theme);
        notifyAppearanceChange();
        return true;
      } catch (error) {
        console.error("No se pudo guardar la preferencia de apariencia.", error);
        return false;
      }
    },
    [storageKey]
  );

  const value = useMemo(
    () => ({ appearanceTheme, setAppearanceTheme }),
    [appearanceTheme, setAppearanceTheme]
  );
  const isPlatformPage =
    pathname === "/apariencia" ||
    pathname === "/dashboard" ||
    pathname.startsWith("/dashboard/") ||
    pathname === "/lider" ||
    pathname.startsWith("/lider/") ||
    pathname === "/superadmin" ||
    pathname.startsWith("/superadmin/");

  return (
    <AppearanceContext.Provider value={value}>
      {isPlatformPage ? (
        <div
          className="platform-appearance-root"
          data-appearance-theme={appearanceTheme}
        >
          {children}
          {!pathname.endsWith("/chat") && <WebChatClient />}
        </div>
      ) : (
        children
      )}
    </AppearanceContext.Provider>
  );
}

export function usePlatformAppearance() {
  const context = useContext(AppearanceContext);
  if (!context) {
    throw new Error(
      "usePlatformAppearance debe usarse dentro de PlatformAppearanceProvider"
    );
  }
  return context;
}
