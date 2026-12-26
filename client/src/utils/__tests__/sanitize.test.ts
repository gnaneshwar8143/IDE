import { describe, it, expect } from 'vitest';
import { sanitizeRichText, sanitizeCustomHtml } from '../sanitize';

describe('sanitize helpers (XSS protection)', () => {
  it('preserves safe formatting tags and strips script/event handlers from rich text', () => {
    const dirty = 'Hello <b>World</b> <i>Test</i><img src=x onerror="alert(1)"><script>alert(2)</script>';
    const clean = sanitizeRichText(dirty);
    expect(clean).toContain('<b>World</b>');
    expect(clean).toContain('<i>Test</i>');
    expect(clean).not.toContain('<script');
    expect(clean).not.toContain('onerror');
    expect(clean).not.toContain('alert(');
  });

  it('blocks script tags and javascript: links in custom HTML blocks', () => {
    const dirty = '<div class="hero" onclick="evil()">Hi</div><script>steal()</script><a href="javascript:alert(1)">Bad</a>';
    const clean = sanitizeCustomHtml(dirty);
    expect(clean).toContain('<div class="hero">Hi</div>');
    expect(clean).not.toContain('onclick');
    expect(clean).not.toContain('<script');
    expect(clean).not.toContain('javascript:');
  });
});
