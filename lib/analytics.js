// Tiny analytics helper. Does nothing unless GA4 (gtag) is present, so it is
// safe to call from anywhere. Events only fire when NEXT_PUBLIC_GA_ID is set.
export function track(event, params = {}) {
  if (typeof window === "undefined") return;
  if (typeof window.gtag === "function") {
    window.gtag("event", event, params);
  }
}
