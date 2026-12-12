import type { ReactNode } from "react";
import Link from "next/link";

/** Approved copy carries [inline links](/path/); render them, never invent copy. */
export function InlineText({ text }: { text: string }) {
  const parts: ReactNode[] = [];
  const pattern = /\[([^\]]+)\]\(([^)]+)\)/g;
  let last = 0;
  let match: RegExpExecArray | null;
  let key = 0;
  while ((match = pattern.exec(text)) !== null) {
    if (match.index > last) parts.push(text.slice(last, match.index));
    const label = match[1];
    const href = match[2];
    parts.push(
      href.startsWith("/") ? (
        <Link key={`l${key++}`} href={href}>
          {label}
        </Link>
      ) : (
        <a key={`l${key++}`} href={href} rel="noreferrer noopener" target="_blank">
          {label}
        </a>
      ),
    );
    last = match.index + match[0].length;
  }
  if (last < text.length) parts.push(text.slice(last));
  return <>{parts}</>;
}

export type Item = { title?: string; body?: string };
export type Step = { title?: string; body?: string };

export type TableSpec = {
  caption?: string;
  columns: string[];
  rows: { cells: string[] }[];
  lastCheckedAt?: string;
};

export function Items({ items }: { items: Item[] }) {
  return (
    <ul className="mx-items">
      {items.map((item, index) => (
        <li key={item.title ?? index}>
          {item.title ? <strong className="mx-item-title">{item.title}</strong> : null}
          {item.body ? (
            <span className="mx-item-body">
              <InlineText text={item.body} />
            </span>
          ) : null}
        </li>
      ))}
    </ul>
  );
}

export function Steps({ items }: { items: Step[] }) {
  return (
    <ol className="mx-steps">
      {items.map((item, index) => (
        <li key={item.title ?? index}>
          <span className="mx-step-num" aria-hidden="true">
            {index + 1}
          </span>
          <span className="mx-step-body">
            {item.title ? <strong className="mx-item-title">{item.title}</strong> : null}
            {item.body ? (
              <span className="mx-item-body">
                <InlineText text={item.body} />
              </span>
            ) : null}
          </span>
        </li>
      ))}
    </ol>
  );
}

export function DataTable({ table }: { table: TableSpec }) {
  return (
    <figure className="mx-table-figure">
      <div className="ss-scroll mx-table-scroll">
        <table className="mx-table">
          {table.caption ? <caption className="mx-table-caption">{table.caption}</caption> : null}
          <thead>
            <tr>
              {table.columns.map((column) => (
                <th key={column} scope="col">
                  {column}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {table.rows.map((row, index) => (
              <tr key={index}>
                {row.cells.map((cell, cellIndex) =>
                  cellIndex === 0 ? (
                    <th key={cellIndex} scope="row">
                      {cell}
                    </th>
                  ) : (
                    <td key={cellIndex}>{cell}</td>
                  ),
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {table.lastCheckedAt ? (
        <figcaption className="mx-table-checked">
          核实日期 <time dateTime={table.lastCheckedAt}>{table.lastCheckedAt}</time>
        </figcaption>
      ) : null}
    </figure>
  );
}

export function FaqList({ items }: { items: { question: string; answer: string }[] }) {
  return (
    <div className="mx-faq">
      {items.map((item) => (
        <details key={item.question} className="mx-faq-item">
          <summary>
            <span>{item.question}</span>
            <span className="mx-faq-mark" aria-hidden="true" />
          </summary>
          <p>
            <InlineText text={item.answer} />
          </p>
        </details>
      ))}
    </div>
  );
}
