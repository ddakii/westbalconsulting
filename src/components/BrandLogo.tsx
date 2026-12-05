import Image from "next/image";
import Link from "next/link";

export default function BrandLogo({ className = "brand", variant }: { className?: string; variant?: "light" | "navy" }) {
  const logo = variant === "light" ? "/westbal-logo-light.png" : variant === "navy" ? "/westbal-logo-navy.png" : "/westbal-logo.png";
  return <Link className={`${className}${variant ? ` brand-${variant}` : ""}`} href="/" aria-label="Westbal Consulting home"><Image className="brand-logo" src={logo} alt="Westbal Consulting" width={variant === "light" ? 184 : 200} height={variant === "light" ? 39 : 200}/></Link>;
}
