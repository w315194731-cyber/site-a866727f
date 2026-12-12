import Link from "next/link";
import pricingCopy from "@/content/pricing.json";
import { SiteFooter, SiteHeader } from "@/components/site/SiteChrome";
import {
  DataTable,
  FaqList,
  InlineText,
  Items,
  type Item,
  type TableSpec,
} from "@/components/native/SectionParts";
import { TIERS } from "@/lib/pricing";
import { uiStringsFor } from "@/lib/ui-strings";
import { siteConfig } from "@/lib/site-config";

type Section = {
  id: string;
  title: string;
  body?: string;
  items?: Item[];
  table?: TableSpec;
};

const copy = pricingCopy as unknown as {
  h1: string;
  heroText: string;
  sections: Section[];
};

/** The plans section's items carry "方案名：价格" — split so the price reads large. */
function splitTitle(title: string): { name: string; price: string } {
  const at = title.indexOf("：");
  if (at < 0) return { name: title, price: "" };
  return { name: title.slice(0, at), price: title.slice(at + 1) };
}


export function PricingPage() {
  const t = uiStringsFor("zh-CN");
  const plans = copy.sections.find((section) => section.id === "plans") ?? {
    id: "plans",
    title: "",
    items: [] as Item[],
  };
  const others = copy.sections.filter((section) => section.id !== "plans");
  const planItems = plans.items ?? [];

  return (
    <>
      <SiteHeader config={siteConfig} />
      <main id="main">
        <div className="wrap page-body">
          <header className="doc-head">
            <h1>{copy.h1}</h1>
            <p className="lede">
              <InlineText text={copy.heroText} />
            </p>
          </header>

          <section id={plans.id} className="plan-grid" aria-label={plans.title || undefined}>
            {TIERS.map((tier, index) => {
              const item = planItems[index];
              const { name, price } = splitTitle(item?.title ?? tier.name);
              const isEntry = tier.id === "pro";
              return (
                <article
                  key={tier.id}
                  className={isEntry ? "plan-card plan-card--entry" : "plan-card"}
                  data-tier={tier.id}
                  aria-labelledby={`plan-${tier.id}-name`}
                >
                  {isEntry ? <p className="plan-tag">{t.firstMonth}</p> : null}
                  <h2 className="plan-name" id={`plan-${tier.id}-name`}>
                    {name}
                  </h2>
                  <p className="plan-price">
                    <span className="plan-price-value">{price || tier.priceLabel}</span>
                  </p>
                  {item?.body ? (
                    <p className="plan-body">
                      <InlineText text={item.body} />
                    </p>
                  ) : null}
                  {tier.perks.length > 0 ? (
                    <ul className="plan-perks">
                      {tier.perks.map((perk) => (
                        <li key={perk}>{perk}</li>
                      ))}
                    </ul>
                  ) : null}
                  <div className="plan-action">
                    {tier.checkout ? (
                      <p className="plan-coming">{t.comingSoon}</p>
                    ) : (
                      <Link className="plan-free-cta" href="/#drill-tool">
                        {t.freeCta}
                      </Link>
                    )}
                  </div>
                </article>
              );
            })}
          </section>

          {others.map((section) => (
            <section key={section.id} id={section.id} className="band" aria-labelledby={`${section.id}-title`}>
              <h2 id={`${section.id}-title`}>{section.title}</h2>
              {section.body ? (
                <p className="section-body">
                  <InlineText text={section.body} />
                </p>
              ) : null}
              {section.items && section.id !== "faq" ? <Items items={section.items} /> : null}
              {section.id === "faq" && section.items ? (
                <FaqList
                  items={(section.items as unknown as Record<string, string>[]).map((entry) => ({
                    question: entry.question ?? entry.title ?? "",
                    answer: entry.answer ?? entry.body ?? "",
                  }))}
                />
              ) : null}
              {section.table ? <DataTable table={section.table} /> : null}
            </section>
          ))}
        </div>
      </main>
      <SiteFooter config={siteConfig} />
    </>
  );
}

export default PricingPage;
