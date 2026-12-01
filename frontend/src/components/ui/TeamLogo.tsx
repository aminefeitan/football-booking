"use client";

import { useEffect, useState } from "react";
import { API_BASE, getStoredToken } from "@/lib/api";

interface TeamLogoProps {
  logoUrl?: string | null;
  teamName: string;
  sizeClass?: string;
  textSizeClass?: string;
}

export function TeamLogo({
  logoUrl,
  teamName,
  sizeClass = "w-12 h-12",
  textSizeClass = "text-sm",
}: TeamLogoProps) {
  const [objectUrl, setObjectUrl] = useState<string | null>(null);
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    if (!logoUrl) {
      setObjectUrl(null);
      setHasError(false);
      return;
    }

    let isMounted = true;
    let createdUrl: string | null = null;

    async function loadLogo() {
      setHasError(false);
      try {
        const fullUrl = logoUrl!.startsWith("http")
          ? logoUrl!
          : `${API_BASE}${logoUrl!.replace(/^\/api\/v1/, "")}`;
        const token = getStoredToken();
        const headers: Record<string, string> = {};
        if (token) headers["Authorization"] = `Bearer ${token}`;

        const res = await fetch(fullUrl, { headers });
        if (!res.ok) throw new Error("Logo non disponible");
        const blob = await res.blob();
        if (isMounted) {
          createdUrl = URL.createObjectURL(blob);
          setObjectUrl(createdUrl);
        }
      } catch {
        if (isMounted) setHasError(true);
      }
    }

    loadLogo();

    return () => {
      isMounted = false;
      if (createdUrl) URL.revokeObjectURL(createdUrl);
    };
  }, [logoUrl]);

  const initials = teamName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? "")
    .join("") || "EQ";

  if (!logoUrl || hasError || !objectUrl) {
    return (
      <div
        className={`${sizeClass} rounded-2xl bg-vert-projecteur/15 border border-vert-projecteur/30 flex items-center justify-center font-display font-black uppercase text-vert-projecteur shrink-0 ${textSizeClass}`}
      >
        {initials}
      </div>
    );
  }

  return (
    <img
      src={objectUrl}
      alt={`Logo ${teamName}`}
      className={`${sizeClass} rounded-2xl object-cover border border-craie/15 bg-nuit-pelouse shrink-0`}
    />
  );
}
