import Link from "next/link";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { copy, localeFrom } from "@/lib/i18n";
import { createClient } from "@/lib/supabase/server";
import AuthForm from "@/components/AuthForm";
import BrandLogo from "@/components/BrandLogo";

export default async function LoginPage() {
  const supabase = await createClient({ readOnly: true });
  const { data: { user } } = await supabase.auth.getUser();
  if (user) {
    const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).maybeSingle();
    if (profile) redirect(["employee", "admin", "owner"].includes(profile.role) ? "/admin" : "/portal");
  }

  const locale = localeFrom((await cookies()).get("wb-locale")?.value);
  const t = copy[locale];
  return <div className="auth-shell"><style>{`
      .auth-visual.login-visual::after { content: none; }
      .login-brand > .login-brand-mobile { display: none; }
      @media (max-width: 760px) {
        .login-brand > .login-brand-desktop { display: none; }
        .login-brand > .login-brand-mobile { display: inline-flex; }
      }
    `}</style><aside className="auth-visual login-visual">
    <div className="login-brand"><BrandLogo className="brand login-brand-desktop" />
    <Link className="brand login-brand-mobile" href="/" aria-label="Westbal Consulting home">
      <svg width="155" height="40" viewBox="12 76 155 40" aria-hidden="true">
        <defs>
          <filter id="login-white-wordmark" colorInterpolationFilters="sRGB">
            {/* Keep the white lettering; make the navy pixels transparent. */}
            <feColorMatrix type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 1.65 0 -0.65" />
          </filter>
        </defs>
        <image href="/westbal-logo.png" width="200" height="200" filter="url(#login-white-wordmark)" />
      </svg>
    </Link></div><div><div className="eyebrow"><span/> WESTBAL CLIENT PORTAL</div><h1>{t.hero}</h1><p>{t.official}</p></div><span style={{fontSize:10,color:"#bac6cf"}}>© {new Date().getFullYear()} WESTBAL CONSULTING</span></aside><section className="auth-panel"><div className="auth-form"><h2>{t.loginTitle}</h2><p>{t.loginHelp}</p><AuthForm mode="login" locale={locale}/><p className="auth-switch"><Link href="/forgot-password">{locale === "sq" ? "Keni harruar fjalëkalimin?" : locale === "en" ? "Forgot your password?" : "Passwort vergessen?"}</Link></p><p className="auth-switch">{locale === "sq" ? "Nuk keni llogari?" : locale === "en" ? "Don't have an account?" : "Noch kein Konto?"} <Link href="/register">{t.register}</Link></p><p className="auth-switch"><Link href="/">← {t.nav[0]}</Link></p></div></section></div>;
}
