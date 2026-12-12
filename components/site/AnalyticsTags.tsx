"use client";
// The owner's analytics tags (lib/site-config.json "analyticsTags"), loaded on
// the production site only: the preview worker stays unindexed and untracked.
// Renders nothing; each tag the owner connected is appended in one effect after
// the page is interactive, never in the server-rendered HTML. A build that has
// no analyticsTags (nothing connected yet) loads nothing.
import { useEffect } from "react";
import rawSiteConfig from "@/lib/site-config.json";
import { isPreviewDeployment } from "@/lib/site-config";

type AnalyticsTags = {
  ga4?: string;
  gtm?: string;
  plausible?: { src?: string; domain?: string };
  clarity?: string;
  cloudflare?: string;
};

function appendScript(src: string, attributes: Record<string, string> = {}): void {
  if (document.querySelector(`script[src="${src}"]`)) return;
  const script = document.createElement("script");
  script.async = true;
  script.src = src;
  for (const [name, value] of Object.entries(attributes)) script.setAttribute(name, value);
  document.head.appendChild(script);
}

export function AnalyticsTags() {
  useEffect(() => {
    if (isPreviewDeployment()) return;
    const tags = (rawSiteConfig as { analyticsTags?: AnalyticsTags }).analyticsTags;
    if (!tags || typeof tags !== "object") return;
    const w = window as unknown as Record<string, any>;
    if (w.__shipsiteAnalytics) return;
    w.__shipsiteAnalytics = true;

    if (tags.ga4) {
      w.dataLayer = w.dataLayer || [];
      w.gtag =
        w.gtag ||
        function gtag() {
          // eslint-disable-next-line prefer-rest-params
          w.dataLayer.push(arguments);
        };
      w.gtag("js", new Date());
      w.gtag("config", tags.ga4);
      appendScript(`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(tags.ga4)}`);
    }

    if (tags.gtm) {
      w.dataLayer = w.dataLayer || [];
      w.dataLayer.push({ "gtm.start": Date.now(), event: "gtm.js" });
      appendScript(`https://www.googletagmanager.com/gtm.js?id=${encodeURIComponent(tags.gtm)}`);
    }

    if (tags.plausible?.src) {
      appendScript(
        tags.plausible.src,
        tags.plausible.domain ? { "data-domain": tags.plausible.domain } : {}
      );
    }

    if (tags.clarity) {
      w.clarity =
        w.clarity ||
        function clarity() {
          // eslint-disable-next-line prefer-rest-params
          (w.clarity.q = w.clarity.q || []).push(arguments);
        };
      appendScript(`https://www.clarity.ms/tag/${encodeURIComponent(tags.clarity)}`);
    }

    if (tags.cloudflare) {
      appendScript("https://static.cloudflareinsights.com/beacon.min.js", {
        "data-cf-beacon": JSON.stringify({ token: tags.cloudflare }),
      });
    }
  }, []);

  return null;
}
