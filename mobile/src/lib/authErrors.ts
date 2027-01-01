/** Erreurs courantes de connexion, en français. Supabase les renvoie en anglais. */
const MESSAGES: Record<string, string> = {
  invalid_credentials: "L'adresse e-mail ou le mot de passe est incorrect.",
  email_not_confirmed: "Confirmez d'abord votre adresse avec le lien reçu par e-mail.",
  user_already_exists: "Un compte existe déjà avec cette adresse.",
  email_address_invalid: "Cette adresse e-mail n'est pas valide.",
  weak_password: "Ce mot de passe est trop simple.",
  same_password: "Le nouveau mot de passe doit être différent de l'ancien.",
  over_email_send_rate_limit: "Trop d'e-mails envoyés. Réessayez dans quelques minutes.",
  over_request_rate_limit: "Trop de tentatives. Réessayez dans quelques minutes.",
};

export function authErrorMessage(error: { code?: string; message: string; name?: string }): string {
  if (error.name === "AuthRetryableFetchError") return "Connexion au serveur impossible. Vérifiez votre accès à Internet.";
  return (error.code && MESSAGES[error.code]) || error.message;
}
