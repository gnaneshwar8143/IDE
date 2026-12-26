import React, { useState, useRef, useEffect } from 'react';
import {
  Monitor, Tablet, Smartphone, Undo2, Redo2, Save, Eye,
  Download, Settings, Zap, Circle, CheckCircle2,
  Code2, FileDown, ChevronDown, Globe, ArrowLeft, Grid,
  ZoomIn, ZoomOut, PanelLeft, SlidersHorizontal,
} from 'lucide-react';
import { useEditorStore } from '../../../store/editorStore';
import type { Breakpoint } from '../../../types';

interface ToolbarProps {
  onBackToDashboard?: () => void;
  onSave: () => void;
  onPreview: () => void;
  onExport: () => void;
  onExportReact: () => void;
  onPublish: () => void;
  isPublishing?: boolean;
  onSettings: () => void;
  onToggleLeftPanel?: () => void;
  onToggleRightPanel?: () => void;
}

const BREAKPOINTS: { key: Breakpoint; icon: React.ReactNode; label: string; width: string }[] = [
  { key: 'desktop', icon: <Monitor size={14} />, label: 'Desktop', width: '100%' },
  { key: 'tablet',  icon: <Tablet size={14} />,  label: 'Tablet',  width: '768px' },
  { key: 'mobile',  icon: <Smartphone size={14} />, label: 'Mobile', width: '390px' },
];

export function Toolbar({
  onBackToDashboard,
  onSave,
  onPreview,
  onExport,
  onExportReact,
  onPublish,
  isPublishing,
  onSettings,
  onToggleLeftPanel,
  onToggleRightPanel,
}: ToolbarProps) {
  const {
    project, isDirty, isSaving, previewMode, showGrid, zoom = 1,
    canUndo, canRedo, undo, redo, setPreviewMode, toggleGrid, setZoom, updateProjectName,
  } = useEditorStore();

  const [editingName, setEditingName] = useState(false);
  const [nameVal, setNameVal] = useState('');
  const [showExportMenu, setShowExportMenu] = useState(false);
  const nameRef = useRef<HTMLInputElement>(null);
  const exportMenuRef = useRef<HTMLDivElement>(null);

  const startEditName = () => {
    setNameVal(project?.name ?? '');
    setEditingName(true);
    setTimeout(() => nameRef.current?.select(), 50);
  };

  const commitName = () => {
    if (nameVal.trim()) updateProjectName(nameVal.trim());
    setEditingName(false);
  };

  // Close export menu on outside click
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (exportMenuRef.current && !exportMenuRef.current.contains(e.target as Node)) {
        setShowExportMenu(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  return (
    <header className="flex items-center justify-between h-[var(--toolbar-h)] px-2 sm:px-4 border-b border-slate-200/90 bg-white shrink-0 z-50 gap-1.5 sm:gap-2">
      {/* Left: Back, Brand, Project name & Save status */}
      <div className="flex items-center gap-1 sm:gap-2.5 min-w-0 flex-1 md:flex-initial">
        {onToggleLeftPanel && (
          <button
            onClick={onToggleLeftPanel}
            className="lg:hidden btn-ghost p-1 sm:p-1.5 text-slate-600 shrink-0"
            title="Toggle components sidebar"
          >
            <PanelLeft size={16} />
          </button>
        )}

        {onBackToDashboard && (
          <button
            onClick={onBackToDashboard}
            className="btn-ghost p-1 sm:p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-lg shrink-0"
            title="Back to Dashboard"
          >
            <ArrowLeft size={15} />
          </button>
        )}

        <div className="hidden sm:flex items-center gap-2 shrink-0">
          <div className="w-7 h-7 bg-gradient-to-br from-indigo-600 to-violet-600 rounded-lg flex items-center justify-center shadow-xs">
            <Zap size={13} className="text-white" />
          </div>
        </div>

        <div className="hidden sm:block w-px h-5 bg-slate-200 shrink-0" />

        {/* Project name inline edit */}
        {editingName ? (
          <input
            ref={nameRef}
            value={nameVal}
            onChange={e => setNameVal(e.target.value)}
            onBlur={commitName}
            onKeyDown={e => { if (e.key === 'Enter') commitName(); if (e.key === 'Escape') setEditingName(false); }}
            className="bg-slate-50 border border-indigo-500 rounded-lg px-2 py-1 text-[13px] font-semibold text-slate-900 outline-none w-28 sm:w-48 ring-2 ring-indigo-500/20"
            autoFocus
          />
        ) : (
          <button
            onClick={startEditName}
            className="text-[12.5px] sm:text-[13px] font-semibold text-slate-800 hover:text-indigo-600 hover:bg-slate-100/80 px-1.5 sm:px-2 py-1 rounded-lg transition-colors truncate min-w-[70px] max-w-[130px] sm:max-w-[180px] text-left"
            title="Click to rename project"
          >
            {project?.name ?? 'Untitled Project'}
          </button>
        )}

        {/* Save status pill */}
        <div className="hidden md:flex items-center ml-0.5">
          {isSaving ? (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-600 text-[11px] font-medium border border-indigo-100">
              <div className="w-2.5 h-2.5 border-2 border-indigo-200 border-t-indigo-600 rounded-full animate-spin" />
              Saving…
            </span>
          ) : isDirty ? (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-700 text-[11px] font-medium border border-amber-200/80">
              <Circle size={6} className="fill-amber-500 text-amber-500" /> Unsaved
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[11px] font-medium border border-emerald-200/80">
              <CheckCircle2 size={11} /> Saved
            </span>
          )}
        </div>
      </div>

      {/* Center: Breakpoint Switcher + Zoom */}
      <div className="hidden md:flex items-center gap-2">
        <div className="flex items-center gap-0.5 bg-slate-100 rounded-xl p-1 border border-slate-200/80">
          {BREAKPOINTS.map(bp => (
            <button
              key={bp.key}
              onClick={() => setPreviewMode(bp.key)}
              title={`${bp.label} (${bp.width})`}
              className={[
                'flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[12px] font-medium transition-all cursor-pointer',
                previewMode === bp.key
                  ? 'bg-white text-indigo-600 shadow-xs border border-slate-200/60 font-semibold'
                  : 'text-slate-500 hover:text-slate-900',
              ].join(' ')}
            >
              {bp.icon}
              <span className="hidden xl:inline">{bp.label}</span>
            </button>
          ))}
        </div>

        {/* Zoom Controls */}
        <div className="hidden lg:flex items-center gap-0.5 bg-slate-100 rounded-xl p-1 border border-slate-200/80">
          <button
            onClick={() => setZoom(zoom - 0.1)}
            disabled={zoom <= 0.5}
            title="Zoom out"
            className="p-1 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-white disabled:opacity-35 transition-all cursor-pointer"
          >
            <ZoomOut size={13} />
          </button>
          <button
            onClick={() => setZoom(1)}
            title="Reset zoom to 100%"
            className="px-2 py-0.5 text-[11.5px] font-semibold text-slate-700 hover:text-indigo-600 min-w-[44px] text-center tabular-nums cursor-pointer"
          >
            {Math.round(zoom * 100)}%
          </button>
          <button
            onClick={() => setZoom(zoom + 0.1)}
            disabled={zoom >= 1.5}
            title="Zoom in"
            className="p-1 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-white disabled:opacity-35 transition-all cursor-pointer"
          >
            <ZoomIn size={13} />
          </button>
        </div>
      </div>

      {/* Right: Undo/Redo, Grid, Save, Settings, Preview, Publish, Export */}
      <div className="flex items-center gap-0.5 sm:gap-1.5 shrink-0">
        <div className="hidden sm:flex items-center gap-0.5">
          <button
            onClick={undo}
            disabled={!canUndo()}
            title="Undo (Ctrl+Z)"
            className="btn-ghost p-1.5 disabled:opacity-30 disabled:cursor-not-allowed"
          >
            <Undo2 size={15} />
          </button>
          <button
            onClick={redo}
            disabled={!canRedo()}
            title="Redo (Ctrl+Y)"
            className="btn-ghost p-1.5 disabled:opacity-30 disabled:cursor-not-allowed"
          >
            <Redo2 size={15} />
          </button>
        </div>

        <button
          onClick={toggleGrid}
          title="Toggle canvas grid overlay"
          className={`hidden sm:inline-flex btn-ghost p-1.5 ${showGrid ? 'bg-indigo-50 text-indigo-600' : ''}`}
        >
          <Grid size={15} />
        </button>

        <button onClick={onSave} className="btn-ghost p-1 sm:p-1.5" title="Save (Ctrl+S)">
          <Save size={15} />
        </button>
        <button onClick={onSettings} className="hidden sm:inline-flex btn-ghost p-1.5" title="Project Settings">
          <Settings size={15} />
        </button>

        <div className="hidden sm:block w-px h-5 bg-slate-200 mx-0.5" />

        <button onClick={onPreview} className="btn-secondary text-[12px] py-1 px-2 sm:py-1.5 sm:px-3 rounded-lg" title="Preview">
          <Eye size={14} /> <span className="hidden sm:inline">Preview</span>
        </button>

        {/* 1-Click Live Publish */}
        <button
          onClick={onPublish}
          disabled={isPublishing}
          className="inline-flex items-center gap-1.5 text-[12px] font-semibold py-1 px-2 sm:py-1.5 sm:px-3.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs transition-all cursor-pointer disabled:opacity-50"
          title="Publish live to the web"
        >
          {isPublishing ? (
            <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
          ) : (
            <Globe size={13} />
          )}
          <span className="hidden sm:inline">{isPublishing ? 'Publishing…' : 'Publish'}</span>
        </button>

        {/* Export dropdown */}
        <div ref={exportMenuRef} className="relative">
          <div className="flex items-stretch">
            <button
              onClick={onExport}
              className="btn-primary text-[12px] py-1 px-2 sm:py-1.5 sm:px-3 rounded-l-lg rounded-r-none border-r border-indigo-500/40"
              title="Download HTML zip"
            >
              <Download size={13} /> <span className="hidden sm:inline">Export</span>
            </button>
            <button
              onClick={() => setShowExportMenu(v => !v)}
              className="btn-primary text-[12px] py-1 px-1 sm:py-1.5 sm:px-1.5 rounded-r-lg rounded-l-none"
              title="More export options"
            >
              <ChevronDown size={13} />
            </button>
          </div>

          {showExportMenu && (
            <div className="absolute right-0 top-full mt-1.5 w-56 bg-white border border-slate-200 rounded-xl shadow-xl z-[200] overflow-hidden py-1 animate-fade-in">
              <button
                onClick={() => { onExport(); setShowExportMenu(false); }}
                className="w-full flex items-center gap-3 px-4 py-2.5 text-[12.5px] text-slate-700 hover:bg-slate-50 hover:text-indigo-600 transition-colors"
              >
                <FileDown size={15} className="text-indigo-600 shrink-0" />
                <div className="text-left">
                  <p className="font-semibold leading-tight">HTML + CSS (.zip)</p>
                  <p className="text-[11px] text-slate-400 leading-tight mt-0.5">Static site, ready to deploy</p>
                </div>
              </button>
              <div className="border-t border-slate-100 my-0.5" />
              <button
                onClick={() => { onExportReact(); setShowExportMenu(false); }}
                className="w-full flex items-center gap-3 px-4 py-2.5 text-[12.5px] text-slate-700 hover:bg-slate-50 hover:text-indigo-600 transition-colors"
              >
                <Code2 size={15} className="text-violet-600 shrink-0" />
                <div className="text-left">
                  <p className="font-semibold leading-tight">React Component (.tsx)</p>
                  <p className="text-[11px] text-slate-400 leading-tight mt-0.5">Vite + React project</p>
                </div>
              </button>
            </div>
          )}
        </div>

        {onToggleRightPanel && (
          <button
            onClick={onToggleRightPanel}
            className="lg:hidden btn-ghost p-1.5 text-slate-600"
            title="Toggle inspector panel"
          >
            <SlidersHorizontal size={16} />
          </button>
        )}
      </div>
    </header>
  );
}
