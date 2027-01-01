# Éphéméride

L'agenda culturel et citoyen du vignoble nantais.

## Stack

- **Next.js 16** (App Router) + **React 19**
- **TypeScript**
- **Supabase** (base de données, auth, storage)
- **Tailwind CSS** + **shadcn/ui**
- **pnpm** (gestionnaire de paquets) · **Turbopack** (bundler)
- Déploiement **Vercel** (ISR natif)

## Architecture

Le site est rendu côté serveur avec de l'**ISR** (Incremental Static Regeneration) pour le référencement et la performance :

- `/` — page d'accueil (Server Component, ISR) : la liste publique des événements est rendue côté serveur, les filtres sont appliqués côté client.
- `/evenement/[slug]` — page détail par événement, générée statiquement (`generateStaticParams`), avec métadonnées dynamiques (OpenGraph) et données structurées **JSON-LD `Event`**.
- `/departement/[code]` — pages d'atterrissage par département.
- `/sitemap.xml` et `/robots.ts` — générés dynamiquement.
- `/admin/*`, `/signup`, `/reset-password` — espaces client (auth Supabase).
- `/api/mcp` — serveur MCP d'administration, avec connexion. Voir [Serveur MCP](#serveur-mcp).
- `/api/mcp/public` — serveur MCP anonyme : recherche et proposition d'événements.
- `/api/revalidate` — revalidation ISR à la demande, déclenchée après chaque mutation admin.

## Application mobile

L'application Android vit dans `mobile/` (Expo, projet pnpm indépendant). Installation, développement et publication : [mobile/README.md](mobile/README.md).

## Développement local

Prérequis : **Node.js 20+** et **pnpm**.

```sh
pnpm install
pnpm dev          # serveur de dev (Turbopack) sur http://localhost:8080
```

Autres scripts :

```sh
pnpm build        # build de production (Turbopack)
pnpm start        # sert le build de production
pnpm lint         # ESLint
```

## Variables d'environnement

Copier `.env.example` et renseigner les valeurs. Voir ce fichier pour la liste complète.

- `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` — Supabase (exposés au navigateur).
- `NEXT_PUBLIC_SITE_URL` — URL publique du site (canonical, OpenGraph, sitemap).
- `NEXT_PUBLIC_DEPARTMENTS` — départements proposés à la création d'un événement, ex : `44,49,85` (optionnel). Sans elle, tous les départements sont proposés. Elle est figée au build : redéployer après un changement.
- `NEXT_PUBLIC_POSTHOG_KEY`, `NEXT_PUBLIC_POSTHOG_HOST` — analytics (optionnel).
- `REVALIDATE_SECRET` — secret partagé pour `/api/revalidate` (usage serveur/webhook).
- `RESEND_API_KEY`, `RESEND_FROM` — envoi d'e-mails via Resend (Edge Functions).
- `RESEND_EMAIL_RECEIVED_FORWARD` — adresse(s) de redirection des e-mails entrants (séparées par des virgules). Voir [Redirection des e-mails entrants](#redirection-des-e-mails-entrants-resend).
- `RESEND_WEBHOOK_SECRET` — secret de signature du webhook Resend `email.received`.

Les secrets serveur (`SUPABASE_DB_URL`, `REVALIDATE_SECRET`) et les secrets Resend vont dans `.env.local` (non versionné).

## Serveur MCP

`/api/mcp/public` expose l'agenda aux agents (Claude, etc.) avec ces outils :

- `search_events` : cherche dans les événements publiés (dates, commune, département, nom) ;
- `list_categories` : catégories acceptées, gérées dans _Administration → Paramètres_ ;
- `propose_events` : propose jusqu'à 30 événements par appel. Ils arrivent avec le statut `pending` et doivent être **validés dans l'admin**, comme ceux du formulaire public.

Les deux serveurs gèrent aussi les affiches, par le champ `cover_image` :

- **image en ligne** : donner son lien direct. Le site en garde une copie réduite à 1600 px et convertie en WebP ;
- **fichier local** : `create_cover_upload` donne une commande `curl` à lancer, puis la valeur de `cover_image` à utiliser. L'agent doit donc avoir un terminal et un accès réseau à Supabase, comme Claude Code.

Formats acceptés : JPEG, PNG, WebP, GIF (première image) et AVIF, 15 Mo au plus. Si l'affiche échoue à la création, l'événement est créé sans elle et la réponse le signale.

Le serveur public n'a pas d'authentification : il utilise la clé anonyme et n'a donc pas plus de droits qu'un visiteur du site. Une proposition déjà envoyée n'est pas recréée, ce qui permet de relancer un agent régulièrement sur la même page.

Connexion :

- **claude.ai** : _Connecteurs_ → _Ajouter un connecteur personnalisé_ → `https://ephemeride.link/api/mcp/public`, sans authentification ;
- **Claude Code** : `claude mcp add --transport http ephemeride https://ephemeride.link/api/mcp/public`.

Exemple de demande :

> Lis https://dondesang.efs.sante.fr/trouver-une-collecte?ville=44190 et propose chaque prochaine collecte à Éphéméride, avec le lien de la collecte.

### Administration

`/api/mcp` demande de **se connecter avec son compte Éphéméride**. Un admin n'a besoin que de cette adresse. Il reprend les droits du dashboard : un super admin gère tout, les autres comptes gèrent les événements de leurs organisations. Outils :

- `search_events` : cherche dans les événements publiés ;
- `list_categories` : catégories acceptées ;
- `list_organizations` : organisations administrées par le compte ;
- `create_events` : publie directement, sans validation ;
- `list_pending_events` : propositions en attente ;
- `review_events` : accepte ou refuse des propositions ;
- `update_event` : corrige un événement, ou le marque complet ou annulé.

Publier ou accepter un événement alerte les abonnés, comme depuis le dashboard.

La connexion passe par le serveur OAuth 2.1 de Supabase Auth, à activer une fois. L'instance est auto-hébergée : ces réglages n'apparaissent pas dans le Studio.

1. Ajouter au service `auth` (Coolify : `supabase-auth`, dans le fichier compose), puis redéployer :

   ```yaml
   - GOTRUE_OAUTH_SERVER_ENABLED=true
   - GOTRUE_OAUTH_SERVER_AUTHORIZATION_PATH=/oauth/consent
   - GOTRUE_OAUTH_SERVER_ALLOW_DYNAMIC_REGISTRATION=true
   ```

2. Au même endroit, vérifier que `GOTRUE_SITE_URL` est l'adresse du site et que `GOTRUE_JWT_ISSUER` vaut `<NEXT_PUBLIC_SUPABASE_URL>/auth/v1`. Sans cette valeur, GoTrue publie des adresses OAuth incomplètes.
3. Ouvrir sans clé d'API, dans la passerelle (Kong ou Envoy), `/auth/v1/oauth/authorize`, `/auth/v1/oauth/token`, `/auth/v1/oauth/userinfo`, `/auth/v1/oauth/clients/register` et `/.well-known/oauth-authorization-server/auth/v1`. Les fichiers récents de Supabase contiennent déjà ces routes.

Détails : [guide Supabase pour l'auto-hébergement](https://supabase.com/docs/guides/self-hosting/self-hosted-oauth-server).

Connexion : même procédure que plus haut, avec l'adresse `https://ephemeride.link/api/mcp` et une authentification OAuth.

## Types Supabase

```sh
make supabase-types   # régénère src/lib/database.types.ts
```

## Redirection des e-mails entrants (Resend)

Le domaine peut **recevoir** des e-mails via la fonctionnalité _Inbound_ de Resend. L'Edge Function Supabase [`forward-inbound-email`](supabase/functions/forward-inbound-email/index.ts) écoute l'événement webhook `email.received` et **redirige** chaque message reçu vers la ou les adresses définies dans `RESEND_EMAIL_RECEIVED_FORWARD`.

Le webhook Resend ne transmet que des **métadonnées**. La fonction récupère donc le corps du mail (`GET /emails/receiving/{id}`) puis ses pièces jointes (`GET /emails/receiving/{id}/attachments`), avant de **ré-émettre** un nouveau message depuis le domaine vérifié (`RESEND_FROM`). Le `reply-to` pointe vers l'expéditeur d'origine, et un bandeau « Redirigé via Éphéméride » est ajouté. Les pièces jointes dépassant ~25 Mo cumulés sont omises et signalées dans le bandeau.

La fonction reste **inerte** tant que `RESEND_EMAIL_RECEIVED_FORWARD` est vide.

### Configuration

1. Renseigner dans `.env.local` (non versionné) :

   ```sh
   RESEND_API_KEY=re_xxx
   RESEND_FROM=Éphéméride <bonjour@ephemeride.link>   # domaine vérifié dans Resend
   RESEND_EMAIL_RECEIVED_FORWARD=leny.bernard@gmail.com   # plusieurs adresses possibles, séparées par des virgules
   RESEND_WEBHOOK_SECRET=                              # rempli à l'étape 3
   ```

2. Déployer la fonction et noter son URL :

   ```sh
   make deploy-fn FN=forward-inbound-email
   # → https://<project-ref>.supabase.co/functions/v1/forward-inbound-email
   ```

3. Côté **Resend** → _Webhooks_ → _Add Endpoint_ :
   - **URL** : l'URL de la fonction (étape 2) ;
   - **Événement** : `email.received` ;
   - copier le **Signing Secret** affiché (format `whsec_…`) dans `RESEND_WEBHOOK_SECRET` (`.env.local`).

4. Pousser les secrets vers l'Edge Function :

   ```sh
   make supabase-secrets-email
   ```

Logs en cas de souci : `npx supabase functions logs forward-inbound-email`.
