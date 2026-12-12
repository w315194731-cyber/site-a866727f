import cookiesCopy from "@/content/cookies.json";
import { SiteFooter, SiteHeader } from "@/components/site/SiteChrome";
import { InlineText, Items, type Item } from "@/components/native/SectionParts";
import { uiStringsFor } from "@/lib/ui-strings";
import { siteConfig } from "@/lib/site-config";

type Section = { id: string; title: string; body?: string; items?: Item[] };

const copy = cookiesCopy as unknown as {
  h1: string;
  heroText: string;
  sections: Section[];
};

export function CookiesPage() {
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

          <div className="keys-table" role="region" aria-label={copy.h1} tabIndex={0}>
            <div className="ss-scroll">
              <table className="mx-table">
                <caption className="mx-table-caption">{t.storageKeyTitle}</caption>
                <thead>
                  <tr>
                    <th scope="col">{t.storageKeyCol}</th>
                    <th scope="col">{t.storageKeyWhatCol}</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <th scope="row">macro-bank:drill:v1</th>
                    <td>{t.storageKeyDrill}</td>
                  </tr>
                  <tr>
                    <th scope="row">macro-bank:mock:v1</th>
                    <td>{t.storageKeyMock}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          <div className="doc-sections doc-sections--wide">
            {copy.sections.map((section) => (
              <section key={section.id} id={section.id} className="doc-section" aria-labelledby={`${section.id}-title`}>
                <h2 id={`${section.id}-title`}>{section.title}</h2>
                {section.body ? (
                  <p>
                    <InlineText text={section.body} />
                  </p>
                ) : null}
                {section.items ? <Items items={section.items} /> : null}
              </section>
            ))}
          </div>
        </div>
      </main>
      <SiteFooter config={siteConfig} />
    </>
  );
}

export default CookiesPage;
