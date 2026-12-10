"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, Menu, X } from "lucide-react";
import LanguageMenu from "@/components/LanguageMenu";
import type { Locale } from "@/lib/i18n";

const labels = {
  sq: { open: "Hap menynë", close: "Mbyll menynë", nav: "Navigimi në telefon", language: "Gjuha" },
  en: { open: "Open menu", close: "Close menu", nav: "Mobile navigation", language: "Language" },
  de: { open: "Menü öffnen", close: "Menü schließen", nav: "Mobile Navigation", language: "Sprache" },
};

export default function MobileNavigation({ locale, links, applyLabel }: {
  locale: Locale;
  links: { label: string; href: string }[];
  applyLabel: string;
}) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  const label = labels[locale];

  useEffect(() => {
    if (!open) return;
    const breakpoint = window.matchMedia("(max-width: 980px)");
    const onResize = () => { if (!breakpoint.matches) setOpen(false); };
    const onPointer = (event: PointerEvent) => {
      if (event.target instanceof Node && !root.current?.contains(event.target)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        toggle.current?.focus();
      }
    };
    breakpoint.addEventListener("change", onResize);
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      breakpoint.removeEventListener("change", onResize);
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div className="mobile-navigation" ref={root}>
      <button ref={toggle} type="button" className="mobile-menu" aria-label={open ? label.close : label.open}
        aria-expanded={open} aria-controls="westbal-mobile-nav" onClick={() => setOpen(!open)}>
        {open ? <X aria-hidden="true" size={22} /> : <Menu aria-hidden="true" size={22} />}
      </button>
      <div id="westbal-mobile-nav" className="mobile-nav" role="navigation" aria-label={label.nav} hidden={!open}>
        <div className="mobile-nav-links">
          {links.map(({ label, href }) => <a key={href} href={href} onClick={() => setOpen(false)}>{label}</a>)}
        </div>
        <div className="mobile-nav-utilities">
          <div className="mobile-nav-locale"><span>{label.language}</span><LanguageMenu locale={locale} /></div>
          <Link href="/register" className="button mobile-nav-apply" onClick={() => setOpen(false)}>
            {applyLabel}<ArrowRight aria-hidden="true" size={16} />
          </Link>
        </div>
      </div>
    </div>
  );
}
