import mockCopy from "@/content/mock.json";
import { SiteFooter, SiteHeader } from "@/components/site/SiteChrome";
import { MockTool } from "@/components/native/MockTool";
import {
  DataTable,
  FaqList,
  InlineText,
  Items,
  Steps,
  type Item,
  type Step,
  type TableSpec,
} from "@/components/native/SectionParts";
import { uiStringsFor } from "@/lib/ui-strings";
import { siteConfig } from "@/lib/site-config";

type Figure = { src: string; alt: string; caption?: string };
type FaqEntry = { question?: string; answer?: string; title?: string; body?: string };

type Section = {
  id: string;
  title: string;
  body?: string;
  items?: Item[];
  steps?: Step[];
  table?: TableSpec;
  image?: Figure;
};

const copy = mockCopy as unknown as {
  title: string;
  description: string;
  h1: string;
  heroText: string;
  sections: Section[];
  faq?: FaqEntry[];
};

function asItems(list: unknown): Item[] {
  return Array.isArray(list) ? (list as Item[]) : [];
}

function faqEntries(list: unknown): { question: string; answer: string }[] {
  if (!Array.isArray(list)) return [];
  return (list as FaqEntry[]).map((entry) => ({
    question: entry.question ?? entry.title ?? "",
    answer: entry.answer ?? entry.body ?? "",
  }));
}

export function MockPage() {
  const t = uiStringsFor("zh-CN");

  return (
    <>
      <SiteHeader config={siteConfig} />
      <main id="main">
        <section className="board-hero" aria-labelledby="mock-title">
          <div className="wrap">
            <h1 className="hero-title" id="mock-title">
              {copy.h1}
            </h1>
            <div className="hero-tool" id="mock-tool">
              <MockTool strings={t} />
            </div>
          </div>
        </section>

        <div className="wrap page-body">
          <p className="lede">
            <InlineText text={copy.heroText} />
          </p>

          {copy.sections.map((section) => {
            const faq = section.id === "faq" ? faqEntries(copy.faq) : [];
            return (
              <section key={section.id} id={section.id} className="band" aria-labelledby={`${section.id}-title`}>
                <h2 id={`${section.id}-title`}>{section.title}</h2>
                {section.body ? (
                  <p className="section-body">
                    <InlineText text={section.body} />
                  </p>
                ) : null}
                {section.items && faq.length === 0 ? <Items items={asItems(section.items)} /> : null}
                {section.steps ? <Steps items={section.steps} /> : null}
                {section.table ? <DataTable table={section.table} /> : null}
                {section.image ? (
                  <figure className="ss-media">
                    <img src={section.image.src} alt={section.image.alt} loading="lazy" decoding="async" />
                    {section.image.caption ? <figcaption>{section.image.caption}</figcaption> : null}
                  </figure>
                ) : null}
                {faq.length > 0 ? <FaqList items={faq} /> : null}
              </section>
            );
          })}

          <section className="closing" aria-labelledby="mock-closing-title">
            <h2 id="mock-closing-title">{t.closingMockTitle}</h2>
            <a className="closing-cta" href="#mock-tool">
              {t.mockStart}
            </a>
          </section>
        </div>
      </main>
      <SiteFooter config={siteConfig} />
    </>
  );
}

export default MockPage;
