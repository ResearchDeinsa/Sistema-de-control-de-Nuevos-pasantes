"use client";

import React from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";

export function AuthLogoButton() {
  const router = useRouter();

  return (
    <button
      type="button"
      onClick={() => router.push("/portal-acceso")}
      className="flex flex-col items-start gap-1.5 text-left focus:outline-none cursor-default"
      aria-label="Deinsa Global"
    >
      <Image
        src="/deinsa logo.svg"
        alt="Deinsa Global Intelligence"
        width={165}
        height={62}
        className="h-10 w-auto object-contain object-left invert"
        priority
      />
      <div className="flex items-center gap-2">
        <span className="flex h-1.5 w-1.5 rounded-full bg-orange-500 animate-ping" />
        <span className="text-[10px] font-bold uppercase tracking-[0.24em] text-orange-400">
          Leadership Acceleration Program · R&amp;D
        </span>
      </div>
    </button>
  );
}
