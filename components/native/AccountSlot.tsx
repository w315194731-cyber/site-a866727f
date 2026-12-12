"use client";

import { AccountArea } from "@/components/AccountArea";
import { fmt, uiStringsFor, type UiStrings } from "@/lib/ui-strings";

/**
 * The account area's words, built in the browser: AccountArea takes functions
 * (the plan line), and a server component cannot hand a function to a client one.
 */
function accountLabels(s: UiStrings) {
  return {
    signIn: s.signIn,
    comingSoon: s.signInSoon,
    signOut: s.signOut,
    manage: s.manageSubscription,
    upgrade: s.upgrade,
    account: s.account,
    plan: (planName: string) => fmt(s.planLine, { plan: planName }),
  };
}

export function AccountSlot({
  language,
  layout,
}: {
  language: string;
  layout?: "menu" | "list";
}) {
  const s = uiStringsFor(language);
  return <AccountArea layout={layout} labels={accountLabels(s)} />;
}
