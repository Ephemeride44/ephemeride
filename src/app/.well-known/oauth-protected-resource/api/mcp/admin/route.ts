import {
  generateProtectedResourceMetadata,
  getPublicOrigin,
  metadataCorsOptionsRequestHandler,
} from "mcp-handler";
import { OAUTH_ISSUER } from "@/lib/mcp/auth";

/** Indique aux clients MCP où se connecter (RFC 9728). */
export function GET(request: Request) {
  return Response.json(
    generateProtectedResourceMetadata({
      authServerUrls: [OAUTH_ISSUER],
      resourceUrl: `${getPublicOrigin(request)}/api/mcp/admin`,
      // Sans `openid`, qui exige des clés de signature asymétriques chez Supabase.
      additionalMetadata: { scopes_supported: ["email"], resource_name: "Éphéméride" },
    }),
    { headers: { "Access-Control-Allow-Origin": "*" } },
  );
}

export const OPTIONS = metadataCorsOptionsRequestHandler();
