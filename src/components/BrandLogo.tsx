import Image from "next/image";
import Link from "next/link";

export default function BrandLogo({ className = "brand" }: { className?: string }) {
  return <Link className={className} href="/" aria-label="Westbal Consulting home"><Image className="brand-logo" src="/westbal-logo.png" alt="Westbal Consulting" width={200} height={200}/></Link>;
}
