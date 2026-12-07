import type { Metadata } from "next";
import React from "react";

export const metadata: Metadata = {
  title: "Acceso Institucional | Deinsa Global",
  robots: {
    index: false,
    follow: false,
  },
};

export default function PortalAccesoLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
