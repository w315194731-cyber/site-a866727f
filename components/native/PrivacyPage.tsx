import privacyCopy from "@/content/privacy.json";
import { SiteFooter, SiteHeader } from "@/components/site/SiteChrome";
import { InlineText, Items, type Item } from "@/components/native/SectionParts";
import { uiStringsFor } from "@/lib/ui-strings";
import { siteConfig } from "@/lib/site-config";

type Section = { id: string; title: string; body?: string; items?: Item[] };

const copy = privacyCopy as unknown as {
  h1: string;
  heroText: string;
  sections: Section[];
};

export function PrivacyPage() {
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

          <div className="doc-grid">
            <nav className="doc-index" aria-label={t.docIndexTitle}>
              <p className="doc-index-title">{t.docIndexTitle}</p>
              <ol>
                {copy.sections.map((section) => (
                  <li key={section.id}>
                    <a href={`#${section.id}`}>{section.title}</a>
                  </li>
                ))}
              </ol>
            </nav>

            <div className="doc-sections">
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
        </div>
      </main>
      <SiteFooter config={siteConfig} />
    </>
  );
}

export default PrivacyPage;
