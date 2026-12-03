import { marked } from 'marked';

marked.setOptions({
	gfm: true,
	breaks: true
});

const ALLOWED_TAGS = new Set([
	'a',
	'blockquote',
	'br',
	'code',
	'em',
	'h1',
	'h2',
	'h3',
	'h4',
	'hr',
	'li',
	'ol',
	'p',
	'pre',
	'strong',
	'ul'
]);

function sanitizeAttribute(name: string, value: string) {
	if (name === 'href') {
		const trimmed = value.trim();
		if (/^(https?:|mailto:)/i.test(trimmed)) {
			return trimmed.replace(/"/g, '&quot;');
		}
		return '#';
	}

	if (name === 'class') {
		return value.replace(/"/g, '&quot;');
	}

	return null;
}

function sanitizeHtml(html: string) {
	return html.replace(/<\/?([a-z0-9]+)(\s[^>]*)?>/gi, (match, tagName: string, attrs = '') => {
		const tag = tagName.toLowerCase();
		const isClosing = match.startsWith('</');

		if (!ALLOWED_TAGS.has(tag)) {
			return '';
		}

		if (isClosing) {
			return `</${tag}>`;
		}

		if (tag === 'br' || tag === 'hr') {
			return `<${tag}>`;
		}

		let safeAttrs = '';
		const attrRegex = /([a-z0-9:-]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/gi;
		let attrMatch: RegExpExecArray | null;

		while ((attrMatch = attrRegex.exec(attrs))) {
			const name = attrMatch[1].toLowerCase();
			const value = attrMatch[2] ?? attrMatch[3] ?? attrMatch[4] ?? '';
			const sanitized = sanitizeAttribute(name, value);
			if (sanitized !== null) {
				safeAttrs += ` ${name}="${sanitized}"`;
			}
		}

		if (tag === 'a') {
			safeAttrs += ' rel="noopener noreferrer" target="_blank"';
		}

		return `<${tag}${safeAttrs}>`;
	});
}

export function renderMarkdown(content: string) {
	const rendered = marked.parse(content, { async: false }) as string;
	return sanitizeHtml(rendered);
}
