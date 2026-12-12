import Link from "next/link";
import refundCopy from "@/content/refund.json";
import { SiteFooter, SiteHeader } from "@/components/site/SiteChrome";
import {
  DataTable,
  InlineText,
  Items,
  Steps,
  type Item,
  type Step,
  type TableSpec,
} from "@/components/native/SectionParts";
import { uiStringsFor } from "@/lib/ui-strings";
import { siteConfig } from "@/lib/site-config";

type Section = {
  id: string;
  title: string;
  body?: string;
  items?: Item[];
  steps?: Step[];
  table?: TableSpec;
};

const copy = refundCopy as unknown as {
  h1: string;
  heroText: string;
  sections: Section[];
};

export function RefundPage() {
  const t = uiStringsFor("zh-CN");

  return (
    <>
      <SiteHeader config={siteConfig} />
      <main id="main">
        <div className="wrap">
          <header className="doc-head">
            <h1>{copy.h1}</h1>
            <p className="lede">
              <InlineText text={copy.heroText} />
            </p>
          </header>

          <div className="refund-body">
            {copy.sections.map((section) => (
              <section key={section.id} id={section.id} className="band" aria-labelledby={`${section.id}-title`}>
                <h2 id={`${section.id}-title`}>{section.title}</h2>
                {section.body ? (
                  <p className="section-body">
                    <InlineText text={section.body} />
                  </p>
                ) : null}
                {section.steps ? <Steps items={section.steps} /> : null}
                {section.items ? <Items items={section.items} /> : null}
                {section.table ? <DataTable table={section.table} /> : null}
              </section>
            ))}
          </div>

          <section className="closing" aria-labelledby="refund-cta-title">
            <h2 id="refund-cta-title">{t.refundCtaTitle}</h2>
            <p className="section-body">{t.refundCtaBody}</p>
            <Link className="ss-primary closing-cta" href="/contact/">
              {t.contact}
            </Link>
          </section>
        </div>
      </main>
      <SiteFooter config={siteConfig} />
    </>
  );
}

export default RefundPage;
