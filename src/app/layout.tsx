import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = { title: "Westbal Consulting | Udhëzimi juaj drejt Gjermanisë", description: "Këshillim privat për rrugët e vizave gjermane për qytetarët e Kosovës." };
export default function RootLayout({children}:{children:React.ReactNode}) { return <html lang="sq"><body>{children}</body></html>; }
