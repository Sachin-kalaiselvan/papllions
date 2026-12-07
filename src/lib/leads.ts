// sends enquiries to the papillon lead pipeline (papillon-leads repo, runs on the VPS)
export const LEADS_API = (import.meta.env["VITE_LEADS_API"] as string | undefined) ?? "https://leadsapi.papilloninteriors.in";

export const WA_CONSENT =
  "I agree that Papillon Interiors may message me on WhatsApp (including an automated assistant) and call me about my interiors enquiry.";

export function utmFromUrl(extra: Record<string, string> = {}) {
  const q = new URLSearchParams(typeof location !== "undefined" ? location.search : "");
  const u: Record<string, string> = { ...extra };
  ["utm_source", "utm_medium", "utm_campaign", "utm_content", "gclid", "fbclid"].forEach((k) => {
    const v = q.get(k);
    if (v) u[k] = v;
  });
  return u;
}

export async function sendEnquiry(body: Record<string, unknown>) {
  const r = await fetch(`${LEADS_API}/intake/web`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ city: "Bengaluru", country: "IN", consent: true, consent_text: WA_CONSENT, page: location.pathname, ...body }),
  });
  if (!r.ok) {
    const d = await r.json().catch(() => ({}));
    throw new Error(d.detail || "failed");
  }
  return r.json() as Promise<{ ok: boolean; ref?: string }>;
}
