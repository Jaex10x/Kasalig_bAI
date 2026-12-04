import { useState } from 'react';
import { noteSlug } from '../../data/notes';

/* ---------------------------------------------------------------------------
 * The pieces of a study note (src/data/notes.js), shared by the Course notes
 * page and the Study guide page.
 * ------------------------------------------------------------------------- */

/** A code sample with its language and a copy button. */
export function CodeBlock({ lang, text }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      setCopied(false);
    }
  };
  return (
    <figure className="kd-note-code">
      <figcaption>
        <span>{!lang || lang === 'text' ? 'Example' : lang.toUpperCase()}</span>
        {lang && lang !== 'text' && (
          <button type="button" onClick={copy}>
            {copied ? 'Copied' : 'Copy'}
          </button>
        )}
      </figcaption>
      <pre>
        <code>{text}</code>
      </pre>
    </figure>
  );
}

/** One block of a note: paragraph, sub-heading, code, list, table or tip. */
export function NoteBlock({ block }) {
  switch (block.type) {
    case 'p':
      return <p>{block.text}</p>;
    case 'h':
      return <h3>{block.text}</h3>;
    case 'code':
      return <CodeBlock lang={block.lang} text={block.text} />;
    case 'list':
      return (
        <ul>
          {block.items.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      );
    case 'table':
      return (
        <div className="kd-table-wrap">
          <table className="kd-table kd-note-table">
            <thead>
              <tr>
                {block.head.map((cell) => (
                  <th key={cell} scope="col">{cell}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {block.rows.map((row) => (
                <tr key={row.join('|')}>
                  {row.map((cell, i) => (
                    <td key={`${i}-${cell}`}>{cell}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    case 'tip':
      return (
        <p className="kd-note-tip">
          <b>Tip</b> {block.text}
        </p>
      );
    default:
      return null;
  }
}

/**
 * The body of a note: its sections, common mistakes and the self-check. idPrefix keeps the
 * section anchors unique when a note is shown inside another page.
 */
export function NoteSections({ note, idPrefix = '' }) {
  return (
    <>
      {note.sections.map((s) => (
        <section key={s.heading} id={`${idPrefix}${noteSlug(s.heading)}`} className="kd-note-section">
          <h3 className="kd-note-h">{s.heading}</h3>
          {s.blocks.map((b, i) => (
            <NoteBlock key={`${s.heading}-${i}`} block={b} />
          ))}
        </section>
      ))}

      <section id={`${idPrefix}mistakes`} className="kd-note-section kd-note-mistakes">
        <h3 className="kd-note-h">Common mistakes</h3>
        <ul>
          {note.mistakes.map((m) => (
            <li key={m}>{m}</li>
          ))}
        </ul>
      </section>

      <section id={`${idPrefix}check`} className="kd-note-section">
        <h3 className="kd-note-h">Check yourself</h3>
        <p>{note.check.question}</p>
        <details className="kd-note-answer">
          <summary>Show the answer</summary>
          <p>{note.check.answer}</p>
        </details>
      </section>
    </>
  );
}
