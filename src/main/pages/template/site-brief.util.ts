export interface SiteReference {
    label: string;
    url: string;
}

/** 사이트 정보 폼의 입력값 */
export interface SiteBrief {
    name: string;
    id: string;
    keywords: string[];
    path: string;
    customers: string[];
    references: SiteReference[];
    colors: string[];
    preferences: string[];
}

const RESERVED_YAML_WORDS = /^(true|false|null|yes|no|on|off|y|n)$/i;
const PLAIN_YAML_TEXT = /^[\p{L}/](?:[\p{L}\p{N} _./,()?!%&=+~-]|:(?=\S))*$/u;

export function createSiteId(): string {
    const now = new Date();
    const timestamp =
        `${now.getFullYear()}` +
        `${now.getMonth() + 1}`.padStart(2, '0') +
        `${now.getDate()}`.padStart(2, '0') +
        `${now.getHours()}`.padStart(2, '0') +
        `${now.getMinutes()}`.padStart(2, '0') +
        `${now.getSeconds()}`.padStart(2, '0') +
        `${now.getMilliseconds()}`.padStart(3, '0');
    const randomOne = Math.floor(Math.random() * 32768);
    const randomTwo = Math.floor(Math.random() * 32768);
    const randomNumber = (randomOne * 32768 + randomTwo) % 100000000;
    return `${timestamp}${String(randomNumber).padStart(8, '0')}`;
}

function formatText(text: string): string {
    const trimmedText = text.trim();
    const isPlain = PLAIN_YAML_TEXT.test(trimmedText) && !RESERVED_YAML_WORDS.test(trimmedText);
    return isPlain ? trimmedText : JSON.stringify(trimmedText);
}

function formatList(name: string, entries: string[]): string {
    return entries.length > 0 ? [`${name}:`, ...entries.map((entry) => `  - ${entry}`)].join('\n') : `${name}: []`;
}

function formatTextList(name: string, texts: string[]): string {
    return formatList(name, texts.map(formatText));
}

export function createSiteBriefYaml(siteBrief: SiteBrief): string {
    const { name, id, keywords, path, customers, references, colors, preferences } = siteBrief;
    const site = [
        `name: ${formatText(name)}`,
        `id: ${formatText(id)}`,
        formatTextList('keywords', keywords),
        `path: ${formatText(path)}`,
    ].join('\n');
    const referenceEntries = references
        .filter(({ url }) => url.trim())
        .map(({ label, url }) => `label: ${formatText(label)}\n    url: ${formatText(url)}`);

    return [
        `site:\n${site.replace(/^/gm, '  ')}`,
        formatTextList('customers', customers),
        formatList('references', referenceEntries),
        formatTextList('colors', colors),
        formatTextList('preferences', preferences),
    ].join('\n');
}
