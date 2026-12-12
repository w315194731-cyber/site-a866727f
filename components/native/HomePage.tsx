import homeCopy from "@/content/home.json";
import { SiteFooter, SiteHeader } from "@/components/site/SiteChrome";
import { DrillTool } from "@/components/native/DrillTool";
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

const copy = homeCopy as unknown as {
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

function SectionInner({ section, faq }: { section: Section; faq: { question: string; answer: string }[] }) {
  return (
    <>
      <h2 id={`${section.id}-title`}>{section.title}</h2>
      {section.body ? (
        <p className="section-body">
          <InlineText text={section.body} />
        </p>
      ) : null}
      {section.items && faq.length === 0 ? <Items items={asItems(section.items)} /> : null}
      {section.steps ? <Steps items={section.steps} /> : null}
      {section.table ? <DataTable table={section.table} /> : null}
      {faq.length > 0 ? <FaqList items={faq} /> : null}
    </>
  );
}

export function HomePage() {
  const t = uiStringsFor("zh-CN");

  return (
    <>
      <SiteHeader config={siteConfig} />
      <main id="main">
        <section className="board-hero" id="practice" aria-labelledby="home-title">
          <div className="wrap">
            <h1 className="hero-title" id="home-title">
              {copy.h1}
            </h1>
            <div className="hero-tool" id="drill-tool">
              <DrillTool strings={t} />
            </div>
          </div>
        </section>

        <div className="wrap page-body">
          <p className="lede">
            <InlineText text={copy.heroText} />
          </p>

          {copy.sections.map((section) => {
            const faq = section.id === "faq" ? faqEntries(copy.faq) : [];
            const image = section.image;
            return (
              <section key={section.id} id={section.id} className="band" aria-labelledby={`${section.id}-title`}>
                <SectionInner section={section} faq={faq} />
                {image ? (
                  <figure className="band-figure ss-media">
                    <img src={image.src} alt={image.alt} loading="lazy" decoding="async" />
                    {image.caption ? <figcaption>{image.caption}</figcaption> : null}
                  </figure>
                ) : null}
              </section>
            );
          })}

          <section className="band mock-band" id="mock-paper-tool" aria-labelledby="mock-paper-tool-title">
            <h2 id="mock-paper-tool-title">{t.mockPaperLabel}</h2>
            <MockTool strings={t} />
          </section>

          <section className="closing" aria-labelledby="closing-title">
            <h2 id="closing-title">{t.closingDrillTitle}</h2>
            <a className="closing-cta" href="#drill-tool">
              {t.closingDrillCta}
            </a>
          </section>
        </div>
      </main>
      <SiteFooter config={siteConfig} />
    </>
  );
}

export default HomePage;
