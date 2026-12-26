import DOMPurify from 'dompurify';

const RICH_TEXT_TAGS = ['b', 'strong', 'i', 'em', 'u', 's', 'strike', 'a', 'span', 'br', 'mark', 'code'];
const RICH_TEXT_ATTR = ['href', 'target', 'rel', 'style', 'class'];

/** Sanitize inline rich-text HTML used in Heading and Paragraph elements */
export function sanitizeRichText(html: string): string {
  if (!html) return '';
  if (typeof window === 'undefined') return html.replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, '');
  return DOMPurify.sanitize(html, {
    ALLOWED_TAGS: RICH_TEXT_TAGS,
    ALLOWED_ATTR: RICH_TEXT_ATTR,
    FORBID_ATTR: ['onerror', 'onload', 'onclick', 'onmouseover', 'onfocus', 'onblur'],
  });
}

/** Sanitize custom HTML embed blocks while blocking script execution & inline event handlers */
export function sanitizeCustomHtml(html: string): string {
  if (!html) return '';
  if (typeof window === 'undefined') return html.replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, '');
  return DOMPurify.sanitize(html, {
    ADD_TAGS: ['iframe'],
    ADD_ATTR: ['allow', 'allowfullscreen', 'frameborder', 'scrolling', 'srcdoc', 'width', 'height', 'title'],
    FORBID_TAGS: ['script', 'object', 'embed', 'applet', 'base', 'meta'],
    FORBID_ATTR: [
      'onerror', 'onload', 'onclick', 'ondblclick', 'onmouseover', 'onmouseenter',
      'onmouseleave', 'onfocus', 'onblur', 'onchange', 'onsubmit', 'onkeydown', 'onkeyup',
    ],
  });
}
