const htmlEntityMap: Record<string, string> = {
  amp: "&",
  apos: "'",
  gt: ">",
  lt: "<",
  nbsp: " ",
  quot: '"',
};

function decodeHtmlEntities(value: string): string {
  return value.replace(/&(#x?[0-9a-f]+|[a-z]+);?/gi, (fullMatch, rawEntity: string) => {
    const entity = rawEntity.toLowerCase();

    if (entity in htmlEntityMap) {
      return htmlEntityMap[entity];
    }

    if (entity.startsWith("#x")) {
      const codePoint = Number.parseInt(entity.slice(2), 16);
      return Number.isNaN(codePoint) ? fullMatch : String.fromCodePoint(codePoint);
    }

    if (entity.startsWith("#")) {
      const codePoint = Number.parseInt(entity.slice(1), 10);
      return Number.isNaN(codePoint) ? fullMatch : String.fromCodePoint(codePoint);
    }

    return fullMatch;
  });
}

export function normalizeNotePlainText(value: string): string {
  return decodeHtmlEntities(value)
    .replace(/\u00a0/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function summarizeNoteHtml(html: string, maxLength = 180): string {
  return normalizeNotePlainText(html.replace(/<[^>]+>/g, " ")).slice(0, maxLength);
}
