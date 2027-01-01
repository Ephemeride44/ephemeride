import { createMcpHandler } from "mcp-handler";
import { createCoverUpload, createCoverUploadSchema } from "@/lib/mcp/covers";
import {
  listCategories,
  proposeEvents,
  proposeEventsSchema,
  searchEvents,
  searchEventsSchema,
} from "@/lib/mcp/events";
import { asText } from "@/lib/mcp/result";
import { createServerSupabase } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const maxDuration = 60;

/**
 * Serveur MCP public. Il a les mêmes droits qu'un visiteur anonyme : lire
 * l'agenda et proposer des événements, qu'un admin doit ensuite valider.
 */
const handler = createMcpHandler(
  (server) => {
    server.registerTool(
      "search_events",
      {
        title: "Chercher dans l'agenda",
        description:
          "Liste les événements publiés sur Éphéméride, l'agenda du vignoble nantais. Les propositions en attente de validation n'y figurent pas.",
        inputSchema: searchEventsSchema,
        annotations: { readOnlyHint: true, openWorldHint: false },
      },
      async (input) => asText(await searchEvents(input)),
    );

    server.registerTool(
      "list_categories",
      {
        title: "Lister les catégories",
        description:
          "Liste les catégories d'événements acceptées. À consulter avant de renseigner categories.",
        annotations: { readOnlyHint: true, openWorldHint: false },
      },
      async () => asText(await listCategories()),
    );

    server.registerTool(
      "propose_events",
      {
        title: "Proposer des événements",
        description:
          "Propose un ou plusieurs événements à Éphéméride. Ils restent invisibles du public jusqu'à leur validation par un admin. Reprendre les informations telles que la source les donne, sans deviner une date ou un horaire manquant. Les doublons sont écartés et signalés : relancer la même liste est sans risque.",
        inputSchema: proposeEventsSchema,
        annotations: {
          readOnlyHint: false,
          destructiveHint: false,
          idempotentHint: true,
          openWorldHint: false,
        },
      },
      async (input) => {
        const summary = await proposeEvents(input);
        return { ...asText(summary), isError: summary.errors === input.events.length };
      },
    );

    server.registerTool(
      "create_cover_upload",
      {
        title: "Envoyer une affiche",
        description:
          "Prépare l'envoi d'une affiche depuis un fichier local, avec une commande à lancer dans un terminal. Pour une image déjà en ligne, passer directement son lien dans cover_image.",
        inputSchema: createCoverUploadSchema,
        annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: false },
      },
      async (input) => asText(await createCoverUpload(createServerSupabase(), input)),
    );
  },
  { serverInfo: { name: "ephemeride-public", version: "1.0.0" } },
);

export { handler as GET, handler as POST };
