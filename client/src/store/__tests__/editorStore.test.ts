import { describe, it, expect, beforeEach } from 'vitest';
import { useEditorStore } from '../editorStore';
import { DEFAULT_THEME, type Project } from '../../types';
import { createElement, createSection, createColumns } from '../../components/renderer/elementFactory';

function makeTestProject(): Project {
  return {
    _id: 'proj-1',
    name: 'Test Project',
    description: '',
    userId: 'user-1',
    theme: { ...DEFAULT_THEME },
    settings: { fonts: ['Inter'], globalStyles: '', primaryColor: '#4f46e5' },
    pages: [
      {
        id: 'page-1',
        name: 'Home',
        slug: 'home',
        meta: { title: 'Home', description: '', keywords: '' },
        sections: [],
      },
    ],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    version: 1,
  };
}

describe('editorStore core workflows', () => {
  beforeEach(() => {
    useEditorStore.getState().setProject(makeTestProject());
  });

  it('tracks undo and redo across sequential edits without dropping latest tip', () => {
    const store = useEditorStore.getState();
    const sec = createSection('Hero');
    store.pushHistory('Add Hero');
    store.addSection(sec);

    const h1 = createElement('heading');
    store.pushHistory('Add Heading');
    store.addElement(sec.id, h1);

    expect(useEditorStore.getState().project!.pages[0].sections[0].elements).toHaveLength(1);
    expect(useEditorStore.getState().canUndo()).toBe(true);

    useEditorStore.getState().undo();
    expect(useEditorStore.getState().project!.pages[0].sections[0].elements).toHaveLength(0);
    expect(useEditorStore.getState().canRedo()).toBe(true);

    useEditorStore.getState().redo();
    expect(useEditorStore.getState().project!.pages[0].sections[0].elements).toHaveLength(1);
  });

  it('adds elements inside nested column containers', () => {
    const store = useEditorStore.getState();
    const sec = createSection('Columns Section');
    const twoCols = createColumns(2);
    sec.elements.push(twoCols);
    store.addSection(sec);

    const col1Id = twoCols.children![0].id;
    const btn = createElement('button');
    store.addElementToContainer(col1Id, btn);

    const updatedTwoCols = useEditorStore.getState().project!.pages[0].sections[0].elements[0];
    expect(updatedTwoCols.children![0].children).toHaveLength(1);
    expect(updatedTwoCols.children![0].children![0].type).toBe('button');
  });

  it('updates page SEO metadata and project custom publish slug cleanly', () => {
    const store = useEditorStore.getState();
    store.updatePageMeta('page-1', { title: 'SEO Title', description: 'SEO Desc', keywords: 'a,b' });
    store.updateProjectSlug('my-custom-brand');

    const p = useEditorStore.getState().project!;
    expect(p.pages[0].meta.title).toBe('SEO Title');
    expect(p.pages[0].meta.description).toBe('SEO Desc');
    expect(p.publishedSlug).toBe('my-custom-brand');
  });
});
