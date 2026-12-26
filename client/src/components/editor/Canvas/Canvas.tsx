import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  DndContext,
  DragOverlay,
  useDroppable,
  useSensor,
  useSensors,
  PointerSensor,
  closestCenter,
  pointerWithin,
} from '@dnd-kit/core';
import type { DragStartEvent, DragEndEvent, Active, CollisionDetection } from '@dnd-kit/core';
import {
  SortableContext,
  rectSortingStrategy,
  useSortable,
  arrayMove,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import {
  GripVertical, Plus, Trash2, Copy, Eye, EyeOff,
  Lock, Unlock, ChevronUp, ChevronDown, Sparkles,
  ZoomIn, ZoomOut, Grid, Monitor, Tablet, Smartphone,
  BookmarkPlus, Bold, Italic, Underline, Link2, RemoveFormatting,
} from 'lucide-react';
import { useEditorStore } from '../../../store/editorStore';
import { toast } from '../../../store/toastStore';
import { addSavedBlock } from '../../../utils/demoStorage';
import { ElementRenderer } from '../../renderer/ElementRenderer';
import { createElement, createSection, createColumns } from '../../renderer/elementFactory';
import { TEMPLATES } from '../../../templates';
import type { Section, WebElement, ElementType } from '../../../types';

// ─── Types for drag data payloads ─────────────────────────────────────────────
interface SidebarDragData {
  fromSidebar: true;
  elementType: ElementType;
  label: string;
  variant?: '2col' | '3col';
}
interface CanvasDragData {
  fromSidebar: false;
  sectionId: string;
  elementId: string;
}
type DragData = SidebarDragData | CanvasDragData;

// ─── Section drop zone ────────────────────────────────────────────────────────
function SectionDropZone({ sectionId, isOver }: { sectionId: string; isOver: boolean }) {
  const { setNodeRef } = useDroppable({
    id: `section-drop-${sectionId}`,
    data: { sectionId },
  });
  return (
    <div
      ref={setNodeRef}
      className="absolute inset-0 rounded transition-all duration-150 z-10"
      style={{
        outline: isOver ? '2px solid #4f46e5' : 'none',
        background: isOver ? 'rgba(79,70,229,0.04)' : 'transparent',
        pointerEvents: 'none',
      }}
    />
  );
}

// ─── Section toolbar ──────────────────────────────────────────────────────────
function SectionToolbar({
  section, index, total,
}: { section: Section; index: number; total: number }) {
  const { deleteSection, duplicateSection, updateSection, reorderSections, pushHistory } = useEditorStore();

  return (
    <div className="absolute -top-7 left-2 opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-0.5 bg-indigo-600 text-white rounded-t-lg px-2 py-1 z-50 pointer-events-auto shadow-md">
      <GripVertical size={11} className="cursor-move text-indigo-200 mr-0.5" />
      <span className="text-[10.5px] font-semibold text-white mr-1.5 max-w-[90px] truncate">{section.name}</span>
      <button
        onClick={() => { if (index > 0) { pushHistory('Move section'); reorderSections(index, index - 1); } }}
        disabled={index === 0}
        className="p-0.5 hover:bg-indigo-500 rounded disabled:opacity-40 cursor-pointer"
        title="Move up"
      ><ChevronUp size={11} /></button>
      <button
        onClick={() => { if (index < total - 1) { pushHistory('Move section'); reorderSections(index, index + 1); } }}
        disabled={index === total - 1}
        className="p-0.5 hover:bg-indigo-500 rounded disabled:opacity-40 cursor-pointer"
        title="Move down"
      ><ChevronDown size={11} /></button>
      <button
        onClick={() => { pushHistory('Toggle visibility'); updateSection(section.id, { hidden: !section.hidden }); }}
        className="p-0.5 hover:bg-indigo-500 rounded cursor-pointer"
        title="Toggle visibility"
      >{section.hidden ? <EyeOff size={11} /> : <Eye size={11} />}</button>
      <button
        onClick={() => { pushHistory('Lock section'); updateSection(section.id, { locked: !section.locked }); }}
        className="p-0.5 hover:bg-indigo-500 rounded cursor-pointer"
        title="Toggle lock"
      >{section.locked ? <Lock size={11} /> : <Unlock size={11} />}</button>
      <button
        onClick={() => {
          addSavedBlock(section.name, section);
          window.dispatchEvent(new Event('wc-saved-blocks-changed'));
          toast.success(`Saved "${section.name}" as reusable block`);
        }}
        className="p-0.5 hover:bg-indigo-500 rounded cursor-pointer"
        title="Save reusable block"
      ><BookmarkPlus size={11} /></button>
      <button
        onClick={() => { pushHistory('Duplicate section'); duplicateSection(section.id); }}
        className="p-0.5 hover:bg-indigo-500 rounded cursor-pointer"
        title="Duplicate"
      ><Copy size={11} /></button>
      <button
        onClick={() => { pushHistory('Delete section'); deleteSection(section.id); }}
        className="p-0.5 hover:bg-red-500 rounded cursor-pointer"
        title="Delete"
      ><Trash2 size={11} /></button>
    </div>
  );
}

// ─── Sortable element wrapper ─────────────────────────────────────────────────
function SortableElement({
  element, sectionId, isSelected, isHovered, onSelect, onHover, effectiveScale = 1,
}: {
  element: WebElement;
  sectionId: string;
  isSelected: boolean;
  isHovered: boolean;
  onSelect: (sectionId: string, elementId: string) => void;
  onHover: (id: string | null) => void;
  effectiveScale?: number;
}) {
  const {
    attributes, listeners, setNodeRef, transform, transition, isDragging,
  } = useSortable({
    id: element.id,
    data: {
      fromSidebar: false,
      sectionId,
      elementId: element.id,
    } satisfies CanvasDragData,
  });

  const { deleteElement, duplicateElement, updateElement, pushHistory, previewMode } = useEditorStore();
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const [resizeDims, setResizeDims] = useState<{ w: number; h: number } | null>(null);

  const setCombinedRef = useCallback((node: HTMLDivElement | null) => {
    setNodeRef(node);
    wrapperRef.current = node;
  }, [setNodeRef]);

  const applyRichFormat = (cmd: string, value?: string) => {
    const target = wrapperRef.current?.querySelector(`[data-element-id="${element.id}"]`) as HTMLElement | null;
    if (!target) return;
    if (document.activeElement !== target) {
      target.focus();
    }
    document.execCommand(cmd, false, value);
    updateElement(sectionId, element.id, { content: target.innerHTML });
  };

  const startResize = (axis: 'width' | 'height' | 'both') => (e: React.PointerEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const target = wrapperRef.current?.querySelector(`[data-element-id="${element.id}"]`) as HTMLElement | null;
    if (!target) return;
    const rect = target.getBoundingClientRect();
    const scale = Math.max(0.15, effectiveScale);
    const startW = Math.round(rect.width / scale);
    const startH = Math.round(rect.height / scale);
    const startX = e.clientX;
    const startY = e.clientY;
    pushHistory(`Resize ${element.name}`);

    const applySize = (w: number, h: number) => {
      const store = useEditorStore.getState();
      const sizePatch: Record<string, string> = {};
      if (axis === 'width' || axis === 'both') sizePatch.width = `${w}px`;
      if (axis === 'height' || axis === 'both') sizePatch.height = `${h}px`;

      if (store.previewMode === 'desktop') {
        updateElement(sectionId, element.id, {
          styles: { ...element.styles, ...sizePatch },
        });
      } else {
        const cur = element.responsiveStyles?.[store.previewMode] ?? {};
        updateElement(sectionId, element.id, {
          responsiveStyles: {
            ...element.responsiveStyles,
            [store.previewMode]: { ...cur, ...sizePatch },
          },
        });
      }
    };

    const onMove = (ev: PointerEvent) => {
      const nextW = Math.max(40, Math.round(startW + (ev.clientX - startX) / scale));
      const nextH = Math.max(24, Math.round(startH + (ev.clientY - startY) / scale));
      setResizeDims({
        w: axis === 'height' ? startW : nextW,
        h: axis === 'width' ? startH : nextH,
      });
      applySize(nextW, nextH);
    };

    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      setResizeDims(null);
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.35 : 1,
    position: 'relative',
  };

  const isRichText = isSelected && !element.locked && (element.type === 'heading' || element.type === 'paragraph');

  return (
    <div ref={setCombinedRef} style={style} className="relative group/el">
      {/* Action bar — only when selected */}
      {isSelected && (
        <div className="absolute -top-7 left-0 flex items-center gap-0.5 bg-indigo-600 text-white rounded-t-md px-1.5 py-0.5 z-50 pointer-events-auto shadow-md">
          <div
            {...listeners}
            {...attributes}
            className="cursor-grab active:cursor-grabbing p-0.5 hover:bg-indigo-500 rounded"
            title="Drag to reorder"
          >
            <GripVertical size={11} />
          </div>
          <span className="text-[10.5px] font-semibold text-indigo-100 max-w-[70px] truncate mr-1">{element.name}</span>
          <button
            onClick={(e) => { e.stopPropagation(); pushHistory('Duplicate'); duplicateElement(sectionId, element.id); }}
            className="p-0.5 hover:bg-indigo-500 rounded cursor-pointer"
            title="Duplicate (Ctrl+D)"
          ><Copy size={10} /></button>
          <button
            onClick={(e) => { e.stopPropagation(); pushHistory('Toggle visibility'); updateElement(sectionId, element.id, { hidden: !element.hidden }); }}
            className="p-0.5 hover:bg-indigo-500 rounded cursor-pointer"
            title="Toggle visibility"
          >{element.hidden ? <EyeOff size={10} /> : <Eye size={10} />}</button>
          <button
            onClick={(e) => { e.stopPropagation(); pushHistory('Delete'); deleteElement(sectionId, element.id); }}
            className="p-0.5 hover:bg-red-500 rounded cursor-pointer"
            title="Delete (Del)"
          ><Trash2 size={10} /></button>
        </div>
      )}

      {/* Rich-Text Inline Formatting Bar for Heading & Paragraph */}
      {isRichText && (
        <div
          className="absolute -top-7 right-0 flex items-center gap-0.5 bg-slate-900 text-white rounded-t-md px-1.5 py-0.5 z-50 pointer-events-auto shadow-md"
          role="toolbar"
          aria-label="Rich text formatting"
        >
          <button
            type="button"
            onMouseDown={(e) => { e.preventDefault(); e.stopPropagation(); applyRichFormat('bold'); }}
            className="p-1 hover:bg-slate-700 rounded cursor-pointer"
            title="Bold"
            aria-label="Bold"
          ><Bold size={10} /></button>
          <button
            type="button"
            onMouseDown={(e) => { e.preventDefault(); e.stopPropagation(); applyRichFormat('italic'); }}
            className="p-1 hover:bg-slate-700 rounded cursor-pointer"
            title="Italic"
            aria-label="Italic"
          ><Italic size={10} /></button>
          <button
            type="button"
            onMouseDown={(e) => { e.preventDefault(); e.stopPropagation(); applyRichFormat('underline'); }}
            className="p-1 hover:bg-slate-700 rounded cursor-pointer"
            title="Underline"
            aria-label="Underline"
          ><Underline size={10} /></button>
          <button
            type="button"
            onMouseDown={(e) => {
              e.preventDefault();
              e.stopPropagation();
              const href = window.prompt('Enter link URL:', 'https://');
              if (href && /^https?:|^\/|^#/i.test(href.trim())) {
                applyRichFormat('createLink', href.trim());
              }
            }}
            className="p-1 hover:bg-slate-700 rounded cursor-pointer"
            title="Insert link"
            aria-label="Insert link"
          ><Link2 size={10} /></button>
          <button
            type="button"
            onMouseDown={(e) => { e.preventDefault(); e.stopPropagation(); applyRichFormat('removeFormat'); }}
            className="p-1 hover:bg-slate-700 rounded cursor-pointer"
            title="Clear formatting"
            aria-label="Clear formatting"
          ><RemoveFormatting size={10} /></button>
        </div>
      )}

      <ElementRenderer
        element={element}
        isSelected={isSelected}
        isHovered={isHovered && !isSelected}
        onClick={(e) => { e.stopPropagation(); onSelect(sectionId, element.id); }}
        onMouseEnter={() => onHover(element.id)}
        onMouseLeave={() => onHover(null)}
        onContentChange={(val) => {
          if (element.type === 'button') {
            updateElement(sectionId, element.id, { text: val });
          } else {
            updateElement(sectionId, element.id, { content: val });
          }
        }}
        previewMode={previewMode}
      />

      {/* Visual Canvas Resize Handles */}
      {isSelected && !element.locked && (
        <>
          <div
            onPointerDown={startResize('width')}
            title="Drag to resize width"
            data-resize-handle="width"
            className="absolute top-1/2 -right-1.5 -translate-y-1/2 w-2.5 h-6 rounded-full bg-white border-2 border-indigo-600 cursor-ew-resize z-40 shadow-sm hover:scale-110 transition-transform"
          />
          <div
            onPointerDown={startResize('height')}
            title="Drag to resize height"
            data-resize-handle="height"
            className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 h-2.5 w-6 rounded-full bg-white border-2 border-indigo-600 cursor-ns-resize z-40 shadow-sm hover:scale-110 transition-transform"
          />
          <div
            onPointerDown={startResize('both')}
            title="Drag corner to resize width & height"
            data-resize-handle="corner"
            className="absolute -bottom-1.5 -right-1.5 w-3 h-3 rounded-sm bg-indigo-600 border-2 border-white cursor-nwse-resize z-40 shadow-md hover:scale-125 transition-transform"
          />
          {resizeDims && (
            <div className="absolute -bottom-7 right-0 px-2 py-0.5 rounded bg-slate-900 text-white text-[10px] font-mono z-50 pointer-events-none shadow">
              {resizeDims.w} × {resizeDims.h}px
            </div>
          )}
        </>
      )}
    </div>
  );
}

// ─── Section renderer ─────────────────────────────────────────────────────────
function SectionRenderer({
  section, index, total, overSectionId, effectiveScale = 1,
}: {
  section: Section;
  index: number;
  total: number;
  overSectionId: string | null;
  effectiveScale?: number;
}) {
  const {
    selectedSectionId, selectedElementId, hoveredElementId, previewMode,
    selectElement, selectSection, setHovered, addElement,
  } = useEditorStore();

  const mergedSectionStyles: React.CSSProperties = {
    ...(section.styles as React.CSSProperties),
    ...(previewMode !== 'desktop' && section.responsiveStyles?.[previewMode]
      ? (section.responsiveStyles[previewMode] as React.CSSProperties)
      : {}),
  };

  const isSelectedSection = selectedSectionId === section.id && !selectedElementId;
  const isOver = overSectionId === section.id;

  return (
    <div
      className={[
        'canvas-section relative group transition-shadow',
        isSelectedSection ? 'ring-2 ring-indigo-500 ring-inset' : 'hover:ring-1 hover:ring-indigo-300/70 hover:ring-inset',
        section.hidden ? 'opacity-40' : '',
      ].join(' ')}
      onClick={(e) => {
        if ((e.target as HTMLElement).closest('.web-element')) return;
        selectSection(section.id);
      }}
    >
      <SectionToolbar section={section} index={index} total={total} />
      <SectionDropZone sectionId={section.id} isOver={isOver} />

      {/* Section content */}
      <div style={mergedSectionStyles}>
        <SortableContext
          items={section.elements.map(e => e.id)}
          strategy={rectSortingStrategy}
        >
          {section.elements.length === 0 ? (
            <div
              className={[
                'flex flex-col items-center justify-center py-14 px-4 text-center',
                'border-2 border-dashed rounded-xl transition-all',
                isOver
                  ? 'border-indigo-500 bg-indigo-50/70'
                  : 'border-slate-200 bg-slate-50/50',
              ].join(' ')}
            >
              <p className="text-[12.5px] font-medium text-slate-500 mb-3">
                {isOver ? '✦ Drop here to add element' : 'Drop components here or quick-add an element:'}
              </p>
              {!isOver && (
                <div className="flex flex-wrap items-center justify-center gap-1.5">
                  {(['heading', 'paragraph', 'button', 'image', 'model3d', 'card', 'navbar'] as const).map(type => (
                    <button
                      key={type}
                      onClick={(e) => {
                        e.stopPropagation();
                        const el = createElement(type);
                        useEditorStore.getState().pushHistory(`Add ${type}`);
                        addElement(section.id, el);
                      }}
                      className="btn-secondary text-[11px] py-1 px-2.5 capitalize flex items-center gap-1 hover:border-indigo-400 hover:text-indigo-600"
                    >
                      <Plus size={10} /> {type === 'model3d' ? '3D Model' : type}
                    </button>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <>
              {section.elements.map(el => (
                <SortableElement
                  key={el.id}
                  element={el}
                  sectionId={section.id}
                  isSelected={selectedElementId === el.id}
                  isHovered={hoveredElementId === el.id}
                  onSelect={selectElement}
                  onHover={setHovered}
                  effectiveScale={effectiveScale}
                />
              ))}
              {isOver && (
                <div className="h-1 bg-indigo-500 rounded-full mx-4 my-2 animate-pulse" />
              )}
            </>
          )}
        </SortableContext>
      </div>
    </div>
  );
}

// ─── Empty canvas drop zone with template suggestions ─────────────────────────
function EmptyCanvasDrop({ onAddSection, isOver }: { onAddSection: () => void; isOver: boolean }) {
  const { setNodeRef } = useDroppable({ id: 'canvas-empty' });
  const { loadTemplate, pushHistory } = useEditorStore();
  const suggested = TEMPLATES.slice(0, 4);

  return (
    <div
      ref={setNodeRef}
      className={[
        'flex flex-col items-center justify-center min-h-[620px] text-center transition-all p-6 sm:p-10',
        isOver ? 'bg-indigo-50/70 ring-2 ring-inset ring-indigo-400' : 'bg-white',
      ].join(' ')}
    >
      <div className="max-w-xl w-full">
        <div className={[
          'w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-4 border transition-all',
          isOver
            ? 'bg-indigo-100 border-indigo-400 text-indigo-600 scale-110'
            : 'bg-indigo-50 border-indigo-100 text-indigo-600',
        ].join(' ')}>
          {isOver ? <Plus size={26} /> : <Sparkles size={24} />}
        </div>

        <h3 className="text-[18px] font-bold text-slate-900 tracking-tight mb-1.5">
          {isOver ? 'Drop to create your first section' : 'Start designing your website'}
        </h3>
        <p className="text-[13px] text-slate-500 max-w-md mx-auto leading-relaxed mb-6">
          {isOver
            ? 'Release to add this component to a new blank section.'
            : 'Drag elements from the left sidebar onto this canvas, start with a blank section, or load a curated template below.'}
        </p>

        {!isOver && (
          <>
            <div className="flex flex-wrap items-center justify-center gap-2.5 mb-8">
              <button onClick={onAddSection} className="btn-primary py-2.5 px-5 rounded-xl text-[13px]">
                <Plus size={14} /> Add Blank Section
              </button>
              <button
                onClick={() => useEditorStore.getState().setSidebarTab('ai')}
                className="btn-secondary py-2.5 px-4 rounded-xl text-[13px]"
              >
                <Sparkles size={14} className="text-indigo-600" /> Generate with AI
              </button>
            </div>

            {/* Template suggestions */}
            <div className="border-t border-slate-100 pt-6 text-left">
              <p className="panel-label text-center mb-3.5">Or jump-start from a template</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {suggested.map(tpl => (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => {
                      pushHistory(`Load ${tpl.name} template`);
                      loadTemplate(tpl.build());
                    }}
                    className="group flex items-center gap-3 p-2.5 rounded-xl border border-slate-200 hover:border-indigo-300 hover:bg-indigo-50/40 transition-all text-left bg-white cursor-pointer"
                  >
                    <img
                      src={tpl.thumbnail}
                      alt={tpl.name}
                      className="w-14 h-12 rounded-lg object-cover shrink-0 bg-slate-100"
                    />
                    <div className="min-w-0 flex-1">
                      <span className="text-[10px] font-semibold text-indigo-600 uppercase tracking-wider block">
                        {tpl.category}
                      </span>
                      <p className="text-[12.5px] font-semibold text-slate-900 truncate group-hover:text-indigo-700">
                        {tpl.name}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

// ─── Drag overlay preview ────────────────────────────────────────────────────
function SidebarDragPreview({ active }: { active: Active | null }) {
  if (!active) return null;
  const data = active.data.current as DragData | undefined;
  if (!data?.fromSidebar) return null;
  return (
    <div
      className="flex items-center gap-2 px-3.5 py-2 bg-indigo-600 text-white rounded-xl shadow-xl text-[12.5px] font-semibold cursor-grabbing border border-indigo-400"
    >
      <Plus size={13} />
      {data.label}
    </div>
  );
}

// ─── Main Canvas ──────────────────────────────────────────────────────────────
export interface CanvasProps {
  overSectionId: string | null;
  overCanvasEmpty: boolean;
}

export function Canvas({ overSectionId, overCanvasEmpty }: CanvasProps) {
  const {
    project, activePageId, previewMode, showGrid, zoom = 1,
    addSection, selectElement, selectSection, setZoom, toggleGrid, setPreviewMode,
  } = useEditorStore();

  const workspaceRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const [workspaceWidth, setWorkspaceWidth] = useState<number>(1280);
  const [frameHeight, setFrameHeight] = useState<number>(640);

  useEffect(() => {
    const el = workspaceRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver((entries) => {
      const w = entries[0]?.contentRect?.width;
      if (w && w > 0) setWorkspaceWidth(w);
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const el = frameRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver((entries) => {
      const h = entries[0]?.contentRect?.height;
      if (h && h > 0) setFrameHeight(h);
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const page = project?.pages.find(p => p.id === activePageId);

  const canvasPxMap = { desktop: 1180, tablet: 768, mobile: 390 } as const;
  const deviceLabelMap = { desktop: 'Desktop · 1180px', tablet: 'Tablet · 768px', mobile: 'Mobile · 390px' } as const;
  const targetPx = canvasPxMap[previewMode];
  const horizontalPad = workspaceWidth < 640 ? 24 : 64;
  const availableW = Math.max(240, workspaceWidth - horizontalPad);
  const fitScale = availableW < targetPx ? availableW / targetPx : 1;
  const effectiveScale = Number((zoom * fitScale).toFixed(4));
  const scaledWidth = Math.round(targetPx * effectiveScale);
  const scaledHeight = Math.round(Math.max(640, frameHeight) * effectiveScale);

  const handleAddSection = () => {
    const section = createSection(`Section ${(page?.sections.length ?? 0) + 1}`);
    useEditorStore.getState().pushHistory('Add section');
    addSection(section);
  };

  if (!page) {
    return (
      <div className="flex-1 flex items-center justify-center canvas-workspace-dots">
        <p className="text-slate-500 text-[13px]">No page selected</p>
      </div>
    );
  }

  return (
    <div
      ref={workspaceRef}
      className="flex-1 overflow-auto canvas-workspace-dots flex flex-col items-center relative p-3 sm:p-8"
      onClick={() => { selectSection(null); selectElement(null, null); }}
    >
      {/* Subtle canvas viewport header bar (BUG-m5: mb-8 clears SectionToolbar hover pill) */}
      <div
        className="flex items-center justify-between w-full mb-8 px-1 transition-all duration-300"
        style={{
          maxWidth: `${Math.max(260, scaledWidth)}px`,
        }}
        onClick={e => e.stopPropagation()}
      >
        <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-white/90 backdrop-blur-xs border border-slate-200/90 text-[11px] font-medium text-slate-600 shadow-2xs">
          {previewMode === 'desktop' && <Monitor size={11} className="text-indigo-600" />}
          {previewMode === 'tablet' && <Tablet size={11} className="text-indigo-600" />}
          {previewMode === 'mobile' && <Smartphone size={11} className="text-indigo-600" />}
          <span>{deviceLabelMap[previewMode]}</span>
          {fitScale < 0.99 && (
            <span className="text-[10px] text-indigo-600 font-semibold">({Math.round(effectiveScale * 100)}% fit)</span>
          )}
          <span className="text-slate-300">·</span>
          <span className="text-slate-400 truncate max-w-[90px] sm:max-w-none">{page.name}</span>
        </div>

        {/* Mobile-accessible device toggle inside workspace */}
        <div className="flex md:hidden items-center gap-1 bg-white rounded-lg p-0.5 border border-slate-200">
          <button onClick={() => setPreviewMode('desktop')} className={`p-1 rounded ${previewMode === 'desktop' ? 'bg-indigo-50 text-indigo-600' : 'text-slate-400'}`} aria-label="Desktop view"><Monitor size={12} /></button>
          <button onClick={() => setPreviewMode('tablet')} className={`p-1 rounded ${previewMode === 'tablet' ? 'bg-indigo-50 text-indigo-600' : 'text-slate-400'}`} aria-label="Tablet view"><Tablet size={12} /></button>
          <button onClick={() => setPreviewMode('mobile')} className={`p-1 rounded ${previewMode === 'mobile' ? 'bg-indigo-50 text-indigo-600' : 'text-slate-400'}`} aria-label="Mobile view"><Smartphone size={12} /></button>
        </div>
      </div>

      {/* Auto-fit layout shell for White Website Canvas Frame (BUG-m4) */}
      <div
        className="relative mb-16 shrink-0"
        style={{
          width: `${scaledWidth}px`,
          minHeight: `${scaledHeight}px`,
        }}
      >
        <div
          ref={frameRef}
          className="shadow-[0_16px_48px_rgba(15,23,42,0.09)] ring-1 ring-slate-200/90 rounded-xl transition-transform duration-200 origin-top-left relative"
          style={{
            width: `${targetPx}px`,
            minHeight: '640px',
            transform: effectiveScale !== 1 ? `scale(${effectiveScale})` : undefined,
            transformOrigin: 'top left',
            backgroundColor: project?.theme?.backgroundColor || '#ffffff',
            color: project?.theme?.textColor || '#0f172a',
            fontFamily: project?.theme?.bodyFont ? `'${project.theme.bodyFont}', Inter, system-ui, sans-serif` : 'Inter, system-ui, sans-serif',
            backgroundImage: showGrid
              ? 'linear-gradient(rgba(79,70,229,0.06) 1px, transparent 1px), linear-gradient(90deg, rgba(79,70,229,0.06) 1px, transparent 1px)'
              : undefined,
            backgroundSize: showGrid ? '24px 24px' : undefined,
          }}
          onClick={e => e.stopPropagation()}
        >
        {page.sections.length === 0 ? (
          <EmptyCanvasDrop
            onAddSection={handleAddSection}
            isOver={overCanvasEmpty}
          />
        ) : (
          <>
            {page.sections.map((section, idx) => (
              <SectionRenderer
                key={section.id}
                section={section}
                index={idx}
                total={page.sections.length}
                overSectionId={overSectionId}
                effectiveScale={effectiveScale}
              />
            ))}

            {/* Add section strip */}
            <div className="flex justify-center py-6 bg-slate-50/70 border-t border-slate-100 rounded-b-xl">
              <button
                onClick={handleAddSection}
                className="flex items-center gap-2 px-4 py-2 rounded-xl text-[12px] font-semibold text-slate-600 hover:text-indigo-600 bg-white border border-dashed border-slate-300 hover:border-indigo-400 shadow-2xs transition-all cursor-pointer"
              >
                <Plus size={13} /> Add Section
              </button>
            </div>
          </>
        )}
        </div>
      </div>

      {/* Floating Bottom Zoom & Grid Bar */}
      <div
        className="fixed bottom-4 left-1/2 -translate-x-1/2 z-40 flex items-center gap-1 bg-white/95 backdrop-blur-md border border-slate-200/90 rounded-full px-2.5 py-1 shadow-lg shadow-slate-900/10"
        onClick={e => e.stopPropagation()}
      >
        <button
          onClick={() => setZoom(zoom - 0.1)}
          disabled={zoom <= 0.5}
          className="p-1.5 rounded-full text-slate-500 hover:text-slate-900 hover:bg-slate-100 disabled:opacity-35 transition-colors cursor-pointer"
          title="Zoom Out"
        >
          <ZoomOut size={13} />
        </button>
        <button
          onClick={() => setZoom(1)}
          className="px-2 py-0.5 text-[11.5px] font-semibold text-slate-700 hover:text-indigo-600 tabular-nums cursor-pointer"
          title="Reset zoom (100%)"
        >
          {Math.round(zoom * 100)}%
        </button>
        <button
          onClick={() => setZoom(zoom + 0.1)}
          disabled={zoom >= 1.5}
          className="p-1.5 rounded-full text-slate-500 hover:text-slate-900 hover:bg-slate-100 disabled:opacity-35 transition-colors cursor-pointer"
          title="Zoom In"
        >
          <ZoomIn size={13} />
        </button>
        <div className="w-px h-4 bg-slate-200 mx-0.5" />
        <button
          onClick={toggleGrid}
          className={`p-1.5 rounded-full transition-colors cursor-pointer ${
            showGrid ? 'bg-indigo-50 text-indigo-600' : 'text-slate-500 hover:text-slate-900 hover:bg-slate-100'
          }`}
          title="Toggle Grid Lines"
        >
          <Grid size={13} />
        </button>
      </div>
    </div>
  );
}

function containsElementId(elements: WebElement[], id: string): boolean {
  for (const el of elements) {
    if (el.id === id) return true;
    if (el.children && containsElementId(el.children, id)) return true;
  }
  return false;
}

// ─── Shared DnD Context wrapper — mounts at Editor level ────────────────────
export function EditorDndProvider({ children }: { children: (props: {
  overSectionId: string | null;
  overCanvasEmpty: boolean;
}) => React.ReactNode }) {
  const { project, activePageId, addSection, addElement, moveElement, pushHistory } = useEditorStore();
  const [activeItem, setActiveItem] = useState<Active | null>(null);
  const [overSectionId, setOverSectionId] = useState<string | null>(null);
  const [overCanvasEmpty, setOverCanvasEmpty] = useState(false);

  const activeDragRef = useRef<{
    type: 'sidebar' | 'element';
    elementType?: ElementType;
    label?: string;
    variant?: '2col' | '3col';
    sectionId?: string;
    elementId?: string;
  } | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8,
      },
    })
  );

  const getPage = useCallback(() => {
    if (!project || !activePageId) return null;
    return project.pages.find(p => p.id === activePageId) ?? null;
  }, [project, activePageId]);

  const resolveOverSection = useCallback((overId: string): string | null => {
    const page = getPage();
    if (!page) return null;

    if (overId.startsWith('section-drop-')) {
      return overId.replace('section-drop-', '');
    }

    const normalizedId = overId.startsWith('container-drop-')
      ? overId.replace('container-drop-', '')
      : overId;

    for (const s of page.sections) {
      if (containsElementId(s.elements, normalizedId)) return s.id;
    }

    if (page.sections.some(s => s.id === normalizedId)) return normalizedId;

    return null;
  }, [getPage]);

  const collisionDetection = useCallback<CollisionDetection>((args) => {
    const isSidebarDrag = Boolean((args.active.data.current as DragData | undefined)?.fromSidebar);
    if (!isSidebarDrag) {
      return closestCenter({
        ...args,
        droppableContainers: args.droppableContainers.filter(
          c => !String(c.id).startsWith('container-drop-')
        ),
      });
    }

    const pointerCollisions = pointerWithin(args);
    const containerHits = pointerCollisions
      .filter(c => String(c.id).startsWith('container-drop-'))
      .sort((a, b) => {
        const ra = args.droppableRects.get(a.id);
        const rb = args.droppableRects.get(b.id);
        const areaA = ra ? ra.width * ra.height : Number.MAX_SAFE_INTEGER;
        const areaB = rb ? rb.width * rb.height : Number.MAX_SAFE_INTEGER;
        return areaA - areaB;
      });

    if (containerHits.length > 0) {
      return [containerHits[0]];
    }

    return pointerCollisions.length > 0 ? pointerCollisions : closestCenter(args);
  }, []);

  const handleDragStart = useCallback((event: DragStartEvent) => {
    const data = event.active.data.current as DragData | undefined;
    setActiveItem(event.active);
    if (data?.fromSidebar) {
      activeDragRef.current = {
        type: 'sidebar',
        elementType: data.elementType,
        label: data.label,
        variant: data.variant,
      };
    } else if (data && !data.fromSidebar) {
      activeDragRef.current = { type: 'element', sectionId: data.sectionId, elementId: data.elementId };
    }
  }, []);

  const handleDragOver = useCallback((event: { over: { id: string | number } | null }) => {
    if (!event.over) {
      setOverSectionId(null);
      setOverCanvasEmpty(false);
      return;
    }
    const overId = String(event.over.id);
    if (overId === 'canvas-empty') {
      setOverCanvasEmpty(true);
      setOverSectionId(null);
    } else {
      setOverCanvasEmpty(false);
      setOverSectionId(resolveOverSection(overId));
    }
  }, [resolveOverSection]);

  const handleDragEnd = useCallback((event: DragEndEvent) => {
    setActiveItem(null);
    setOverSectionId(null);
    setOverCanvasEmpty(false);

    const { over } = event;
    const drag = activeDragRef.current;
    activeDragRef.current = null;

    const page = getPage();
    if (!drag || !page) return;

    // ── Case 1: Sidebar item dropped ─────────────────────────────────────────
    if (drag.type === 'sidebar' && drag.elementType) {
      const overId = over ? String(over.id) : null;

      if (!overId) return;

      const elType = drag.elementType;
      const makeNewElement = () => {
        if (elType === 'container' && drag.variant === '2col') return createColumns(2);
        if (elType === 'container' && drag.variant === '3col') return createColumns(3);
        return createElement(elType);
      };

      if (overId === 'canvas-empty') {
        const section = createSection('Section 1');
        const el = makeNewElement();
        section.elements.push(el);
        pushHistory(`Add ${drag.label ?? drag.elementType}`);
        addSection(section);
        useEditorStore.getState().selectElement(section.id, el.id);
        return;
      }

      if (overId.startsWith('container-drop-')) {
        const targetContainerId = overId.replace('container-drop-', '');
        const el = makeNewElement();
        pushHistory(`Add ${drag.label ?? drag.elementType} to container`);
        useEditorStore.getState().addElementToContainer(targetContainerId, el);
        return;
      }

      let targetSectionId = resolveOverSection(overId);

      if (!targetSectionId && page.sections.length > 0) {
        targetSectionId = page.sections[page.sections.length - 1].id;
      }

      if (!targetSectionId) {
        const section = createSection(`Section ${page.sections.length + 1}`);
        const el = makeNewElement();
        section.elements.push(el);
        pushHistory(`Add ${drag.label ?? drag.elementType}`);
        addSection(section);
        useEditorStore.getState().selectElement(section.id, el.id);
        return;
      }

      const el = makeNewElement();
      pushHistory(`Add ${drag.label ?? drag.elementType}`);
      addElement(targetSectionId, el);
      return;
    }

    // ── Case 2: Existing canvas element reordered ─────────────────────────────
    if (drag.type === 'element' && drag.elementId && drag.sectionId && over) {
      const overId = String(over.id);
      let targetSectionId = drag.sectionId;
      let targetIndex = -1;

      for (const section of page.sections) {
        const idx = section.elements.findIndex(e => e.id === overId);
        if (idx !== -1) {
          targetSectionId = section.id;
          targetIndex = idx;
          break;
        }
      }

      if (targetSectionId === drag.sectionId) {
        const section = page.sections.find(s => s.id === drag.sectionId);
        if (section && targetIndex !== -1) {
          const oldIdx = section.elements.findIndex(e => e.id === drag.elementId);
          if (oldIdx !== -1 && oldIdx !== targetIndex) {
            pushHistory('Reorder element');
            const reordered = arrayMove(section.elements, oldIdx, targetIndex);
            useEditorStore.getState().updateSection(drag.sectionId, { elements: reordered } as any);
          }
        }
      } else if (targetIndex !== -1) {
        pushHistory('Move element to section');
        moveElement(drag.sectionId, targetSectionId, drag.elementId, targetIndex);
      }
    }
  }, [getPage, addSection, addElement, moveElement, pushHistory, resolveOverSection]);

  const handleDragCancel = useCallback(() => {
    setActiveItem(null);
    setOverSectionId(null);
    setOverCanvasEmpty(false);
    activeDragRef.current = null;
  }, []);

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={collisionDetection}
      onDragStart={handleDragStart}
      onDragOver={handleDragOver}
      onDragEnd={handleDragEnd}
      onDragCancel={handleDragCancel}
    >
      {children({ overSectionId, overCanvasEmpty })}
      <DragOverlay dropAnimation={null}>
        <SidebarDragPreview active={activeItem} />
      </DragOverlay>
    </DndContext>
  );
}
