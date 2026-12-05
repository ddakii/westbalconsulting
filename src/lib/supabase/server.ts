import { cookies } from "next/headers";
import { createServerClient, type CookieOptions } from "@supabase/ssr";
export async function createClient() {
  const url=process.env.NEXT_PUBLIC_SUPABASE_URL, key=process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if(!url || !key) throw new Error("Supabase is not configured. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY.");
  const cookieStore=await cookies();
  return createServerClient(url,key,{cookies:{get(name:string){return cookieStore.get(name)?.value;},set(name:string,value:string,options:CookieOptions){cookieStore.set({name,value,...options});},remove(name:string,options:CookieOptions){cookieStore.set({name,value:"",...options});}}});
}
