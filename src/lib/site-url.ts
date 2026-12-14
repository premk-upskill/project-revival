/** Public address used in email links. Private preview addresses require a Lovable login, so emails point at the published site. */
export const PUBLIC_SITE_URL = "https://rulewise-choice-compass.lovable.app";

export function authRedirectUrl(path = "/auth/callback"): string {
  if (typeof window === "undefined") return PUBLIC_SITE_URL + path;
  const { origin, hostname } = window.location;
  const isPrivatePreview =
    hostname.startsWith("id-preview--") ||
    hostname.endsWith(".lovableproject.com") ||
    hostname === "localhost";
  return (isPrivatePreview ? PUBLIC_SITE_URL : origin) + path;
}
