import contactCopy from "@/content/contact.json";
import { SiteFooter, SiteHeader } from "@/components/site/SiteChrome";
import { ContactForm } from "@/components/native/ContactForm";
import { InlineText, Items, type Item } from "@/components/native/SectionParts";
import { uiStringsFor } from "@/lib/ui-strings";
import { siteConfig } from "@/lib/site-config";

type Section = { id: string; title: string; body?: string; items?: Item[] };

const copy = contactCopy as unknown as {
  title: string;
  description: string;
  h1: string;
  heroText: string;
  sections: Section[];
};

export function ContactPage() {
  const t = uiStringsFor("zh-CN");
  const first = copy.sections[0];
  const rest = copy.sections.slice(1);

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

          <div className="contact-grid">
            <section className="contact-card" aria-labelledby="contact-form-title">
              <h2 id="contact-form-title">{t.formSubmit}</h2>
              <ContactForm
                labels={{
                  email: t.formEmail,
                  message: t.formMessage,
                  submit: t.formSubmit,
                  hint: t.formHint,
                  sending: t.statusSending,
                  sent: t.statusSent,
                  failed: t.statusFailed,
                }}
              />
            </section>

            {first ? (
              <section className="contact-aside" id={first.id} aria-labelledby={`${first.id}-title`}>
                <h2 id={`${first.id}-title`}>{first.title}</h2>
                {first.body ? (
                  <p className="section-body">
                    <InlineText text={first.body} />
                  </p>
                ) : null}
                {first.items ? <Items items={first.items} /> : null}
              </section>
            ) : null}
          </div>

          {rest.map((section) => (
            <section key={section.id} id={section.id} className="band" aria-labelledby={`${section.id}-title`}>
              <h2 id={`${section.id}-title`}>{section.title}</h2>
              {section.body ? (
                <p className="section-body">
                  <InlineText text={section.body} />
                </p>
              ) : null}
              {section.items ? <Items items={section.items} /> : null}
            </section>
          ))}
        </div>
      </main>
      <SiteFooter config={siteConfig} />
    </>
  );
}

export default ContactPage;
