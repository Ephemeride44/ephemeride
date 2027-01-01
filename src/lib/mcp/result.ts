/** Réponse d'outil MCP : le JSON en texte, lisible par tous les clients. */
export const asText = (value: unknown) => ({
  content: [{ type: "text" as const, text: JSON.stringify(value, null, 2) }],
});
