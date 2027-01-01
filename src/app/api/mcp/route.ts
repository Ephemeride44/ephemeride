import { createMcpHandler } from "mcp-handler";
import {
  proposeEvents,
  proposeEventsSchema,
  searchEvents,
  searchEventsSchema,
} from "@/lib/mcp/events";

export const runtime = "nodejs";
export const maxDuration = 60;

const asText = (value: unknown) => ({
  content: [{ type: "text" as const, text: JSON.stringify(value, null, 2) }],
});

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
  },
  { serverInfo: { name: "ephemeride", version: "1.0.0" } },
);

export { handler as GET, handler as POST };
