import React, { useState, useEffect } from 'react';
import {
  Type, Image as ImageIcon, MousePointer, Video, Minus, Layout, Maximize,
  Navigation, Grid, CreditCard, DollarSign, MessageSquare, FileText, Anchor,
  Layers, FileCode, Plus, Trash2, Copy, ChevronRight, ChevronDown, Upload,
  Search, Check, Palette, Sparkles, Columns2, Columns3, Box, LayoutTemplate,
  Eye, EyeOff, FolderOpen, Code,
} from 'lucide-react';
import { useDraggable } from '@dnd-kit/core';
import { useEditorStore } from '../../../store/editorStore';
import { useAuthStore } from '../../../store/authStore';
import { toast } from '../../../store/toastStore';
import { assetsApi } from '../../../api';
import {
  isDemoSession, loadDemoAssets, saveDemoAssets,
  loadSavedBlocks, deleteSavedBlock,
} from '../../../utils/demoStorage';
import { TEMPLATES } from '../../../templates';
import type { ElementType, WebElement, SavedBlock, Section } from '../../../types';
import { createElement, createSection, createColumns } from '../../renderer/elementFactory';
import { v4 as uuid } from 'uuid';
import { ThemePanel } from './ThemePanel';
import { AiPanel } from './AiPanel';

// ─── Draggable + click-to-add sidebar element ─────────────────────────────────
function DraggableElement({ type, label, icon, variant }: { type: ElementType; label: string; icon: React.ReactNode; variant?: '2col' | '3col' }) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: `sidebar-${type}${variant ? `-${variant}` : ''}`,
    // label is required by SidebarDragPreview for the overlay
    data: { fromSidebar: true, elementType: type, label, variant },
  });

  const handleClickInsert = () => {
    const store = useEditorStore.getState();
    const page = store.project?.pages.find(p => p.id === store.activePageId);
    if (!page) return;
    const newEl = variant === '2col'
      ? createColumns(2)
      : variant === '3col'
      ? createColumns(3)
      : createElement(type);

    store.pushHistory(`Add ${label}`);
    if (store.selectedSectionId && page.sections.some(s => s.id === store.selectedSectionId)) {
      store.addElement(store.selectedSectionId, newEl);
    } else if (page.sections.length > 0) {
      store.addElement(page.sections[page.sections.length - 1].id, newEl);
    } else {
      const sec = createSection('Section 1');
      sec.elements.push(newEl);
      store.addSection(sec);
      store.selectElement(sec.id, newEl.id);
    }
  };

  return (
    <div
      ref={setNodeRef}
      {...listeners}
      {...attributes}
      onClick={handleClickInsert}
      title={`Drag or click to add ${label}`}
      className={[
        'group relative flex flex-col items-center justify-center gap-1.5 px-2 py-2.5 rounded-xl cursor-grab active:cursor-grabbing transition-all text-[11px] font-medium text-center select-none',
        'bg-white text-slate-600 border border-slate-200/90 hover:border-indigo-300 hover:bg-indigo-50/40 hover:text-indigo-700 hover:shadow-xs',
        isDragging ? 'opacity-50 shadow-lg scale-105 border-indigo-500 bg-indigo-50' : '',
      ].join(' ')}
    >
      <span className="opacity-0 group-hover:opacity-100 absolute top-1 right-1 text-indigo-500 transition-opacity pointer-events-none">
        <Plus size={10} />
      </span>
      <span className="w-7 h-7 rounded-lg bg-slate-50 group-hover:bg-indigo-100/70 text-indigo-600 flex items-center justify-center transition-colors shrink-0">
        {icon}
      </span>
      <span className="truncate w-full leading-tight">{label}</span>
    </div>
  );
}

const ELEMENT_GROUPS = [
  {
    label: 'Text',
    items: [
      { type: 'heading' as ElementType, label: 'Heading', icon: <Type size={14} /> },
      { type: 'paragraph' as ElementType, label: 'Paragraph', icon: <FileText size={14} /> },
    ],
  },
  {
    label: 'Media',
    items: [
      { type: 'image' as ElementType, label: 'Image', icon: <ImageIcon size={14} /> },
      { type: 'video' as ElementType, label: 'Video', icon: <Video size={14} /> },
      { type: 'gallery' as ElementType, label: 'Gallery', icon: <Grid size={14} /> },
    ],
  },
  {
    label: '3D & Spatial',
    items: [
      { type: 'model3d' as ElementType, label: '3D Model', icon: <Box size={14} /> },
    ],
  },
  {
    label: 'Interactive',
    items: [
      { type: 'button' as ElementType, label: 'Button', icon: <MousePointer size={14} /> },
      { type: 'form' as ElementType, label: 'Form', icon: <FileCode size={14} /> },
      { type: 'html' as ElementType, label: 'HTML', icon: <Code size={14} /> },
    ],
  },
  {
    label: 'Layout',
    items: [
      { type: 'container' as ElementType, label: 'Container', icon: <Layout size={14} /> },
      { type: 'container' as ElementType, label: '2 Columns', variant: '2col' as const, icon: <Columns2 size={14} /> },
      { type: 'container' as ElementType, label: '3 Columns', variant: '3col' as const, icon: <Columns3 size={14} /> },
      { type: 'spacer' as ElementType, label: 'Spacer', icon: <Maximize size={14} /> },
      { type: 'divider' as ElementType, label: 'Divider', icon: <Minus size={14} /> },
    ],
  },
  {
    label: 'Sections',
    items: [
      { type: 'navbar' as ElementType, label: 'Navbar', icon: <Navigation size={14} /> },
      { type: 'card' as ElementType, label: 'Card', icon: <CreditCard size={14} /> },
      { type: 'pricing' as ElementType, label: 'Pricing', icon: <DollarSign size={14} /> },
      { type: 'testimonial' as ElementType, label: 'Review', icon: <MessageSquare size={14} /> },
      { type: 'footer' as ElementType, label: 'Footer', icon: <Anchor size={14} /> },
    ],
  },
];

// ─── Elements Tab ─────────────────────────────────────────────────────────────
function ElementsTab() {
  const [search, setSearch] = useState('');
  const q = search.toLowerCase();
  const filtered = ELEMENT_GROUPS.map(g => ({
    ...g,
    items: g.items.filter(i => !q || i.label.toLowerCase().includes(q) || g.label.toLowerCase().includes(q)),
  })).filter(g => g.items.length > 0);

  return (
    <div className="flex flex-col gap-1 p-3">
      <div className="relative mb-3">
        <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
        <input
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder="Search components…"
          className="input-base pl-8 py-1.5 text-[12px] bg-slate-50/70"
        />
      </div>
      {filtered.map(group => (
        <div key={group.label} className="mb-3.5">
          <p className="panel-label px-0.5 mb-2">{group.label}</p>
          <div className="grid grid-cols-2 gap-1.5">
            {group.items.map(item => (
              <DraggableElement key={item.label} {...item} />
            ))}
          </div>
        </div>
      ))}
      {filtered.length === 0 && (
        <div className="text-center py-10">
          <p className="text-[12px] text-slate-400">No components match "{search}"</p>
        </div>
      )}
    </div>
  );
}

const STOCK_MEDIA = [
  { name: 'Minimal Studio Desk', category: 'Workspace', url: 'https://images.unsplash.com/photo-1498050108023-c5249f4df085?w=1000&q=80' },
  { name: 'Modern Architecture', category: 'Business', url: 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?w=1000&q=80' },
  { name: 'Product Design Gradient', category: '3D & Abstract', url: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=1000&q=80' },
  { name: 'Team Collaboration', category: 'Startup', url: 'https://images.unsplash.com/photo-1522071820081-009f0129c71c?w=1000&q=80' },
  { name: 'Fitness Training', category: 'Fitness', url: 'https://images.unsplash.com/photo-1534438327276-14e5300c3a48?w=1000&q=80' },
  { name: 'Fine Dining Table', category: 'Restaurant', url: 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=1000&q=80' },
];

const CURATED_3D_MODELS: {
  name: string;
  subtitle: string;
  provider: 'interactive-crystal' | 'model-viewer' | 'spline';
  src: string;
}[] = [
  { name: 'Interactive WebGL Crystal', subtitle: 'Built-in procedural 3D prism', provider: 'interactive-crystal', src: '' },
  { name: 'NASA Astronaut', subtitle: 'Interactive GLB (.glb)', provider: 'model-viewer', src: 'https://modelviewer.dev/shared-assets/models/Astronaut.glb' },
  { name: 'Sci-Fi Damaged Helmet', subtitle: 'PBR textured GLB (.glb)', provider: 'model-viewer', src: 'https://raw.githubusercontent.com/KhronosGroup/glTF-Sample-Assets/main/Models/DamagedHelmet/glTF-Binary/DamagedHelmet.glb' },
  { name: 'Expressive Robot', subtitle: 'Animated GLB (.glb)', provider: 'model-viewer', src: 'https://modelviewer.dev/shared-assets/models/RobotExpressive.glb' },
  { name: 'Spline Interactive Cubes', subtitle: 'Cloud Spline scene', provider: 'spline', src: 'https://my.spline.design/interactivecubes-9b8e8f81014e037be7dc4fb01d22f6d2/' },
];

function cloneElementsWithFreshIds(elements: WebElement[]): WebElement[] {
  return elements.map(el => ({
    ...el,
    id: uuid(),
    ...(el.children ? { children: cloneElementsWithFreshIds(el.children) } : {}),
  }) as WebElement);
}

function cloneSectionWithFreshIds(section: Section): Section {
  return {
    ...JSON.parse(JSON.stringify(section)),
    id: uuid(),
    elements: cloneElementsWithFreshIds(section.elements),
  };
}

// ─── Templates & Saved Blocks Tab ─────────────────────────────────────────────
function TemplatesTab() {
  const { loadTemplate, addSection, pushHistory } = useEditorStore();
  const [applied, setApplied] = useState<string | null>(null);
  const [confirming, setConfirming] = useState<string | null>(null);
  const [cat, setCat] = useState<string>('All');
  const [savedBlocks, setSavedBlocks] = useState<SavedBlock[]>(() => loadSavedBlocks());

  useEffect(() => {
    const sync = () => setSavedBlocks(loadSavedBlocks());
    window.addEventListener('wc-saved-blocks-changed', sync);
    return () => window.removeEventListener('wc-saved-blocks-changed', sync);
  }, []);

  const categories = ['All', ...Array.from(new Set(TEMPLATES.map(t => t.category)))];
  const visible = TEMPLATES.filter(t => cat === 'All' || t.category === cat);

  const applyTemplate = (id: string) => {
    const tpl = TEMPLATES.find(t => t.id === id);
    if (!tpl) return;
    pushHistory('Load template');
    loadTemplate(tpl.build());
    setApplied(id);
    setConfirming(null);
    toast.success(`Applied "${tpl.name}" template`);
  };

  const insertSavedBlock = (block: SavedBlock) => {
    const clone = cloneSectionWithFreshIds(block.section);
    pushHistory(`Insert block "${block.name}"`);
    addSection(clone);
    toast.success(`Inserted block "${block.name}"`);
  };

  const removeSavedBlock = (id: string) => {
    deleteSavedBlock(id);
    setSavedBlocks(loadSavedBlocks());
    toast.info('Removed saved block');
  };

  return (
    <div className="p-3 flex flex-col gap-3">
      {savedBlocks.length > 0 && (
        <div className="pb-3 border-b border-slate-100">
          <p className="panel-label mb-2">Reusable Saved Blocks ({savedBlocks.length})</p>
          <div className="flex flex-col gap-1.5">
            {savedBlocks.map(block => (
              <div key={block.id} className="flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl border border-indigo-100 bg-indigo-50/40">
                <div className="min-w-0">
                  <p className="text-[11.5px] font-semibold text-slate-800 truncate">{block.name}</p>
                  <p className="text-[10px] text-slate-400">{block.section.elements.length} element{block.section.elements.length === 1 ? '' : 's'}</p>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => insertSavedBlock(block)}
                    className="btn-primary text-[10.5px] py-1 px-2"
                    title="Insert reusable block onto page"
                  >
                    <Plus size={10} /> Insert
                  </button>
                  <button
                    type="button"
                    onClick={() => removeSavedBlock(block.id)}
                    className="btn-ghost p-1 text-red-500 hover:bg-red-50"
                    title="Delete saved block"
                  >
                    <Trash2 size={11} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
      <div className="flex flex-wrap gap-1">
        {categories.map(c => (
          <button
            key={c}
            onClick={() => setCat(c)}
            className={`px-2 py-1 rounded-md text-[10.5px] font-medium transition-colors cursor-pointer ${
              cat === c
                ? 'bg-indigo-600 text-white'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            {c}
          </button>
        ))}
      </div>

      {visible.map(tpl => (
        <div key={tpl.id} className="rounded-xl overflow-hidden border border-slate-200 hover:border-indigo-300 hover:shadow-sm transition-all group bg-white">
          <div className="relative h-24 overflow-hidden bg-slate-100">
            <img src={tpl.thumbnail} alt={tpl.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/60 to-transparent" />
            <span className="absolute bottom-2 left-2 text-[10px] font-semibold bg-white/95 text-indigo-700 px-2 py-0.5 rounded-full">
              {tpl.category}
            </span>
          </div>
          <div className="p-3">
            <p className="text-[12.5px] font-semibold text-slate-900 mb-0.5">{tpl.name}</p>
            <p className="text-[11px] text-slate-500 mb-2.5 leading-relaxed line-clamp-2">{tpl.description}</p>
            {confirming === tpl.id ? (
              <div className="flex gap-1.5">
                <button onClick={() => applyTemplate(tpl.id)} className="btn-primary text-[11px] py-1 flex-1 justify-center">
                  <Check size={11} /> Replace
                </button>
                <button onClick={() => setConfirming(null)} className="btn-secondary text-[11px] py-1 flex-1 justify-center">
                  Cancel
                </button>
              </div>
            ) : (
              <button
                onClick={() => setConfirming(tpl.id)}
                className="btn-secondary text-[11px] py-1.5 w-full justify-center"
              >
                {applied === tpl.id ? <><Check size={11} className="text-emerald-600" /> Applied</> : 'Use Template'}
              </button>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}

// ─── Pages & SEO Tab ──────────────────────────────────────────────────────────
function PagesTab() {
  const {
    project, activePageId, setActivePage, addPage, renamePage,
    updatePageMeta, updatePageSlug, deletePage, duplicatePage,
  } = useEditorStore();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editVal, setEditVal] = useState('');

  const pages = project?.pages ?? [];
  const activePage = pages.find(p => p.id === activePageId) ?? pages[0];

  const startRename = (id: string, name: string) => { setEditingId(id); setEditVal(name); };
  const commitRename = (id: string) => { renamePage(id, editVal); setEditingId(null); };

  return (
    <div className="p-3 flex flex-col gap-2.5">
      <button onClick={addPage} className="btn-primary w-full justify-center text-[12px] py-2">
        <Plus size={13} /> Add Page
      </button>
      <div className="flex flex-col gap-1">
        {pages.map(page => (
          <div
            key={page.id}
            onClick={() => setActivePage(page.id)}
            className={[
              'group flex items-center gap-2 px-2.5 py-2 rounded-lg cursor-pointer transition-all border',
              activePageId === page.id
                ? 'bg-indigo-50/80 border-indigo-200 text-indigo-700'
                : 'hover:bg-slate-50 border-transparent text-slate-700',
            ].join(' ')}
          >
            {editingId === page.id ? (
              <input
                value={editVal}
                onChange={e => setEditVal(e.target.value)}
                onBlur={() => commitRename(page.id)}
                onKeyDown={e => { if (e.key === 'Enter') commitRename(page.id); if (e.key === 'Escape') setEditingId(null); }}
                className="flex-1 bg-white border border-indigo-400 rounded px-1.5 py-0.5 text-[12px] text-slate-900 outline-none"
                autoFocus
                onClick={e => e.stopPropagation()}
              />
            ) : (
              <>
                <FileText size={12} className={activePageId === page.id ? 'text-indigo-600 shrink-0' : 'text-slate-400 shrink-0'} />
                <span className="flex-1 text-[12px] font-medium truncate">
                  {page.name}
                </span>
                <div className="opacity-0 group-hover:opacity-100 flex items-center gap-0.5 transition-opacity" onClick={e => e.stopPropagation()}>
                  <button onClick={() => startRename(page.id, page.name)} className="btn-ghost p-1" title="Rename">
                    <Type size={11} />
                  </button>
                  <button onClick={() => duplicatePage(page.id)} className="btn-ghost p-1" title="Duplicate">
                    <Copy size={11} />
                  </button>
                  {pages.length > 1 && (
                    <button onClick={() => deletePage(page.id)} className="btn-ghost p-1 text-red-500 hover:bg-red-50" title="Delete">
                      <Trash2 size={11} />
                    </button>
                  )}
                </div>
              </>
            )}
          </div>
        ))}
      </div>

      {/* Active Page SEO & Meta Settings */}
      {activePage && (
        <div className="mt-2 pt-3 border-t border-slate-100 flex flex-col gap-2.5">
          <p className="panel-label">SEO & Meta ({activePage.name})</p>
          <div>
            <label className="text-[10.5px] font-medium text-slate-500 block mb-1">Page Title</label>
            <input
              value={activePage.meta?.title ?? ''}
              onChange={e => updatePageMeta(activePage.id, { title: e.target.value })}
              placeholder="e.g. Home — Studio"
              aria-label="Page SEO title"
              className="input-base text-[11.5px] py-1.5"
            />
          </div>
          <div>
            <label className="text-[10.5px] font-medium text-slate-500 block mb-1">URL Slug</label>
            <input
              value={activePage.slug ?? ''}
              onChange={e => updatePageSlug(activePage.id, e.target.value)}
              placeholder="home"
              aria-label="Page URL slug"
              className="input-base text-[11.5px] py-1.5 font-mono"
            />
          </div>
          <div>
            <label className="text-[10.5px] font-medium text-slate-500 block mb-1">Meta Description</label>
            <textarea
              value={activePage.meta?.description ?? ''}
              onChange={e => updatePageMeta(activePage.id, { description: e.target.value })}
              placeholder="Concise search engine summary…"
              aria-label="Page meta description"
              rows={2}
              className="input-base text-[11.5px] py-1.5 resize-none"
            />
          </div>
          <div>
            <label className="text-[10.5px] font-medium text-slate-500 block mb-1">Keywords</label>
            <input
              value={activePage.meta?.keywords ?? ''}
              onChange={e => updatePageMeta(activePage.id, { keywords: e.target.value })}
              placeholder="saas, builder, studio"
              aria-label="Page meta keywords"
              className="input-base text-[11.5px] py-1.5"
            />
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Recursive Layer Node ─────────────────────────────────────────────────────
function LayerNode({
  el,
  sectionId,
  depth = 1,
}: {
  el: WebElement;
  sectionId: string;
  depth?: number;
}) {
  const { selectedElementId, selectElement, updateElement, pushHistory } = useEditorStore();
  const [expanded, setExpanded] = useState(true);
  const hasChildren = !!(el.children && el.children.length > 0);
  const isSelected = selectedElementId === el.id;

  return (
    <div>
      <div
        onClick={() => selectElement(sectionId, el.id)}
        style={{ paddingLeft: `${depth * 14 + 8}px` }}
        className={[
          'group flex items-center justify-between pr-2 py-1.5 text-[11.5px] cursor-pointer transition-colors border-t border-slate-100/70',
          isSelected
            ? 'bg-indigo-50 text-indigo-700 font-semibold'
            : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900',
          el.hidden ? 'opacity-50' : '',
        ].join(' ')}
      >
        <div className="flex items-center gap-1.5 min-w-0">
          {hasChildren ? (
            <button
              type="button"
              onClick={(e) => { e.stopPropagation(); setExpanded(!expanded); }}
              className="p-0.5 text-slate-400 hover:text-slate-700"
            >
              {expanded ? <ChevronDown size={11} /> : <ChevronRight size={11} />}
            </button>
          ) : (
            <span className="w-1.5 h-1.5 rounded-full bg-current opacity-50 shrink-0 ml-1 mr-0.5" />
          )}
          <span className="truncate">{el.name}</span>
        </div>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            pushHistory('Toggle layer visibility');
            updateElement(sectionId, el.id, { hidden: !el.hidden });
          }}
          className="opacity-0 group-hover:opacity-100 p-0.5 rounded hover:bg-slate-200/70 text-slate-400 hover:text-slate-700 transition-opacity"
          title={el.hidden ? 'Show element' : 'Hide element'}
        >
          {el.hidden ? <EyeOff size={11} /> : <Eye size={11} />}
        </button>
      </div>
      {hasChildren && expanded && el.children!.map(child => (
        <LayerNode key={child.id} el={child} sectionId={sectionId} depth={depth + 1} />
      ))}
    </div>
  );
}

// ─── Layers Tab ───────────────────────────────────────────────────────────────
function LayersTab() {
  const { project, activePageId, selectedSectionId, selectedElementId, selectSection, updateSection, pushHistory } = useEditorStore();
  const page = project?.pages.find(p => p.id === activePageId);

  if (!page) return <p className="text-[12px] text-slate-400 p-4">No page selected</p>;

  return (
    <div className="p-3">
      {page.sections.length === 0 ? (
        <div className="text-center py-10 px-2">
          <Layers size={24} className="text-slate-300 mx-auto mb-2" />
          <p className="text-[12px] text-slate-500">No sections yet.<br />Add a section or drag components.</p>
        </div>
      ) : (
        <div className="flex flex-col gap-2">
          {page.sections.map(section => (
            <div key={section.id} className="border border-slate-200 rounded-xl overflow-hidden bg-white">
              <div
                onClick={() => selectSection(section.id)}
                className={[
                  'group flex items-center justify-between px-3 py-2 text-[12px] font-semibold cursor-pointer transition-colors',
                  selectedSectionId === section.id && !selectedElementId
                    ? 'bg-indigo-50 text-indigo-700'
                    : 'text-slate-800 hover:bg-slate-50',
                ].join(' ')}
              >
                <span className="flex items-center gap-2 min-w-0 truncate">
                  <Layout size={12} className="text-indigo-600 shrink-0" />
                  <span className="truncate">{section.name}</span>
                </span>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    pushHistory('Toggle section visibility');
                    updateSection(section.id, { hidden: !section.hidden });
                  }}
                  className="opacity-0 group-hover:opacity-100 p-0.5 text-slate-400 hover:text-slate-700"
                  title={section.hidden ? 'Show section' : 'Hide section'}
                >
                  {section.hidden ? <EyeOff size={11} /> : <Eye size={11} />}
                </button>
              </div>
              {section.elements.map(el => (
                <LayerNode key={el.id} el={el} sectionId={section.id} depth={1} />
              ))}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ─── Assets Tab (Uploads, Stock Media & 3D Library) ──────────────────────────
function AssetsTab() {
  const { project, activePageId, selectedSectionId, addSection, addElement, pushHistory } = useEditorStore();
  const token = useAuthStore(s => s.token);
  const [subTab, setSubTab] = useState<'uploads' | 'stock' | '3d'>('uploads');
  const [stockQuery, setStockQuery] = useState('');
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [assets, setAssets] = useState<{ id: string; name: string; url: string }[]>(() =>
    isDemoSession(token) ? loadDemoAssets() : []
  );

  // Load persisted assets from server asynchronously when signed in
  useEffect(() => {
    if (isDemoSession(token)) return;
    let cancelled = false;
    assetsApi.list()
      .then(res => {
        if (!cancelled && Array.isArray(res.data.data)) {
          setAssets(res.data.data.map(a => ({ id: a.id, name: a.name, url: a.url })));
        }
      })
      .catch(() => {
        if (!cancelled) setAssets(loadDemoAssets());
      });
    return () => { cancelled = true; };
  }, [token]);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setUploadError(null);
    e.target.value = '';

    if (isDemoSession(token)) {
      const reader = new FileReader();
      reader.onload = () => {
        const next = [{ id: uuid(), name: file.name, url: reader.result as string }, ...assets];
        setAssets(next);
        saveDemoAssets(next);
        setUploading(false);
        toast.success(`Uploaded "${file.name}"`);
      };
      reader.readAsDataURL(file);
      return;
    }

    try {
      const res = await assetsApi.upload(file);
      const uploaded = res.data.data;
      if (uploaded?.url) {
        const item = { id: uploaded.id || uploaded.url, name: uploaded.name || file.name, url: uploaded.url };
        setAssets(prev => [item, ...prev]);
        toast.success(`Uploaded "${item.name}"`);
      }
    } catch (err: any) {
      setUploadError(err.response?.data?.error || 'Failed to upload image.');
    } finally {
      setUploading(false);
    }
  };

  const handleDeleteAsset = async (id: string) => {
    const next = assets.filter(a => a.id !== id);
    setAssets(next);
    if (isDemoSession(token)) {
      saveDemoAssets(next);
    } else {
      assetsApi.delete(id).catch(() => {});
    }
  };

  const insertElementToActive = (el: WebElement, fallbackSectionName: string) => {
    const page = project?.pages.find(p => p.id === activePageId);
    if (!page) return;
    if (selectedSectionId && page.sections.some(s => s.id === selectedSectionId)) {
      addElement(selectedSectionId, el);
    } else if (page.sections.length > 0) {
      addElement(page.sections[page.sections.length - 1].id, el);
    } else {
      const sec = createSection(fallbackSectionName);
      sec.elements.push(el);
      addSection(sec);
    }
  };

  const insertImageAsset = (asset: { name: string; url: string }) => {
    const el = {
      ...createElement('image'),
      name: asset.name.replace(/\.[^.]+$/, ''),
      src: asset.url,
      alt: asset.name,
    };
    pushHistory(`Insert image ${asset.name}`);
    insertElementToActive(el, 'Media Section');
    toast.success(`Inserted "${asset.name}"`);
  };

  const insert3DModelPreset = (preset: (typeof CURATED_3D_MODELS)[number]) => {
    const base = createElement('model3d');
    const el = {
      ...base,
      name: preset.name,
      provider: preset.provider,
      src: preset.src,
      alt: preset.name,
    } as WebElement;
    pushHistory(`Insert 3D model ${preset.name}`);
    insertElementToActive(el, '3D Showcase');
    toast.success(`Inserted "${preset.name}"`);
  };

  const filteredStock = STOCK_MEDIA.filter(
    s => !stockQuery || s.name.toLowerCase().includes(stockQuery.toLowerCase()) || s.category.toLowerCase().includes(stockQuery.toLowerCase())
  );

  return (
    <div className="p-3 flex flex-col gap-3">
      {/* Asset source pill switcher */}
      <div className="grid grid-cols-3 gap-1 bg-slate-100 p-1 rounded-xl border border-slate-200/80">
        {([
          { key: 'uploads', label: 'Uploads' },
          { key: 'stock', label: 'Stock' },
          { key: '3d', label: '3D Models' },
        ] as const).map(tab => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setSubTab(tab.key)}
            className={`py-1 rounded-lg text-[10.5px] font-semibold transition-all cursor-pointer ${
              subTab === tab.key ? 'bg-white text-indigo-600 shadow-xs' : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {subTab === 'uploads' && (
        <>
          <label className="btn-primary w-full justify-center text-[12px] py-2 cursor-pointer">
            <Upload size={13} /> {uploading ? 'Uploading…' : 'Upload Image'}
            <input type="file" accept="image/*" className="hidden" onChange={handleUpload} />
          </label>
          {uploadError && (
            <p className="text-[11px] text-red-600 bg-red-50 border border-red-200 rounded-lg px-2.5 py-1.5">{uploadError}</p>
          )}
          {assets.length === 0 ? (
            <div className="text-center py-10 px-2 border border-dashed border-slate-200 rounded-xl bg-slate-50/50">
              <FolderOpen size={26} className="text-slate-300 mx-auto mb-2" />
              <p className="text-[12px] text-slate-500">No assets yet.<br />Upload images and click Insert to place on canvas.</p>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2">
              {assets.map(asset => (
                <div key={asset.id} className="relative group rounded-xl overflow-hidden border border-slate-200 aspect-square bg-slate-100">
                  <img src={asset.url} alt={asset.name} className="w-full h-full object-cover" />
                  <div className="absolute inset-0 bg-slate-950/55 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center gap-1.5 p-2">
                    <button
                      type="button"
                      onClick={() => insertImageAsset(asset)}
                      className="btn-primary text-[10.5px] py-1 px-2.5 w-full justify-center"
                    >
                      <Plus size={10} /> Insert
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteAsset(asset.id)}
                      className="btn-danger text-[10.5px] py-1 px-2.5 w-full justify-center"
                    >
                      <Trash2 size={10} /> Delete
                    </button>
                  </div>
                  <p className="absolute bottom-0 left-0 right-0 text-[9.5px] truncate px-1.5 py-0.5 bg-slate-900/70 text-white">{asset.name}</p>
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {subTab === 'stock' && (
        <>
          <div className="relative">
            <Search size={12} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              value={stockQuery}
              onChange={e => setStockQuery(e.target.value)}
              placeholder="Filter stock photos…"
              className="input-base pl-7 py-1.5 text-[11.5px] bg-slate-50/70"
            />
          </div>
          <div className="grid grid-cols-2 gap-2">
            {filteredStock.map(item => (
              <div key={item.name} className="relative group rounded-xl overflow-hidden border border-slate-200 aspect-square bg-slate-100">
                <img src={item.url} alt={item.name} className="w-full h-full object-cover" />
                <div className="absolute inset-0 bg-slate-950/55 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center p-2">
                  <button
                    type="button"
                    onClick={() => insertImageAsset(item)}
                    className="btn-primary text-[10.5px] py-1 px-2.5 w-full justify-center"
                  >
                    <Plus size={10} /> Insert
                  </button>
                </div>
                <p className="absolute bottom-0 left-0 right-0 text-[9.5px] truncate px-1.5 py-0.5 bg-slate-900/75 text-white">{item.name}</p>
              </div>
            ))}
          </div>
        </>
      )}

      {subTab === '3d' && (
        <div className="flex flex-col gap-2">
          {CURATED_3D_MODELS.map(preset => (
            <div key={preset.name} className="flex items-center justify-between gap-2 p-2.5 rounded-xl border border-slate-200 bg-white hover:border-indigo-300 transition-colors">
              <div className="flex items-center gap-2 min-w-0">
                <span className="w-7 h-7 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
                  <Box size={14} />
                </span>
                <div className="min-w-0">
                  <p className="text-[11.5px] font-semibold text-slate-800 truncate">{preset.name}</p>
                  <p className="text-[10px] text-slate-400 truncate">{preset.subtitle}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => insert3DModelPreset(preset)}
                className="btn-secondary text-[10.5px] py-1 px-2 shrink-0 hover:border-indigo-400 hover:text-indigo-600"
              >
                <Plus size={10} /> Add
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ─── Main Left Sidebar (Framer / Webflow Dual-Rail Architecture) ─────────────
export function LeftSidebar() {
  const { sidebarTab, setSidebarTab } = useEditorStore();

  const PRIMARY_TABS: { key: typeof sidebarTab; icon: React.ReactNode; label: string }[] = [
    { key: 'elements',  icon: <Plus size={16} />,           label: 'Elements' },
    { key: 'templates', icon: <LayoutTemplate size={16} />, label: 'Templates' },
    { key: 'pages',     icon: <FileText size={16} />,       label: 'Pages' },
    { key: 'layers',    icon: <Layers size={16} />,         label: 'Layers' },
    { key: 'assets',    icon: <ImageIcon size={16} />,      label: 'Assets' },
  ];

  const EXTRA_TABS: { key: typeof sidebarTab; icon: React.ReactNode; label: string }[] = [
    { key: 'theme',     icon: <Palette size={16} />,        label: 'Theme' },
    { key: 'ai',        icon: <Sparkles size={16} />,       label: 'AI' },
  ];

  const allTabs = [...PRIMARY_TABS, ...EXTRA_TABS];
  const currentTabMeta = allTabs.find(t => t.key === sidebarTab);

  return (
    <aside className="w-[var(--sidebar-w)] flex bg-white border-r border-slate-200/90 shrink-0 overflow-hidden h-full">
      {/* Vertical Icon Rail */}
      <div className="w-14 bg-slate-50/90 border-r border-slate-200/80 flex flex-col items-center py-2.5 px-1.5 gap-1 shrink-0">
        {PRIMARY_TABS.map(tab => (
          <button
            key={tab.key}
            onClick={() => setSidebarTab(tab.key)}
            title={tab.label}
            className={[
              'w-full flex flex-col items-center justify-center gap-0.5 py-2 rounded-xl text-[9.5px] font-semibold transition-all cursor-pointer',
              sidebarTab === tab.key
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'text-slate-500 hover:bg-slate-200/60 hover:text-slate-900',
            ].join(' ')}
          >
            {tab.icon}
            <span className="truncate max-w-full px-0.5">{tab.label}</span>
          </button>
        ))}

        <div className="w-7 h-px bg-slate-200 my-1.5" />

        {EXTRA_TABS.map(tab => (
          <button
            key={tab.key}
            onClick={() => setSidebarTab(tab.key)}
            title={tab.label}
            className={[
              'w-full flex flex-col items-center justify-center gap-0.5 py-2 rounded-xl text-[9.5px] font-semibold transition-all cursor-pointer',
              sidebarTab === tab.key
                ? 'bg-gradient-to-br from-indigo-600 to-violet-600 text-white shadow-xs'
                : 'text-slate-500 hover:bg-slate-200/60 hover:text-slate-900',
            ].join(' ')}
          >
            {tab.icon}
            <span>{tab.label}</span>
          </button>
        ))}
      </div>

      {/* Content Drawer */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden bg-white">
        <div className="px-3.5 py-2.5 border-b border-slate-100 flex items-center justify-between shrink-0">
          <span className="text-[12.5px] font-bold text-slate-900 tracking-tight">
            {currentTabMeta?.label}
          </span>
          <span className="text-[10px] font-medium text-slate-400 uppercase tracking-wider">
            {sidebarTab === 'elements' ? 'Drag to Canvas' : ''}
          </span>
        </div>

        <div className="flex-1 overflow-y-auto scrollbar-thin">
          {sidebarTab === 'elements'  && <ElementsTab />}
          {sidebarTab === 'templates' && <TemplatesTab />}
          {sidebarTab === 'pages'     && <PagesTab />}
          {sidebarTab === 'layers'    && <LayersTab />}
          {sidebarTab === 'assets'    && <AssetsTab />}
          {sidebarTab === 'theme'     && <ThemePanel />}
          {sidebarTab === 'ai'        && <AiPanel />}
        </div>
      </div>
    </aside>
  );
}
