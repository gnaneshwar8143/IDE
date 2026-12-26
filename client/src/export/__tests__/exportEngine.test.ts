import { describe, it, expect } from 'vitest';
import { generateFullHtmlWebsite } from '../exportEngine';
import { DEFAULT_THEME, type Project } from '../../types';

describe('exportEngine generateFullHtmlWebsite', () => {
  it('renders multi-page switcher, favicon, interactive-crystal iframe, wired forms, and neutralizes XSS', () => {
    const proj: Project = {
      _id: '507f1f77bcf86cd799439011',
      name: 'QA Export Site',
      description: '',
      userId: 'user-1',
      theme: { ...DEFAULT_THEME, primaryColor: '#10b981' },
      settings: { fonts: ['Inter'], globalStyles: '', primaryColor: '#10b981', favicon: 'https://example.com/fav.ico' },
      pages: [
        {
          id: 'p1',
          name: 'Home',
          slug: 'home',
          meta: { title: 'QA Home', description: 'Desc', keywords: 'k1,k2' },
          sections: [
            {
              id: 's1',
              name: 'Hero',
              locked: false,
              hidden: false,
              styles: {},
              elements: [
                {
                  id: 'h1',
                  type: 'heading',
                  name: 'H1',
                  locked: false,
                  hidden: false,
                  responsiveStyles: {},
                  level: 1,
                  styles: {},
                  content: 'Hello <b>World</b><script>alert(1)</script>',
                },
                {
                  id: 'c1',
                  type: 'model3d',
                  name: 'Crystal',
                  locked: false,
                  hidden: false,
                  responsiveStyles: {},
                  provider: 'interactive-crystal',
                  src: '',
                  alt: 'Crystal',
                  autoRotate: true,
                  cameraControls: true,
                  shadowIntensity: 1,
                  styles: {},
                },
                {
                  id: 'f1',
                  type: 'form',
                  name: 'Lead Form',
                  locked: false,
                  hidden: false,
                  responsiveStyles: {},
                  styles: {},
                  fields: [{ type: 'email', label: 'Email', placeholder: 'a@b.com', required: true }],
                  submitText: 'Send',
                },
              ],
            },
          ],
        },
        {
          id: 'p2',
          name: 'Pricing',
          slug: 'pricing',
          meta: { title: 'QA Pricing', description: '', keywords: '' },
          sections: [],
        },
      ],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      version: 1,
    };

    const html = generateFullHtmlWebsite(proj);
    expect(html).toContain('--primary-color:    #10b981;');
    expect(html).toContain('<link rel="icon" href="https://example.com/fav.ico" />');
    expect(html).toContain('id="wc-multipage-nav"');
    expect(html).toContain('data-wc-page="p2"');
    expect(html).toContain('<iframe srcdoc="');
    expect(html).toContain('data-wc-form="Lead Form"');
    expect(html).toContain('/api/forms/');
    expect(html).toContain('<b>World</b>');
    expect(html).not.toContain('<script>alert(1)</script>');
  });
});
