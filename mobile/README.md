# Application mobile Éphéméride

L'agenda sur téléphone, côté public : liste et calendrier, filtres, fiches, favoris, abonnements, notifications, proposition d'événements. L'administration reste sur le site.

Expo SDK 58, React Native, Expo Router, React Query, TypeScript. Android pour l'instant ; rien dans le code n'empêche iOS.

## Installer l'application

Sur un téléphone Android, téléchargez [`ephemeride.apk`](https://github.com/Ephemeride44/ephemeride/releases/latest/download/ephemeride.apk), ouvrez-le et autorisez l'installation depuis cette source.

## Développer

```bash
pnpm install
pnpm start      # Expo ; `pnpm android` pour un émulateur, `pnpm web` pour un aperçu dans le navigateur
pnpm check      # types, lint, tests
```

Sans réglage, l'app lit les données du site en ligne. Pour une autre base, renseignez `EPHEMERIDE_SUPABASE_URL` et `EPHEMERIDE_SUPABASE_ANON_KEY`, et pour un autre site `EPHEMERIDE_SITE_URL`.

## D'où viennent les données

Le site publie ses réglages publics sur `/.well-known/ephemeride-app.json` (`src/app/.well-known/ephemeride-app.json/route.ts` à la racine du dépôt). L'app les embarque à la construction, puis les relit à chaque lancement pour le suivant : si la base déménage, les app installées suivent.

## Publier une version

Chaque pull request qui touche `mobile/` met à jour une version d'essai, toujours à la [même adresse](https://github.com/Ephemeride44/ephemeride/releases/download/mobile-apercu/ephemeride.apk).

Pour une version publique :

1. Changez `VERSION` (`AA.MM.JJ.n`, n-ième version du jour).
2. Fusionnez sur `main` : le workflow `mobile.yml` construit l'APK, l'essaie sur un émulateur et crée la release GitHub.

### Clé de signature

Avec les secrets GitHub `ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS` et `ANDROID_KEY_PASSWORD`, l'APK est signé avec votre clé. Sans eux, il l'est avec la clé de test d'Expo, connue de tous.

Android n'accepte une mise à jour que signée avec la même clé : changer de clé oblige à désinstaller l'app. Gardez-en une copie hors de GitHub, qui ne permet pas de relire un secret.

## Limites connues

- Pas encore de notification push sur le téléphone : il faut un projet Firebase. Les notifications s'affichent dans l'app, et le serveur envoie un e-mail à défaut de push.
- L'agenda réservé aux membres d'une organisation reste sur le site.
