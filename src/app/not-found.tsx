import Link from "next/link";
import { ArrowLeft, Compass } from "lucide-react";

export default function NotFound() {
  return <main className="not-found"><div className="not-found-orbit" aria-hidden="true" /><div className="not-found-content"><span className="not-found-icon"><Compass size={20} /></span><p className="not-found-kicker">WESTBAL CONSULTING · 404</p><h1>This page isn’t on the map.</h1><p>The address may have changed. Return to the homepage to find the right next step.</p><Link className="button" href="/"><ArrowLeft size={16} />Back to homepage</Link></div></main>;
}
