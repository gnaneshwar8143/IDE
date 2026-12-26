import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Toolbar } from './Toolbar/Toolbar';
import { LeftSidebar } from './LeftSidebar/LeftSidebar';
import { Canvas, EditorDndProvider } from './Canvas/Canvas';
import { RightPanel } from './RightPanel/RightPanel';
import { useEditorStore } from '../../store/editorStore';
import { useAuthStore } from '../../store/authStore';
import { toast } from '../../store/toastStore';
import { projectsApi } from '../../api';
import { isDemoSession, upsertDemoProject } from '../../utils/demoStorage';
import { X, Globe, Monitor, Tablet, Smartphone, Copy, Check, ExternalLink, AlertTriangle } from 'lucide-react';
import { ElementRenderer } from '../renderer/ElementRenderer';
import { DEFAULT_THEME, BORDER_RADIUS_MAP, type WebElement } from '../../types';

const GENERIC_FONTS = new Set(['serif', 'sans-serif', 'monospace', 'cursive', 'fantasy', 'system-ui', 'inherit']);

function collectProjectFonts(project: NonNullable<ReturnType<typeof useEditorStore.getState>['project']>): string[] {
  const fonts = new Set<string>();
  const addFontSpec = (raw?: string) => {
    if (!raw) return;
    for (const part of raw.split(',')) {
      const cleaned = part.trim().replace(/^['"]|['"]$/g, '');
      if (cleaned && !GENERIC_FONTS.has(cleaned.toLowerCase())) {
        fonts.add(cleaned);
      }
    }
  };
  addFontSpec(project.theme?.headingFont);
  addFontSpec(project.theme?.bodyFont);
  project.settings?.fonts?.forEach(addFontSpec);

  const scanElements = (els: WebElement[]) => {
    for (const el of els) {
      addFontSpec(el.styles?.fontFamily);
      addFontSpec(el.responsiveStyles?.tablet?.fontFamily);
      addFontSpec(el.responsiveStyles?.mobile?.fontFamily);
      if (el.children) scanElements(el.children);
    }
  };
  for (const page of project.pages) {
    for (const sec of page.sections) {
      addFontSpec(sec.styles?.fontFamily);
      scanElements(sec.elements);
    }
  }
  return Array.from(fonts).sort();
}

interface EditorProps {
  onBackToDashboard: () => void;
}

export function Editor({ onBackToDashboard }: EditorProps) {
  const {
    project, isDirty, setSaving, markSaved, pushHistory, previewMode,
    updateTheme, updateProjectName, updateProjectSlug, updateProjectSettings,
  } = useEditorStore();
  const token = useAuthStore(s => s.token);
  const [showPreview, setShowPreview] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [isPublishing, setIsPublishing] = useState(false);
  const [publishedUrl, setPublishedUrl] = useState<string | null>(null);
  const [slugDraft, setSlugDraft] = useState('');
  const [slugError, setSlugError] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [leftDrawerOpen, setLeftDrawerOpen] = useState(false);
  const [rightDrawerOpen, setRightDrawerOpen] = useState(false);

  // ── Dynamically load selected Google Fonts on Editor canvas (BUG-m3) ──
  const fontQuery = useMemo(() => {
    if (!project) return '';
    const families = collectProjectFonts(project);
    if (families.length === 0) return '';
    return families.map(f => `family=${encodeURIComponent(f)}:wght@300;400;500;600;700;800`).join('&');
  }, [project]);

  useEffect(() => {
    if (!fontQuery) return;
    const href = `https://fonts.googleapis.com/css2?${fontQuery}&display=swap`;
    let linkEl = document.getElementById('wc-dynamic-fonts') as HTMLLinkElement | null;
    if (!linkEl) {
      linkEl = document.createElement('link');
      linkEl.id = 'wc-dynamic-fonts';
      linkEl.rel = 'stylesheet';
      document.head.appendChild(linkEl);
    }
    if (linkEl.href !== href) {
      linkEl.href = href;
    }
  }, [fontQuery]);
  const theme = project?.theme ?? DEFAULT_THEME;
  const br = BORDER_RADIUS_MAP[theme.borderRadius ?? 'md'];
  useMemo(() => {
    const root = document.documentElement;
    root.style.setProperty('--primary-color',   theme.primaryColor);
    root.style.setProperty('--secondary-color', theme.secondaryColor);
    root.style.setProperty('--accent-color',    theme.accentColor);
    root.style.setProperty('--text-color',      theme.textColor);
    root.style.setProperty('--bg-color',        theme.backgroundColor);
    root.style.setProperty('--heading-font',    `'${theme.headingFont}', system-ui, sans-serif`);
    root.style.setProperty('--body-font',       `'${theme.bodyFont}', system-ui, sans-serif`);
    root.style.setProperty('--border-radius',   br);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [theme.primaryColor, theme.secondaryColor, theme.accentColor, theme.textColor,
      theme.backgroundColor, theme.headingFont, theme.bodyFont, br]);

  // Auto-save every 30s when dirty
  useEffect(() => {
    if (!isDirty || !project) return;
    const timer = setTimeout(handleSave, 30_000);
    return () => clearTimeout(timer);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isDirty]);

  // Keyboard shortcuts
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey) {
        if (e.key === 'z') { e.preventDefault(); useEditorStore.getState().undo(); }
        if (e.key === 'y' || (e.shiftKey && e.key === 'z')) { e.preventDefault(); useEditorStore.getState().redo(); }
        if (e.key === 's') { e.preventDefault(); handleSave(); }
        if (e.key === 'c') {
          const { selectedSectionId, selectedElementId } = useEditorStore.getState();
          if (selectedSectionId && selectedElementId) {
            useEditorStore.getState().copyElement(selectedSectionId, selectedElementId);
          }
        }
        if (e.key === 'v') {
          const { selectedSectionId } = useEditorStore.getState();
          if (selectedSectionId) {
            useEditorStore.getState().pasteElement(selectedSectionId);
          }
        }
        if (e.key === 'd') {
          e.preventDefault();
          const { selectedSectionId, selectedElementId } = useEditorStore.getState();
          if (selectedSectionId && selectedElementId) {
            pushHistory('Duplicate element');
            useEditorStore.getState().duplicateElement(selectedSectionId, selectedElementId);
          }
        }
      }
      if (e.key === 'Delete' || e.key === 'Backspace') {
        const elTarget = e.target as HTMLElement;
        if (['INPUT', 'TEXTAREA', 'SELECT'].includes(elTarget.tagName) || elTarget.isContentEditable) return;
        const { selectedSectionId, selectedElementId } = useEditorStore.getState();
        if (selectedSectionId && selectedElementId) {
          e.preventDefault();
          pushHistory('Delete element');
          useEditorStore.getState().deleteElement(selectedSectionId, selectedElementId);
        }
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSave = useCallback(async () => {
    const currentProject = useEditorStore.getState().project;
    if (!currentProject) return;
    setSaving(true);
    setSaveError(null);

    if (isDemoSession(token)) {
      upsertDemoProject(currentProject);
      markSaved();
      toast.success('Project saved locally');
      return;
    }

    try {
      await projectsApi.update(currentProject._id, {
        name: currentProject.name,
        description: currentProject.description,
        pages: currentProject.pages,
        settings: currentProject.settings,
        theme: currentProject.theme,
      });
      markSaved();
      toast.success('Changes saved to cloud');
    } catch (err: any) {
      const msg = err.response?.data?.error || 'Could not reach server. Changes kept unsaved locally.';
      setSaving(false);
      setSaveError(msg);
      toast.error(msg);
    }
  }, [token, setSaving, markSaved]);

  const handleExport = async () => {
    if (!project) return;
    const { exportWebsite } = await import('../../export/exportEngine');
    await exportWebsite(project);
    toast.success('HTML + CSS export downloaded');
  };

  const handleExportReact = async () => {
    if (!project) return;
    const { exportToReactComponent } = await import('../../export/exportEngine');
    await exportToReactComponent(project);
    toast.success('React TypeScript project downloaded');
  };

  const handlePublish = async (customSlug?: string) => {
    const current = useEditorStore.getState().project;
    if (!current) return;
    setIsPublishing(true);
    setSlugError(null);
    const desiredSlug = (customSlug ?? current.publishedSlug ?? '').trim() || undefined;
    try {
      const { generateFullHtmlWebsite } = await import('../../export/exportEngine');
      const fullHtml = generateFullHtmlWebsite(current);
      if (isDemoSession(token)) {
        const blob = new Blob([fullHtml], { type: 'text/html' });
        setPublishedUrl(URL.createObjectURL(blob));
        setSlugDraft(desiredSlug || current._id);
        toast.info('Published local preview URL');
        return;
      }
      try {
        const res = await projectsApi.publish(current._id, fullHtml, desiredSlug);
        if (res.data.data?.liveUrl) {
          const finalSlug = res.data.data.slug;
          updateProjectSlug(finalSlug);
          setSlugDraft(finalSlug);
          setPublishedUrl(res.data.data.liveUrl);
          toast.success(`Published live at /live/${finalSlug}`);
        } else {
          const blob = new Blob([fullHtml], { type: 'text/html' });
          setPublishedUrl(URL.createObjectURL(blob));
          toast.info('Published local preview URL');
        }
      } catch (err: any) {
        if (err.response?.status === 409) {
          const msg = err.response.data?.error || 'Slug already in use';
          setSlugError(msg);
          toast.error(msg);
        } else {
          // Fallback for offline mode
          const blob = new Blob([fullHtml], { type: 'text/html' });
          setPublishedUrl(URL.createObjectURL(blob));
          toast.info('Published local preview URL');
        }
      }
    } finally {
      setIsPublishing(false);
    }
  };

  const previewWidthMap = { desktop: '100%', tablet: '768px', mobile: '390px' } as const;
  const previewIconMap = { desktop: Monitor, tablet: Tablet, mobile: Smartphone } as const;

  return (
    // EditorDndProvider owns the DndContext — it wraps BOTH LeftSidebar and Canvas
    // so useDraggable (sidebar) and useDroppable/useSortable (canvas) share one context.
    <EditorDndProvider>
      {({ overSectionId, overCanvasEmpty }) => (
        <div className="h-screen flex flex-col overflow-hidden bg-slate-100">
          <Toolbar
            onBackToDashboard={onBackToDashboard}
            onSave={handleSave}
            onPreview={() => setShowPreview(true)}
            onExport={handleExport}
            onExportReact={handleExportReact}
            onPublish={() => handlePublish()}
            isPublishing={isPublishing}
            onSettings={() => setShowSettings(true)}
            onToggleLeftPanel={() => { setLeftDrawerOpen(v => !v); setRightDrawerOpen(false); }}
            onToggleRightPanel={() => { setRightDrawerOpen(v => !v); setLeftDrawerOpen(false); }}
          />

          {saveError && (
            <div className="bg-red-50 border-b border-red-200 px-4 py-2 flex items-center justify-between text-[12px] text-red-700 shrink-0">
              <span className="flex items-center gap-2 font-medium">
                <AlertTriangle size={14} className="text-red-500 shrink-0" />
                {saveError}
              </span>
              <div className="flex items-center gap-2">
                <button type="button" onClick={handleSave} className="underline font-semibold hover:text-red-900">
                  Retry
                </button>
                <button type="button" onClick={() => setSaveError(null)} className="text-red-400 hover:text-red-700">
                  <X size={13} />
                </button>
              </div>
            </div>
          )}

          {/* Main 3-column layout (responsive drawers on mobile/tablet) */}
          <div className="flex flex-1 overflow-hidden relative">
            <div className="hidden lg:flex h-full">
              <LeftSidebar />
            </div>
            {leftDrawerOpen && (
              <div className="fixed inset-0 top-[var(--toolbar-h)] z-40 lg:hidden flex">
                <div className="relative z-10 h-full shadow-2xl">
                  <LeftSidebar />
                </div>
                <div className="flex-1 bg-slate-900/35 backdrop-blur-xs" onClick={() => setLeftDrawerOpen(false)} />
              </div>
            )}

            <Canvas overSectionId={overSectionId} overCanvasEmpty={overCanvasEmpty} />

            <div className="hidden lg:flex h-full">
              <RightPanel />
            </div>
            {rightDrawerOpen && (
              <div className="fixed inset-0 top-[var(--toolbar-h)] z-40 lg:hidden flex justify-end">
                <div className="flex-1 bg-slate-900/35 backdrop-blur-xs" onClick={() => setRightDrawerOpen(false)} />
                <div className="relative z-10 h-full shadow-2xl">
                  <RightPanel />
                </div>
              </div>
            )}
          </div>

          {/* Preview modal */}
          {showPreview && project && (
            <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex flex-col z-50">
              <div className="flex items-center justify-between px-4 sm:px-6 h-13 bg-white border-b border-slate-200 shrink-0">
                <div className="flex items-center gap-2.5">
                  <div className="w-7 h-7 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center">
                    <Globe size={14} />
                  </div>
                  <span className="text-[13.5px] font-bold text-slate-900">{project.name} — Preview</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <div className="flex items-center gap-0.5 bg-slate-100 rounded-xl p-1 border border-slate-200">
                    {(['desktop', 'tablet', 'mobile'] as const).map(bp => {
                      const Icon = previewIconMap[bp];
                      return (
                        <button
                          key={bp}
                          onClick={() => useEditorStore.getState().setPreviewMode(bp)}
                          className={`p-1.5 rounded-lg transition-all cursor-pointer ${
                            previewMode === bp
                              ? 'bg-white text-indigo-600 shadow-xs'
                              : 'text-slate-500 hover:text-slate-900'
                          }`}
                          title={bp}
                        >
                          <Icon size={14} />
                        </button>
                      );
                    })}
                  </div>
                  <button onClick={() => setShowPreview(false)} className="btn-ghost ml-2 p-1.5 text-slate-500 hover:text-slate-900">
                    <X size={16} />
                  </button>
                </div>
              </div>
              <div className="flex-1 overflow-auto flex justify-center canvas-workspace-dots p-4 sm:p-8">
                <div
                  className="bg-white shadow-2xl ring-1 ring-slate-200 rounded-xl overflow-auto"
                  style={{
                    width: previewWidthMap[previewMode],
                    maxWidth: '100%',
                    transition: 'width 0.3s ease',
                    backgroundColor: theme.backgroundColor,
                    color: theme.textColor,
                    fontFamily: `'${theme.bodyFont}', Inter, system-ui, sans-serif`,
                    minHeight: '100%',
                  }}
                >
                  {(() => {
                    const activePage = project.pages.find(p => p.id === useEditorStore.getState().activePageId)
                      ?? project.pages[0];
                    return activePage?.sections.map(section => {
                      const secStyles: React.CSSProperties = {
                        ...(section.styles as React.CSSProperties),
                        ...(previewMode !== 'desktop' && section.responsiveStyles?.[previewMode]
                          ? (section.responsiveStyles[previewMode] as React.CSSProperties)
                          : {}),
                      };
                      return (
                      <div key={section.id} style={secStyles}>
                        {section.elements.map(element => (
                          <ElementRenderer
                            key={element.id}
                            element={element}
                            isSelected={false}
                            isHovered={false}
                            onClick={() => {}}
                            onMouseEnter={() => {}}
                            onMouseLeave={() => {}}
                            previewMode={previewMode}
                            readOnly
                          />
                        ))}
                      </div>
                      );
                    });
                  })()}
                </div>
              </div>
            </div>
          )}

          {/* Settings modal */}
          {showSettings && (
            <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center z-50 p-4">
              <div className="bg-white border border-slate-200 rounded-2xl p-6 w-full max-w-md animate-slide-up shadow-2xl max-h-[90vh] overflow-y-auto">
                <div className="flex items-center justify-between mb-5">
                  <h2 className="text-[16px] font-bold text-slate-900">Project Settings</h2>
                  <button onClick={() => setShowSettings(false)} className="btn-ghost p-1"><X size={15} /></button>
                </div>
                <div className="flex flex-col gap-4">
                  <div>
                    <label className="panel-label">Project Name</label>
                    <input
                      value={project?.name ?? ''}
                      onChange={e => updateProjectName(e.target.value)}
                      className="input-base py-2 mt-1"
                    />
                  </div>
                  <div>
                    <label className="panel-label">Custom Publish Slug</label>
                    <div className="flex items-center gap-1.5 mt-1">
                      <span className="text-[11.5px] text-slate-400 font-mono shrink-0">/live/</span>
                      <input
                        value={project?.publishedSlug ?? ''}
                        onChange={e => updateProjectSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-_]/g, '-'))}
                        placeholder="my-brand-site"
                        className="input-base py-2 font-mono text-[12px]"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="panel-label">Favicon URL</label>
                    <input
                      value={project?.settings?.favicon ?? ''}
                      onChange={e => updateProjectSettings({ favicon: e.target.value })}
                      placeholder="https://example.com/favicon.ico"
                      className="input-base py-2 mt-1 text-[12px]"
                    />
                  </div>
                  <div>
                    <label className="panel-label">Brand Accent Color</label>
                    <div className="flex items-center gap-2 mt-1">
                      <input
                        type="color"
                        value={theme.primaryColor}
                        onChange={e => updateTheme({ primaryColor: e.target.value })}
                        className="w-9 h-9 rounded-lg border border-slate-200 bg-white p-0.5 cursor-pointer"
                      />
                      <input
                        value={theme.primaryColor}
                        onChange={e => updateTheme({ primaryColor: e.target.value })}
                        className="input-base py-2 font-mono text-[12px]"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="panel-label">Custom Global CSS</label>
                    <textarea
                      value={project?.settings?.globalStyles ?? ''}
                      onChange={e => updateProjectSettings({ globalStyles: e.target.value })}
                      placeholder="/* Additional site-wide CSS rules */"
                      rows={3}
                      className="input-base py-2 mt-1 font-mono text-[11.5px] resize-y"
                    />
                  </div>
                </div>
                <div className="flex gap-2.5 mt-6">
                  <button onClick={() => { handleSave(); setShowSettings(false); }} className="btn-primary flex-1 justify-center py-2.5 rounded-xl">
                    Save Settings
                  </button>
                  <button onClick={onBackToDashboard} className="btn-secondary justify-center py-2.5 px-4 text-[12.5px] rounded-xl">
                    ← Dashboard
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* 1-Click Live Publish Modal */}
          {publishedUrl && (
            <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center z-50 p-4">
              <div className="bg-white border border-slate-200 rounded-2xl p-6 w-full max-w-md animate-slide-up shadow-2xl">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center border border-emerald-200">
                      <Globe size={19} />
                    </div>
                    <div>
                      <h2 className="text-[16px] font-bold text-slate-900">Your Website is Live!</h2>
                      <p className="text-[12px] text-slate-500">Published and ready to share</p>
                    </div>
                  </div>
                  <button onClick={() => { setPublishedUrl(null); setSlugError(null); }} className="btn-ghost p-1 text-slate-400 hover:text-slate-800">
                    <X size={15} />
                  </button>
                </div>

                {!isDemoSession(token) && (
                  <div className="mb-3">
                    <label className="panel-label block mb-1">Custom URL Slug</label>
                    <div className="flex items-center gap-1.5">
                      <span className="text-[11.5px] text-slate-400 font-mono shrink-0">/live/</span>
                      <input
                        type="text"
                        value={slugDraft}
                        onChange={e => setSlugDraft(e.target.value.toLowerCase().replace(/[^a-z0-9-_]/g, '-'))}
                        placeholder="my-awesome-site"
                        aria-label="Custom publish slug"
                        className="input-base py-1.5 text-[12px] font-mono flex-1"
                      />
                      <button
                        type="button"
                        disabled={!slugDraft.trim() || isPublishing}
                        onClick={() => handlePublish(slugDraft.trim())}
                        className="btn-secondary text-[11.5px] py-1.5 px-2.5 shrink-0 font-semibold"
                      >
                        Apply Slug
                      </button>
                    </div>
                    {slugError && (
                      <p className="text-[11px] text-red-600 mt-1 font-medium">{slugError}</p>
                    )}
                  </div>
                )}

                <div className="bg-slate-50 border border-slate-200 rounded-xl p-2.5 mb-5 flex items-center gap-2">
                  <input
                    type="text"
                    readOnly
                    value={publishedUrl}
                    className="bg-transparent text-[12px] text-slate-700 flex-1 outline-none font-mono select-all truncate px-1"
                  />
                  <button
                    onClick={() => {
                      navigator.clipboard.writeText(publishedUrl);
                      setCopied(true);
                      toast.success('Live URL copied to clipboard');
                      setTimeout(() => setCopied(false), 2000);
                    }}
                    className="btn-secondary text-[11.5px] py-1.5 px-2.5 flex items-center gap-1 shrink-0"
                  >
                    {copied ? <Check size={12} className="text-emerald-600" /> : <Copy size={12} />}
                    <span>{copied ? 'Copied!' : 'Copy'}</span>
                  </button>
                </div>

                <div className="flex gap-2.5">
                  <a
                    href={publishedUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex-1 justify-center py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-[13px] flex items-center gap-2 font-semibold shadow-sm text-white no-underline transition-colors"
                  >
                    <ExternalLink size={14} /> Open Live Site
                  </a>
                  <button
                    onClick={() => setPublishedUrl(null)}
                    className="btn-secondary py-2.5 px-4 rounded-xl text-[13px]"
                  >
                    Done
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </EditorDndProvider>
  );
}
