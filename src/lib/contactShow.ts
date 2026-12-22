/** Ajoute le spectacle choisi au sujet et au message du formulaire de contact, pour qu'il arrive dans l'email reçu. */
export function withShow(showName: string | undefined, subject: string, message: string) {
  if (!showName) return { subject, message };
  return {
    subject: `[${showName}] ${subject}`.slice(0, 200),
    message: `Spectacle souhaité : ${showName}\n\n${message}`.slice(0, 5000),
  };
}
