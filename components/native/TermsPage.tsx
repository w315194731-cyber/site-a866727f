import Link from "next/link";
import termsCopy from "@/content/terms.json";
import { SiteFooter, SiteHeader } from "@/components/site/SiteChrome";
import { InlineText, Items, type Item } from "@/components/native/SectionParts";
import { uiStringsFor } from "@/lib/ui-strings";
import { siteConfig } from "@/lib/site-config";

type Section = { id: string; title: string; body?: string; items?: Item[] };

const copy = termsCopy as unknown as {
  h1: string;
  heroText: string;
  sections: Section[];
};

export function TermsPage() {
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

          <div className="terms-body">
            {copy.sections.map((section, index) => (
              <section key={section.id} id={section.id} className="terms-section" aria-labelledby={`${section.id}-title`}>
                <p className="terms-num" aria-hidden="true">
                  {index + 1}
                </p>
                <div className="terms-content">
                  <h2 id={`${section.id}-title`}>{section.title}</h2>
                  {section.body ? (
                    <p>
                      <InlineText text={section.body} />
                    </p>
                  ) : null}
                  {section.items ? <Items items={section.items} /> : null}
                </div>
              </section>
            ))}
          </div>

          <p className="doc-next">
            <Link href="/pricing/">{t.pricing}</Link>
            <Link href="/refund/">{t.refund}</Link>
            <Link href="/privacy/">{t.privacy}</Link>
          </p>
        </div>
      </main>
      <SiteFooter config={siteConfig} />
    </>
  );
}

export default TermsPage;
