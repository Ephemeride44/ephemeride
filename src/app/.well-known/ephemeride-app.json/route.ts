import { AVAILABLE_DEPARTMENTS, DEPARTMENTS } from "@/lib/departments";

export const dynamic = "force-static";

/**
 * Configuration publique lue par l'application mobile (mobile/src/lib/config.ts) :
 * uniquement des valeurs déjà exposées au navigateur.
 */
export function GET() {
  return Response.json({
    supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL,
    supabaseAnonKey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    departments: AVAILABLE_DEPARTMENTS === DEPARTMENTS ? [] : AVAILABLE_DEPARTMENTS.map(({ code }) => code),
  });
}
