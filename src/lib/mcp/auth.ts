import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { AuthInfo } from "@modelcontextprotocol/server";
import type { Database } from "@/integrations/supabase/types";
import { createServerSupabase } from "@/lib/supabase/server";

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL as string;
const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY as string;

/** Serveur OAuth de Supabase Auth : il connecte les comptes Éphéméride. */
export const OAUTH_ISSUER = `${SUPABASE_URL}/auth/v1`;

export type AdminAccess = {
  supabase: SupabaseClient<Database>;
  isSuperAdmin: boolean;
  organizations: Array<{ id: string; name: string; role: string }>;
};

/**
 * Vérifie le jeton auprès de Supabase Auth, ce qui couvre aussi les sessions
 * révoquées. `undefined` produit un 401 qui lance la connexion côté client.
 */
export async function verifyToken(_req: Request, token?: string): Promise<AuthInfo | undefined> {
  if (!token) return undefined;
  const { data, error } = await createServerSupabase().auth.getUser(token);
  if (error || !data.user) return undefined;
  return { token, clientId: "supabase", scopes: [], extra: { userId: data.user.id } };
}

/** Client Supabase au nom du compte connecté : les règles RLS s'appliquent. */
function createUserSupabase(token: string): SupabaseClient<Database> {
  return createClient<Database>(SUPABASE_URL, SUPABASE_ANON_KEY, {
    accessToken: async () => token,
  });
}

/** Droits du compte, relus à chaque appel. Mêmes règles que le dashboard admin. */
export async function getAdminAccess(authInfo?: AuthInfo): Promise<AdminAccess> {
  const userId = authInfo?.extra?.userId;
  if (!authInfo || typeof userId !== "string") throw new Error("Connexion requise.");

  const supabase = createUserSupabase(authInfo.token);
  const { data: isSuperAdmin, error: superAdminError } = await supabase.rpc("is_super_admin", {
    user_uuid: userId,
  });
  if (superAdminError) throw new Error(`Lecture des droits impossible : ${superAdminError.message}`);

  if (isSuperAdmin) {
    const { data, error } = await supabase.rpc("get_all_organizations");
    if (error) throw new Error(`Lecture des organisations impossible : ${error.message}`);
    return {
      supabase,
      isSuperAdmin: true,
      organizations: data.map((org) => ({
        id: org.organization_id,
        name: org.organization_name,
        role: "super_admin",
      })),
    };
  }

  const { data, error } = await supabase.rpc("get_user_organizations", { user_uuid: userId });
  if (error) throw new Error(`Lecture des organisations impossible : ${error.message}`);
  const organizations = data
    .filter((org) => org.is_active)
    .map((org) => ({ id: org.organization_id, name: org.organization_name, role: org.role }));
  if (organizations.length === 0) {
    throw new Error("Ce compte n'administre aucune organisation sur Éphéméride.");
  }
  return { supabase, isSuperAdmin: false, organizations };
}
