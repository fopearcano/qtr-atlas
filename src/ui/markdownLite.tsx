import { Fragment, type ReactNode } from 'react';

/**
 * A tiny, dependency-free markdown renderer for agent replies. Handles
 * headings (###/####), bullets (- / •), **bold**, _italic_, and `code`.
 */

function inline(text: string, keyBase: string): ReactNode[] {
  const out: ReactNode[] = [];
  const re = /(\*\*[^*]+\*\*|_[^_]+_|`[^`]+`)/g;
  let last = 0;
  let m: RegExpExecArray | null;
  let i = 0;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(<Fragment key={`${keyBase}-t${i}`}>{text.slice(last, m.index)}</Fragment>);
    const tok = m[0];
    if (tok.startsWith('**')) out.push(<strong key={`${keyBase}-b${i}`}>{tok.slice(2, -2)}</strong>);
    else if (tok.startsWith('_')) out.push(<em key={`${keyBase}-i${i}`}>{tok.slice(1, -1)}</em>);
    else out.push(<code key={`${keyBase}-c${i}`}>{tok.slice(1, -1)}</code>);
    last = m.index + tok.length;
    i++;
  }
  if (last < text.length) out.push(<Fragment key={`${keyBase}-t${i}`}>{text.slice(last)}</Fragment>);
  return out;
}

export function MarkdownLite({ text }: { text: string }) {
  const lines = text.split('\n');
  const blocks: ReactNode[] = [];
  let bullets: string[] = [];

  const flush = (key: string) => {
    if (!bullets.length) return;
    blocks.push(
      <ul key={`ul-${key}`}>
        {bullets.map((b, i) => (
          <li key={i}>{inline(b, `li-${key}-${i}`)}</li>
        ))}
      </ul>,
    );
    bullets = [];
  };

  lines.forEach((raw, idx) => {
    const line = raw.trimEnd();
    if (/^####\s+/.test(line)) {
      flush(`${idx}`);
      blocks.push(<h5 key={idx}>{inline(line.replace(/^####\s+/, ''), `h5-${idx}`)}</h5>);
    } else if (/^###\s+/.test(line)) {
      flush(`${idx}`);
      blocks.push(<h4 key={idx}>{inline(line.replace(/^###\s+/, ''), `h4-${idx}`)}</h4>);
    } else if (/^\s*([-•])\s+/.test(line)) {
      bullets.push(line.replace(/^\s*([-•])\s+/, ''));
    } else if (line.trim() === '') {
      flush(`${idx}`);
    } else {
      flush(`${idx}`);
      blocks.push(<p key={idx}>{inline(line, `p-${idx}`)}</p>);
    }
  });
  flush('end');

  return <>{blocks}</>;
}
