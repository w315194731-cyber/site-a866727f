"use client";

import { useEffect, useState } from "react";

type Props = {
  href: string;
  product: string;
  label: string;
  missingLabel: string;
  missingNote: string;
  contactHref: string;
  contactLabel: string;
};

/**
 * A paid plan's call to action. The checkout control only exists once the
 * Worker reports a bound payment key; until then the page says so plainly
 * instead of sending a buyer to a checkout that cannot take money.
 */
export function PayStatusCta({
  href,
  product,
  label,
  missingLabel,
  missingNote,
  contactHref,
  contactLabel,
}: Props) {
  const [keysBound, setKeysBound] = useState(false);

  useEffect(() => {
    let live = true;
    fetch("/api/pay/status", { headers: { accept: "application/json" } })
      .then((response) => (response.ok ? response.json() : null))
      .then((data: { keysBound?: boolean } | null) => {
        if (live && data && data.keysBound === true) setKeysBound(true);
      })
      .catch(() => {
        /* the page keeps its not-connected state */
      });
    return () => {
      live = false;
    };
  }, []);

  if (keysBound) {
    return (
      <a className="ss-primary plan-cta" href={href} data-shipsite-checkout data-product={product}>
        {label}
      </a>
    );
  }

  return (
    <div className="plan-wait">
      <span className="plan-wait-label">{missingLabel}</span>
      <p className="plan-wait-note">{missingNote}</p>
      <a className="plan-wait-link" href={contactHref}>
        {contactLabel}
      </a>
    </div>
  );
}

export default PayStatusCta;
