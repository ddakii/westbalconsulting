"use client";

import { useEffect } from "react";

export default function BackNavigationGuard() {
  useEffect(() => {
    function refreshWhenRestored(event: PageTransitionEvent) {
      if (event.persisted) window.location.reload();
    }
    window.addEventListener("pageshow", refreshWhenRestored);
    return () => window.removeEventListener("pageshow", refreshWhenRestored);
  }, []);

  return null;
}
