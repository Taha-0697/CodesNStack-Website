import React from 'react';

interface ChatMessageTextProps {
  text: string;
}

function renderInline(line: string): React.ReactNode[] {
  const parts: React.ReactNode[] = [];
  const tokenRegex = /(\*\*[^*]+\*\*|`[^`]+`|https?:\/\/[^\s)]+)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let key = 0;

  while ((match = tokenRegex.exec(line)) !== null) {
    if (match.index > lastIndex) {
      parts.push(line.slice(lastIndex, match.index));
    }
    const token = match[0];
    if (token.startsWith('**') && token.endsWith('**')) {
      parts.push(
        <strong key={key++} className="font-bold">
          {token.slice(2, -2)}
        </strong>
      );
    } else if (token.startsWith('`') && token.endsWith('`')) {
      parts.push(
        <code
          key={key++}
          className="px-1 py-0.5 rounded bg-black/10 dark:bg-white/10 font-mono text-[11px]"
        >
          {token.slice(1, -1)}
        </code>
      );
    } else if (/^https?:\/\//.test(token)) {
      parts.push(
        <a
          key={key++}
          href={token}
          target="_blank"
          rel="noopener noreferrer"
          className="underline underline-offset-2 font-semibold break-all"
        >
          {token}
        </a>
      );
    }
    lastIndex = match.index + token.length;
  }

  if (lastIndex < line.length) {
    parts.push(line.slice(lastIndex));
  }
  return parts;
}

/**
 * Safe, lightweight markdown renderer for AI & agent chat messages.
 * Handles headings, bold, inline code, numbered/bulleted lists, and links
 * without using dangerouslySetInnerHTML.
 */
export const ChatMessageText: React.FC<ChatMessageTextProps> = ({ text }) => {
  // Normalize inline "**Header:** 1. Item 2. Item" into clean separate lines
  const normalized = text
    .replace(/(\*\*[^*]+:\*\*)\s*/g, '\n$1\n')
    .replace(/\s+(\d+\.\s+)/g, '\n$1')
    .replace(/\s+([-*•]\s+)/g, '\n$1')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

  const lines = normalized.split('\n');
  const blocks: React.ReactNode[] = [];
  let i = 0;

  while (i < lines.length) {
    const raw = lines[i].trim();
    if (!raw) {
      i++;
      continue;
    }

    // Markdown Heading (# / ## / ###)
    const headingMatch = raw.match(/^#{1,3}\s+(.*)$/);
    if (headingMatch) {
      blocks.push(
        <h4 key={`h-${i}`} className="font-bold text-[12px] tracking-tight pt-1">
          {renderInline(headingMatch[1])}
        </h4>
      );
      i++;
      continue;
    }

    // Standalone Bold Section Header (e.g. **Next Steps:**)
    if (/^\*\*[^*]+:\*\*$/.test(raw)) {
      blocks.push(
        <div key={`sh-${i}`} className="font-bold text-[12px] pt-1.5 pb-0.5">
          {raw.slice(2, -2)}
        </div>
      );
      i++;
      continue;
    }

    // Ordered List
    if (/^\d+\.\s+/.test(raw)) {
      const items: React.ReactNode[] = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
        items.push(
          <li key={`ol-item-${i}`} className="pl-0.5">
            {renderInline(lines[i].trim().replace(/^\d+\.\s+/, ''))}
          </li>
        );
        i++;
      }
      blocks.push(
        <ol key={`ol-${i}`} className="list-decimal list-inside space-y-1 pl-1">
          {items}
        </ol>
      );
      continue;
    }

    // Bullet List
    if (/^[-*•]\s+/.test(raw)) {
      const items: React.ReactNode[] = [];
      while (i < lines.length && /^[-*•]\s+/.test(lines[i].trim())) {
        items.push(
          <li key={`ul-item-${i}`} className="pl-0.5">
            {renderInline(lines[i].trim().replace(/^[-*•]\s+/, ''))}
          </li>
        );
        i++;
      }
      blocks.push(
        <ul key={`ul-${i}`} className="list-disc list-inside space-y-1 pl-1">
          {items}
        </ul>
      );
      continue;
    }

    // Normal Paragraph
    blocks.push(
      <p key={`p-${i}`} className="leading-relaxed">
        {renderInline(raw)}
      </p>
    );
    i++;
  }

  return <div className="space-y-1.5">{blocks}</div>;
};
