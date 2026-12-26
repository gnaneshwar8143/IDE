import React, { useState, useEffect } from 'react';
import {
  Plus, Search, MoreHorizontal, Pencil, Copy, Trash2, Calendar,
  ExternalLink, Zap, LogOut, User, Globe, LayoutDashboard,
  FolderKanban, Sparkles, Settings, Menu, X, ArrowRight,
  Layers, Clock, ShieldCheck, Inbox, RefreshCw,
} from 'lucide-react';
import { useAuthStore } from '../../store/authStore';
import { useEditorStore } from '../../store/editorStore';
import { toast } from '../../store/toastStore';
import { projectsApi, formsApi } from '../../api';
import {
  isDemoSession, loadDemoProjects, upsertDemoProject, deleteDemoProject,
} from '../../utils/demoStorage';
import { TEMPLATES, type TemplateDefinition } from '../../templates';
import type { Project, Page, FormSubmission } from '../../types';
import { DEFAULT_THEME } from '../../types';
import { v4 as uuid } from 'uuid';

type DashTab = 'dashboard' | 'projects' | 'templates' | 'leads' | 'settings';

// ─── Create empty project ─────────────────────────────────────────────────────
function createEmptyProject(name: string, userId: string, initialPages?: Page[]): Project {
  const pageId = uuid();
  return {
    _id: uuid(),
    name,
    description: '',
    pages: initialPages && initialPages.length > 0 ? initialPages : [{
      id: pageId,
      name: 'Home',
      slug: 'home',
      sections: [],
      meta: { title: name, description: '', keywords: '' },
    }],
    settings: { fonts: ['Inter'], globalStyles: '', primaryColor: '#4f46e5' },
    theme: DEFAULT_THEME,
    userId,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    version: 1,
  };
}

// ─── Project Card ─────────────────────────────────────────────────────────────
function ProjectCard({
  project, onOpen, onRename, onDuplicate, onDelete,
}: {
  project: Project;
  onOpen: (p: Project) => void;
  onRename: (p: Project) => void;
  onDuplicate: (p: Project) => void;
  onDelete: (p: Project) => void;
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const pageCount = project.pageCount ?? project.pages?.length ?? 1;
  const sectionCount =
    project.sectionCount ??
    project.pages?.reduce((sum, pg) => sum + (pg.sections?.length ?? 0), 0) ??
    0;

  return (
    <div className="group relative bg-white border border-slate-200/90 rounded-2xl overflow-hidden hover:border-indigo-300 hover:shadow-xl hover:shadow-indigo-950/5 hover:-translate-y-0.5 transition-all duration-200">
      {/* Thumbnail preview */}
      <div
        className="h-44 bg-gradient-to-br from-slate-50 via-slate-100/70 to-indigo-50/40 p-4 flex flex-col justify-between cursor-pointer relative overflow-hidden border-b border-slate-100"
        onClick={() => onOpen(project)}
      >
        {/* Status pill */}
        <div className="flex items-center justify-between relative z-10">
          {project.isPublished ? (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 shadow-xs">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              Live
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-white/90 text-slate-600 border border-slate-200/80 shadow-xs">
              Draft
            </span>
          )}
          <span className="text-[10.5px] font-medium text-slate-400 bg-white/80 px-2 py-0.5 rounded-md border border-slate-200/60">
            v{project.version ?? 1}
          </span>
        </div>

        {/* Mini wireframe website preview */}
        <div className="mx-auto w-full max-w-[220px] bg-white rounded-lg border border-slate-200/90 shadow-sm p-2.5 mt-2 group-hover:scale-[1.03] transition-transform duration-300">
          <div className="flex items-center justify-between mb-2 pb-1.5 border-b border-slate-100">
            <div className="flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-slate-300" />
              <span className="w-1.5 h-1.5 rounded-full bg-slate-300" />
              <span className="w-1.5 h-1.5 rounded-full bg-slate-300" />
            </div>
            <div className="h-1.5 w-16 rounded-full bg-slate-100" />
          </div>
          <div className="space-y-1.5">
            <div className="h-6 rounded bg-gradient-to-r from-indigo-50 to-violet-50 border border-indigo-100/70 flex items-center px-2">
              <div className="h-1.5 w-14 rounded-full bg-indigo-400/60" />
            </div>
            <div className="grid grid-cols-3 gap-1">
              <div className="h-5 rounded bg-slate-100" />
              <div className="h-5 rounded bg-slate-100" />
              <div className="h-5 rounded bg-slate-100" />
            </div>
          </div>
        </div>

        {/* Hover overlay */}
        <div className="absolute inset-0 bg-indigo-950/0 group-hover:bg-indigo-950/10 transition-all flex items-center justify-center z-20">
          <span className="opacity-0 group-hover:opacity-100 bg-indigo-600 text-white text-[12px] font-semibold px-4 py-2 rounded-full shadow-lg flex items-center gap-1.5 transition-all translate-y-2 group-hover:translate-y-0">
            <ExternalLink size={12} /> Open in Editor
          </span>
        </div>
      </div>

      {/* Info footer */}
      <div className="px-4 py-3.5 bg-white">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <h3
              onClick={() => onOpen(project)}
              className="text-[13.5px] font-semibold text-slate-900 truncate cursor-pointer hover:text-indigo-600 transition-colors"
            >
              {project.name}
            </h3>
            <div className="flex items-center gap-2 mt-1 text-[11.5px] text-slate-500">
              <span className="inline-flex items-center gap-1">
                <Calendar size={11} className="text-slate-400 shrink-0" />
                {new Date(project.updatedAt).toLocaleDateString()}
              </span>
              <span className="text-slate-300">·</span>
              <span>{pageCount} page{pageCount !== 1 ? 's' : ''}</span>
              {sectionCount > 0 && (
                <>
                  <span className="text-slate-300">·</span>
                  <span>{sectionCount} sec</span>
                </>
              )}
            </div>
          </div>

          {/* Context menu */}
          <div className="relative shrink-0">
            <button
              onClick={() => setMenuOpen(!menuOpen)}
              className="btn-ghost p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg"
              aria-label="Project options"
            >
              <MoreHorizontal size={15} />
            </button>
            {menuOpen && (
              <div className="absolute right-0 bottom-full mb-1 w-44 bg-white border border-slate-200 rounded-xl shadow-xl z-50 py-1.5 animate-fade-in">
                {[
                  { icon: <ExternalLink size={13} />, label: 'Open Editor', action: () => onOpen(project) },
                  ...(project.isPublished && project.publishedSlug ? [{
                    icon: <Globe size={13} className="text-emerald-600" />,
                    label: 'Visit Live Site',
                    action: () => window.open(`http://localhost:5000/live/${project.publishedSlug}`, '_blank'),
                  }] : []),
                  { icon: <Pencil size={13} />, label: 'Rename', action: () => onRename(project) },
                  { icon: <Copy size={13} />, label: 'Duplicate', action: () => onDuplicate(project) },
                  { icon: <Trash2 size={13} />, label: 'Delete', action: () => onDelete(project), danger: true },
                ].map(item => (
                  <button
                    key={item.label}
                    onClick={() => { item.action(); setMenuOpen(false); }}
                    className={`w-full flex items-center gap-2.5 px-3.5 py-2 text-[12.5px] font-medium transition-colors ${
                      item.danger ? 'text-red-600 hover:bg-red-50' : 'text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {item.icon} {item.label}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {menuOpen && <div className="fixed inset-0 z-40" onClick={() => setMenuOpen(false)} />}
    </div>
  );
}

// ─── Template Discovery Card ──────────────────────────────────────────────────
function TemplateCard({
  tpl,
  onUse,
  creating,
}: {
  tpl: TemplateDefinition;
  onUse: (tpl: TemplateDefinition) => void;
  creating: boolean;
}) {
  return (
    <div className="group bg-white border border-slate-200/90 rounded-2xl overflow-hidden hover:border-indigo-300 hover:shadow-xl hover:shadow-indigo-950/5 hover:-translate-y-0.5 transition-all duration-200 flex flex-col">
      <div className="relative h-40 overflow-hidden bg-slate-100">
        <img
          src={tpl.thumbnail}
          alt={tpl.name}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/60 via-slate-950/10 to-transparent" />
        <span className="absolute top-3 left-3 text-[11px] font-semibold bg-white/95 backdrop-blur-sm text-indigo-700 px-2.5 py-0.5 rounded-full shadow-sm">
          {tpl.category}
        </span>
      </div>
      <div className="p-4 flex flex-col flex-1 justify-between">
        <div>
          <h3 className="text-[14px] font-semibold text-slate-900 mb-1">{tpl.name}</h3>
          <p className="text-[12px] text-slate-500 leading-relaxed mb-4 line-clamp-2">{tpl.description}</p>
        </div>
        <button
          onClick={() => onUse(tpl)}
          disabled={creating}
          className="btn-secondary w-full justify-center py-2 text-[12.5px] font-semibold group-hover:bg-indigo-600 group-hover:text-white group-hover:border-indigo-600 transition-all"
        >
          <Sparkles size={13} /> Use Template
        </button>
      </div>
    </div>
  );
}

// ─── Dashboard Sidebar (module scope for stable React reconciliation) ─────────
function DashboardSidebar({
  activeTab,
  navItems,
  user,
  onCreate,
  onSelectTab,
  onLogout,
}: {
  activeTab: DashTab;
  navItems: { key: DashTab; label: string; icon: React.ReactNode; badge?: number }[];
  user: { name?: string; email?: string } | null;
  onCreate: () => void;
  onSelectTab: (tab: DashTab) => void;
  onLogout: () => void;
}) {
  return (
    <div className="flex flex-col h-full bg-white border-r border-slate-200/90 w-60 shrink-0">
      {/* Brand */}
      <div className="h-14 px-5 flex items-center gap-2.5 border-b border-slate-100 shrink-0">
        <div className="w-8 h-8 bg-gradient-to-br from-indigo-600 to-violet-600 rounded-xl flex items-center justify-center shadow-sm shadow-indigo-500/25">
          <Zap size={16} className="text-white" />
        </div>
        <div>
          <span className="font-bold text-[14.5px] text-slate-900 tracking-tight block leading-tight">WebCraft</span>
          <span className="text-[10.5px] text-slate-400 font-medium block leading-none">Studio</span>
        </div>
      </div>

      {/* Primary CTA */}
      <div className="p-4 pb-2">
        <button
          onClick={onCreate}
          className="btn-primary w-full justify-center py-2.5 text-[13px] rounded-xl font-semibold shadow-sm"
        >
          <Plus size={15} /> Create Website
        </button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-3 py-2 flex flex-col gap-1 overflow-y-auto">
        <p className="px-3 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400">Workspace</p>
        {navItems.map(item => (
          <button
            key={item.key}
            onClick={() => onSelectTab(item.key)}
            className={`sidebar-item justify-between ${activeTab === item.key ? 'active' : ''}`}
          >
            <span className="flex items-center gap-2.5">
              {item.icon}
              <span>{item.label}</span>
            </span>
            {item.badge !== undefined && (
              <span className={`text-[10.5px] px-1.5 py-0.5 rounded-md font-semibold ${
                activeTab === item.key ? 'bg-indigo-100 text-indigo-700' : 'bg-slate-100 text-slate-500'
              }`}>
                {item.badge}
              </span>
            )}
          </button>
        ))}
      </nav>

      {/* Account Footer */}
      <div className="p-3 border-t border-slate-100 bg-slate-50/60">
        <div className="flex items-center gap-2.5 px-2 py-2 rounded-xl bg-white border border-slate-200/80 mb-2">
          <div className="w-8 h-8 bg-indigo-100 text-indigo-700 rounded-lg flex items-center justify-center shrink-0 font-bold text-[12px]">
            {user?.name?.charAt(0).toUpperCase() ?? <User size={14} />}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-[12.5px] font-semibold text-slate-900 truncate">{user?.name || 'Designer'}</p>
            <p className="text-[10.5px] text-slate-500 truncate">{user?.email || 'Workspace'}</p>
          </div>
        </div>
        <button
          onClick={onLogout}
          className="w-full flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg text-[12px] font-medium text-slate-500 hover:text-red-600 hover:bg-red-50 transition-colors"
        >
          <LogOut size={13} /> Sign Out
        </button>
      </div>
    </div>
  );
}

// ─── Main Dashboard ───────────────────────────────────────────────────────────
interface DashboardProps {
  onOpenEditor: (project: Project) => void;
}

export function Dashboard({ onOpenEditor }: DashboardProps) {
  const { user, token, logout } = useAuthStore();
  const { setProject } = useEditorStore();
  const [activeTab, setActiveTab] = useState<DashTab>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [projects, setProjects] = useState<Project[]>([]);
  const [leads, setLeads] = useState<FormSubmission[]>([]);
  const [loadingLeads, setLoadingLeads] = useState(false);
  const [search, setSearch] = useState('');
  const [templateCategory, setTemplateCategory] = useState<string>('All');
  const [isLoading, setIsLoading] = useState(true);

  const [creating, setCreating] = useState(false);
  const [creatingFromTemplate, setCreatingFromTemplate] = useState(false);
  const [newName, setNewName] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<Project | null>(null);
  const [renameTarget, setRenameTarget] = useState<Project | null>(null);
  const [renameVal, setRenameVal] = useState('');

  // Load projects & form leads
  useEffect(() => {
    const load = async () => {
      setIsLoading(true);
      if (isDemoSession(token)) {
        setProjects(loadDemoProjects());
        setLeads([]);
        setIsLoading(false);
        return;
      }
      try {
        const [projRes, formsRes] = await Promise.allSettled([
          projectsApi.list(),
          formsApi.list(),
        ]);
        if (projRes.status === 'fulfilled') {
          setProjects(projRes.value.data.data ?? []);
        } else {
          setProjects(loadDemoProjects());
        }
        if (formsRes.status === 'fulfilled') {
          setLeads(formsRes.value.data.data ?? []);
        }
      } catch {
        setProjects(loadDemoProjects());
      } finally {
        setIsLoading(false);
      }
    };
    load();
  }, [token]);

  const refreshLeads = async () => {
    if (isDemoSession(token)) return;
    setLoadingLeads(true);
    try {
      const res = await formsApi.list();
      setLeads(res.data.data ?? []);
    } catch {
      toast.error('Failed to refresh leads');
    } finally {
      setLoadingLeads(false);
    }
  };

  const handleDeleteLead = async (id: string) => {
    setLeads(prev => prev.filter(l => l._id !== id));
    try {
      await formsApi.delete(id);
      toast.info('Submission deleted');
    } catch {
      toast.error('Could not delete submission');
    }
  };

  const openProject = async (p: Project) => {
    if (!isDemoSession(token) && (!p.pages || p.pages.length === 0)) {
      try {
        const res = await projectsApi.get(p._id);
        if (res.data.data) {
          const fullProject = res.data.data;
          if (!fullProject.pages || fullProject.pages.length === 0) {
            fullProject.pages = createEmptyProject(fullProject.name, fullProject.userId).pages;
          }
          setProject(fullProject);
          onOpenEditor(fullProject);
          return;
        }
      } catch {
        // Fallback to local object
      }
    }
    const safeProject = {
      ...p,
      pages: p.pages && p.pages.length > 0 ? p.pages : createEmptyProject(p.name, p.userId).pages,
    };
    if (isDemoSession(token)) {
      upsertDemoProject(safeProject);
    }
    setProject(safeProject);
    onOpenEditor(safeProject);
  };

  const createProject = async () => {
    if (!newName.trim()) return;
    const p = createEmptyProject(newName.trim(), user?._id ?? 'demo');
    if (isDemoSession(token)) {
      upsertDemoProject(p);
      setProjects(prev => [p, ...prev]);
      await openProject(p);
    } else {
      try {
        const res = await projectsApi.create(newName.trim());
        const created = res.data.data!;
        setProjects(prev => [created, ...prev]);
        await openProject(created);
      } catch {
        upsertDemoProject(p);
        setProjects(prev => [p, ...prev]);
        await openProject(p);
      }
    }
    setCreating(false);
    setNewName('');
  };

  const createFromTemplate = async (tpl: TemplateDefinition) => {
    setCreatingFromTemplate(true);
    const tplPages = tpl.build();
    const localProj = createEmptyProject(tpl.name, user?._id ?? 'demo', tplPages);
    try {
      if (!isDemoSession(token)) {
        const res = await projectsApi.create(tpl.name, tpl.description);
        const created = res.data.data!;
        const updatedRes = await projectsApi.update(created._id, { pages: tplPages });
        const finalProj = updatedRes.data.data ?? { ...created, pages: tplPages };
        setProjects(prev => [finalProj, ...prev]);
        await openProject(finalProj);
      } else {
        upsertDemoProject(localProj);
        setProjects(prev => [localProj, ...prev]);
        await openProject(localProj);
      }
    } catch {
      upsertDemoProject(localProj);
      setProjects(prev => [localProj, ...prev]);
      await openProject(localProj);
    } finally {
      setCreatingFromTemplate(false);
    }
  };

  const handleDuplicate = async (p: Project) => {
    if (!isDemoSession(token)) {
      try {
        const dupRes = await projectsApi.duplicate(p._id);
        if (dupRes.data.data) {
          setProjects(prev => [dupRes.data.data!, ...prev]);
          toast.success(`Duplicated "${p.name}"`);
          return;
        }
      } catch { /* fallback below */ }
    }
    const clone: Project = {
      ...JSON.parse(JSON.stringify(p)),
      _id: uuid(),
      name: `${p.name} (Copy)`,
      isPublished: false,
      publishedSlug: undefined,
      updatedAt: new Date().toISOString(),
    };
    upsertDemoProject(clone);
    setProjects(prev => [clone, ...prev]);
    toast.success(`Duplicated "${p.name}"`);
  };

  const handleDelete = (p: Project) => {
    setProjects(prev => prev.filter(pr => pr._id !== p._id));
    if (isDemoSession(token)) {
      deleteDemoProject(p._id);
    } else {
      projectsApi.delete(p._id).catch(() => {});
    }
    setDeleteTarget(null);
    toast.info(`Deleted "${p.name}"`);
  };

  const handleRename = (p: Project) => {
    if (!renameVal.trim()) return;
    const updated = { ...p, name: renameVal.trim(), updatedAt: new Date().toISOString() };
    setProjects(prev => prev.map(pr => pr._id === p._id ? updated : pr));
    if (isDemoSession(token)) {
      upsertDemoProject(updated);
    } else {
      projectsApi.update(p._id, { name: renameVal.trim() }).catch(() => {});
    }
    setRenameTarget(null);
    toast.success(`Renamed to "${updated.name}"`);
  };

  const filteredProjects = projects.filter(p => p.name.toLowerCase().includes(search.toLowerCase()));
  const categories = ['All', ...Array.from(new Set(TEMPLATES.map(t => t.category)))];
  const filteredTemplates = TEMPLATES.filter(t => {
    const matchesCat = templateCategory === 'All' || t.category === templateCategory;
    const matchesSearch = !search || t.name.toLowerCase().includes(search.toLowerCase()) || t.description.toLowerCase().includes(search.toLowerCase());
    return matchesCat && matchesSearch;
  });

  const publishedCount = projects.filter(p => p.isPublished).length;
  const isDemoMode = !token || token === 'demo-token';

  const navItems: { key: DashTab; label: string; icon: React.ReactNode; badge?: number }[] = [
    { key: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard size={16} /> },
    { key: 'projects', label: 'My Projects', icon: <FolderKanban size={16} />, badge: projects.length },
    { key: 'templates', label: 'Templates', icon: <Sparkles size={16} />, badge: TEMPLATES.length },
    { key: 'leads', label: 'Leads Inbox', icon: <Inbox size={16} />, badge: leads.length > 0 ? leads.length : undefined },
    { key: 'settings', label: 'Settings', icon: <Settings size={16} /> },
  ];

  return (
    <div className="h-screen bg-slate-50 flex overflow-hidden">
      {/* Desktop Sidebar */}
      <div className="hidden md:flex h-full">
        <DashboardSidebar
          activeTab={activeTab}
          navItems={navItems}
          user={user}
          onCreate={() => { setCreating(true); setMobileMenuOpen(false); }}
          onSelectTab={(key) => { setActiveTab(key); setMobileMenuOpen(false); }}
          onLogout={logout}
        />
      </div>

      {/* Mobile Sidebar Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex">
          <div className="relative z-10 h-full">
            <DashboardSidebar
              activeTab={activeTab}
              navItems={navItems}
              user={user}
              onCreate={() => { setCreating(true); setMobileMenuOpen(false); }}
              onSelectTab={(key) => { setActiveTab(key); setMobileMenuOpen(false); }}
              onLogout={logout}
            />
          </div>
          <div className="flex-1 bg-slate-900/40 backdrop-blur-xs" onClick={() => setMobileMenuOpen(false)} />
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Top Header */}
        <header className="h-14 bg-white/95 backdrop-blur-sm border-b border-slate-200/90 px-4 sm:px-8 flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3 flex-1 min-w-0">
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="md:hidden btn-ghost p-2 text-slate-600"
              aria-label="Open menu"
            >
              <Menu size={18} />
            </button>
            <div className="relative max-w-md w-full">
              <Search size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder={activeTab === 'templates' ? 'Search templates…' : 'Search projects or templates…'}
                className="input-base pl-9 py-1.5 bg-slate-50/70 border-slate-200 rounded-xl text-[13px]"
              />
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <span className={`hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium border ${
              isDemoMode
                ? 'bg-amber-50 text-amber-700 border-amber-200'
                : 'bg-emerald-50 text-emerald-700 border-emerald-200'
            }`}>
              <span className={`w-1.5 h-1.5 rounded-full ${isDemoMode ? 'bg-amber-500' : 'bg-emerald-500'}`} />
              {isDemoMode ? 'Local Demo Mode' : 'Cloud Sync Active'}
            </span>
            <button
              onClick={() => setCreating(true)}
              className="btn-primary py-2 px-3.5 rounded-xl text-[12.5px] font-semibold"
            >
              <Plus size={14} /> <span className="hidden sm:inline">Create Website</span><span className="sm:hidden">New</span>
            </button>
          </div>
        </header>

        {/* Scrollable Body */}
        <main className="flex-1 overflow-y-auto scrollbar-thin">
          <div className="max-w-7xl mx-auto px-4 sm:px-8 py-8">

            {/* ── OVERVIEW TAB ─────────────────────────────────────────── */}
            {activeTab === 'dashboard' && (
              <div className="space-y-10">
                {/* Welcome Banner */}
                <section className="relative rounded-2xl bg-gradient-to-r from-indigo-600 via-indigo-600 to-violet-600 p-6 sm:p-8 text-white overflow-hidden shadow-lg shadow-indigo-600/15">
                  <div
                    className="absolute inset-0 opacity-15 pointer-events-none"
                    style={{
                      backgroundImage: 'radial-gradient(#ffffff 1px, transparent 1px)',
                      backgroundSize: '20px 20px',
                    }}
                  />
                  <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                    <div>
                      <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/15 text-[11.5px] font-semibold mb-3 backdrop-blur-xs">
                        <Sparkles size={12} /> WebCraft Studio Workspace
                      </div>
                      <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight mb-2">
                        Welcome back, {user?.name?.split(' ')[0] || 'Creator'}
                      </h1>
                      <p className="text-indigo-100 text-[13.5px] sm:text-[14px] max-w-xl leading-relaxed">
                        Start a blank canvas, pick a responsive SaaS or 3D template, customize every breakpoint, and publish live in one click.
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-3 shrink-0">
                      <button
                        onClick={() => setCreating(true)}
                        className="px-5 py-3 rounded-xl bg-white text-indigo-700 hover:bg-indigo-50 font-semibold text-[13.5px] shadow-md transition-all inline-flex items-center gap-2 cursor-pointer"
                      >
                        <Plus size={16} /> Create Website
                      </button>
                      <button
                        onClick={() => setActiveTab('templates')}
                        className="px-4 py-3 rounded-xl bg-white/15 hover:bg-white/25 text-white border border-white/20 font-semibold text-[13.5px] transition-all inline-flex items-center gap-2 cursor-pointer backdrop-blur-xs"
                      >
                        Explore Templates <ArrowRight size={14} />
                      </button>
                    </div>
                  </div>
                </section>

                {/* Live Workspace Metrics */}
                <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                  {[
                    { label: 'Total Websites', value: projects.length, icon: <FolderKanban size={17} className="text-indigo-600" />, bg: 'bg-indigo-50' },
                    { label: 'Published Live', value: publishedCount, icon: <Globe size={17} className="text-emerald-600" />, bg: 'bg-emerald-50' },
                    { label: 'Templates Ready', value: TEMPLATES.length, icon: <Sparkles size={17} className="text-violet-600" />, bg: 'bg-violet-50' },
                    { label: 'Elements & 3D', value: '17 Types', icon: <Layers size={17} className="text-amber-600" />, bg: 'bg-amber-50' },
                  ].map(stat => (
                    <div key={stat.label} className="bg-white border border-slate-200/90 rounded-2xl p-4 flex items-center gap-3.5 shadow-xs">
                      <div className={`w-10 h-10 rounded-xl ${stat.bg} flex items-center justify-center shrink-0`}>
                        {stat.icon}
                      </div>
                      <div>
                        <p className="text-[11.5px] font-medium text-slate-500">{stat.label}</p>
                        <p className="text-lg font-bold text-slate-900 tracking-tight">{stat.value}</p>
                      </div>
                    </div>
                  ))}
                </section>

                {/* Recent Projects */}
                <section>
                  <div className="flex items-center justify-between mb-4">
                    <div>
                      <h2 className="text-lg font-bold text-slate-900 tracking-tight">Recent Projects</h2>
                      <p className="text-[12.5px] text-slate-500">Jump right back into your recent websites</p>
                    </div>
                    {projects.length > 0 && (
                      <button
                        onClick={() => setActiveTab('projects')}
                        className="text-[12.5px] font-semibold text-indigo-600 hover:text-indigo-700 inline-flex items-center gap-1"
                      >
                        View all <ArrowRight size={13} />
                      </button>
                    )}
                  </div>

                  {isLoading ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
                      {Array.from({ length: 4 }).map((_, i) => (
                        <div key={i} className="bg-white border border-slate-200 rounded-2xl h-64 animate-pulse" />
                      ))}
                    </div>
                  ) : filteredProjects.length === 0 ? (
                    <div className="bg-white border border-dashed border-slate-300 rounded-2xl py-14 px-6 text-center">
                      <div className="w-14 h-14 bg-indigo-50 text-indigo-600 rounded-2xl flex items-center justify-center mx-auto mb-4">
                        <Globe size={24} />
                      </div>
                      <h3 className="text-[15px] font-semibold text-slate-900 mb-1.5">
                        {search ? 'No projects match your search' : 'No websites yet'}
                      </h3>
                      <p className="text-[13px] text-slate-500 max-w-sm mx-auto mb-5">
                        {search ? 'Try another search term or pick a template below.' : 'Create a blank canvas or launch instantly with one of our curated templates below.'}
                      </p>
                      {!search && (
                        <button onClick={() => setCreating(true)} className="btn-primary py-2.5 px-5 rounded-xl">
                          <Plus size={14} /> Create Your First Website
                        </button>
                      )}
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
                      <button
                        onClick={() => setCreating(true)}
                        className="min-h-[246px] bg-white/60 border-2 border-dashed border-slate-300 hover:border-indigo-400 hover:bg-indigo-50/30 rounded-2xl flex flex-col items-center justify-center gap-2.5 text-slate-500 hover:text-indigo-600 transition-all group cursor-pointer"
                      >
                        <div className="w-11 h-11 bg-slate-100 group-hover:bg-indigo-100 rounded-xl flex items-center justify-center transition-colors">
                          <Plus size={20} />
                        </div>
                        <span className="text-[13px] font-semibold">Blank Website</span>
                      </button>
                      {filteredProjects.slice(0, 7).map(p => (
                        <ProjectCard
                          key={p._id}
                          project={p}
                          onOpen={openProject}
                          onRename={(proj) => { setRenameTarget(proj); setRenameVal(proj.name); }}
                          onDuplicate={handleDuplicate}
                          onDelete={setDeleteTarget}
                        />
                      ))}
                    </div>
                  )}
                </section>

                {/* Template Discovery */}
                <section>
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
                    <div>
                      <h2 className="text-lg font-bold text-slate-900 tracking-tight">Template Discovery</h2>
                      <p className="text-[12.5px] text-slate-500">Launch faster with production-ready templates</p>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {categories.map(cat => (
                        <button
                          key={cat}
                          onClick={() => setTemplateCategory(cat)}
                          className={`px-3 py-1.5 rounded-full text-[12px] font-medium transition-all cursor-pointer ${
                            templateCategory === cat
                              ? 'bg-indigo-600 text-white shadow-xs'
                              : 'bg-white border border-slate-200 text-slate-600 hover:border-slate-300 hover:text-slate-900'
                          }`}
                        >
                          {cat}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
                    {filteredTemplates.map(tpl => (
                      <TemplateCard
                        key={tpl.id}
                        tpl={tpl}
                        onUse={createFromTemplate}
                        creating={creatingFromTemplate}
                      />
                    ))}
                  </div>
                </section>
              </div>
            )}

            {/* ── MY PROJECTS TAB ──────────────────────────────────────── */}
            {activeTab === 'projects' && (
              <div>
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
                  <div>
                    <h1 className="text-2xl font-bold text-slate-900 tracking-tight">My Projects</h1>
                    <p className="text-[13px] text-slate-500 mt-0.5">
                      {filteredProjects.length} project{filteredProjects.length !== 1 ? 's' : ''} in workspace
                    </p>
                  </div>
                  <button onClick={() => setCreating(true)} className="btn-primary px-4 py-2.5 rounded-xl text-[13px]">
                    <Plus size={14} /> New Project
                  </button>
                </div>

                {isLoading ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
                    {Array.from({ length: 4 }).map((_, i) => (
                      <div key={i} className="bg-white border border-slate-200 rounded-2xl h-64 animate-pulse" />
                    ))}
                  </div>
                ) : filteredProjects.length === 0 ? (
                  <div className="bg-white border border-dashed border-slate-300 rounded-2xl py-20 text-center">
                    <Globe size={28} className="text-slate-400 mx-auto mb-3" />
                    <h3 className="text-[15px] font-semibold text-slate-900 mb-1">
                      {search ? 'No projects found' : 'No projects yet'}
                    </h3>
                    <p className="text-[13px] text-slate-500 mb-5">Create your first website to get started.</p>
                    <button onClick={() => setCreating(true)} className="btn-primary py-2.5 px-5 rounded-xl">
                      <Plus size={14} /> Create Website
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
                    <button
                      onClick={() => setCreating(true)}
                      className="min-h-[246px] bg-white/60 border-2 border-dashed border-slate-300 hover:border-indigo-400 hover:bg-indigo-50/30 rounded-2xl flex flex-col items-center justify-center gap-2 text-slate-500 hover:text-indigo-600 transition-all group cursor-pointer"
                    >
                      <div className="w-11 h-11 bg-slate-100 group-hover:bg-indigo-100 rounded-xl flex items-center justify-center transition-colors">
                        <Plus size={20} />
                      </div>
                      <span className="text-[13px] font-semibold">New Project</span>
                    </button>
                    {filteredProjects.map(p => (
                      <ProjectCard
                        key={p._id}
                        project={p}
                        onOpen={openProject}
                        onRename={(proj) => { setRenameTarget(proj); setRenameVal(proj.name); }}
                        onDuplicate={handleDuplicate}
                        onDelete={setDeleteTarget}
                      />
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* ── TEMPLATES TAB ────────────────────────────────────────── */}
            {activeTab === 'templates' && (
              <div>
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
                  <div>
                    <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Templates Gallery</h1>
                    <p className="text-[13px] text-slate-500 mt-0.5">Choose a starting design and customize every element visually</p>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {categories.map(cat => (
                      <button
                        key={cat}
                        onClick={() => setTemplateCategory(cat)}
                        className={`px-3.5 py-1.5 rounded-full text-[12px] font-medium transition-all cursor-pointer ${
                          templateCategory === cat
                            ? 'bg-indigo-600 text-white shadow-xs'
                            : 'bg-white border border-slate-200 text-slate-600 hover:border-slate-300'
                        }`}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
                  {filteredTemplates.map(tpl => (
                    <TemplateCard
                      key={tpl.id}
                      tpl={tpl}
                      onUse={createFromTemplate}
                      creating={creatingFromTemplate}
                    />
                  ))}
                </div>
              </div>
            )}

            {/* ── LEADS INBOX TAB ──────────────────────────────────────── */}
            {activeTab === 'leads' && (
              <div className="space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Form Leads Inbox</h1>
                    <p className="text-[13px] text-slate-500 mt-0.5">
                      Incoming submissions collected from forms on your live published websites
                    </p>
                  </div>
                  {!isDemoMode && (
                    <button
                      onClick={refreshLeads}
                      disabled={loadingLeads}
                      className="btn-secondary py-2 px-3.5 rounded-xl text-[12.5px] font-semibold"
                    >
                      <RefreshCw size={13} className={loadingLeads ? 'animate-spin' : ''} /> Refresh
                    </button>
                  )}
                </div>

                {isDemoMode ? (
                  <div className="bg-white border border-dashed border-slate-300 rounded-2xl p-12 text-center">
                    <div className="w-12 h-12 bg-indigo-50 text-indigo-600 rounded-2xl flex items-center justify-center mx-auto mb-3">
                      <Inbox size={22} />
                    </div>
                    <h3 className="text-[15px] font-bold text-slate-900 mb-1">Sign in to collect live form leads</h3>
                    <p className="text-[13px] text-slate-500 max-w-md mx-auto">
                      Published sites backed by MongoDB automatically route form submissions to your Leads Inbox.
                    </p>
                  </div>
                ) : leads.length === 0 ? (
                  <div className="bg-white border border-dashed border-slate-300 rounded-2xl p-12 text-center">
                    <div className="w-12 h-12 bg-slate-100 text-slate-400 rounded-2xl flex items-center justify-center mx-auto mb-3">
                      <Inbox size={22} />
                    </div>
                    <h3 className="text-[15px] font-bold text-slate-900 mb-1">No submissions yet</h3>
                    <p className="text-[13px] text-slate-500 max-w-md mx-auto">
                      Add a Form element to any website and publish live — visitor submissions will appear right here.
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {leads.map(sub => (
                      <div key={sub._id} className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-xs space-y-3">
                        <div className="flex items-start justify-between gap-2 pb-3 border-b border-slate-100">
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="text-[13.5px] font-bold text-slate-900">{sub.formName}</span>
                              <span className="text-[10.5px] font-semibold bg-indigo-50 text-indigo-700 px-2 py-0.5 rounded-full">
                                {sub.projectName}
                              </span>
                            </div>
                            <p className="text-[11px] text-slate-400 mt-0.5 flex items-center gap-1.5">
                              <Calendar size={11} />
                              {new Date(sub.createdAt).toLocaleString()}
                            </p>
                          </div>
                          <button
                            onClick={() => handleDeleteLead(sub._id)}
                            className="btn-ghost p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg"
                            title="Delete submission"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>

                        <div className="space-y-2">
                          {sub.fields.map((f, idx) => (
                            <div key={idx} className="bg-slate-50/80 rounded-xl px-3 py-2 border border-slate-100">
                              <span className="text-[10.5px] font-semibold uppercase tracking-wider text-slate-400 block">
                                {f.label}
                              </span>
                              <p className="text-[12.5px] text-slate-800 break-words mt-0.5">
                                {f.value || '—'}
                              </p>
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* ── SETTINGS TAB ─────────────────────────────────────────── */}
            {activeTab === 'settings' && (
              <div className="max-w-2xl space-y-6">
                <div>
                  <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Workspace Settings</h1>
                  <p className="text-[13px] text-slate-500 mt-0.5">Manage your WebCraft Studio account and sync status</p>
                </div>

                <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5 shadow-xs">
                  <div className="flex items-center gap-4 pb-5 border-b border-slate-100">
                    <div className="w-14 h-14 bg-indigo-100 text-indigo-700 rounded-2xl flex items-center justify-center text-xl font-bold">
                      {user?.name?.charAt(0).toUpperCase() ?? <User size={24} />}
                    </div>
                    <div>
                      <h2 className="text-[16px] font-bold text-slate-900">{user?.name || 'Demo User'}</h2>
                      <p className="text-[13px] text-slate-500">{user?.email || 'demo@webcraft.studio'}</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/70">
                      <div className="flex items-center gap-2 text-[12px] font-semibold text-slate-700 mb-1">
                        <ShieldCheck size={14} className="text-indigo-600" /> Storage & Sync
                      </div>
                      <p className="text-[12.5px] text-slate-500">
                        {isDemoMode
                          ? 'Running in Local Demo Mode. Sign in with an account for MongoDB persistence and live URLs.'
                          : 'Connected to Express + MongoDB cloud database. Auto-save runs every 30 seconds.'}
                      </p>
                    </div>
                    <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/70">
                      <div className="flex items-center gap-2 text-[12px] font-semibold text-slate-700 mb-1">
                        <Clock size={14} className="text-emerald-600" /> Member Since
                      </div>
                      <p className="text-[12.5px] text-slate-500">
                        {user?.createdAt ? new Date(user.createdAt).toLocaleDateString() : 'Current Session'}
                      </p>
                    </div>
                  </div>

                  <div className="pt-2 flex flex-wrap gap-3">
                    <button onClick={() => setCreating(true)} className="btn-primary rounded-xl py-2.5 px-4">
                      <Plus size={14} /> Create New Project
                    </button>
                    <button onClick={logout} className="btn-danger rounded-xl py-2.5 px-4">
                      <LogOut size={14} /> Sign Out
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </main>
      </div>

      {/* Create modal */}
      {creating && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white border border-slate-200 rounded-2xl p-6 w-full max-w-sm animate-slide-up shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-[16px] font-bold text-slate-900">Create Website</h2>
              <button onClick={() => setCreating(false)} className="btn-ghost p-1"><X size={15} /></button>
            </div>
            <label className="block text-[12px] font-semibold text-slate-600 mb-1.5">Website Name</label>
            <input
              autoFocus
              value={newName}
              onChange={e => setNewName(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter') createProject(); if (e.key === 'Escape') setCreating(false); }}
              placeholder="e.g. SaaS Product Landing"
              className="input-base py-2.5 mb-5 text-[13.5px]"
            />
            <div className="flex gap-2.5">
              <button onClick={createProject} disabled={!newName.trim()} className="btn-primary flex-1 justify-center py-2.5 rounded-xl">
                Create Website
              </button>
              <button onClick={() => setCreating(false)} className="btn-secondary flex-1 justify-center py-2.5 rounded-xl">
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Rename modal */}
      {renameTarget && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white border border-slate-200 rounded-2xl p-6 w-full max-w-sm animate-slide-up shadow-2xl">
            <h2 className="text-[16px] font-bold text-slate-900 mb-4">Rename Project</h2>
            <input
              autoFocus
              value={renameVal}
              onChange={e => setRenameVal(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter') handleRename(renameTarget); if (e.key === 'Escape') setRenameTarget(null); }}
              className="input-base py-2.5 mb-5 text-[13.5px]"
            />
            <div className="flex gap-2.5">
              <button onClick={() => handleRename(renameTarget)} className="btn-primary flex-1 justify-center py-2.5 rounded-xl">Save</button>
              <button onClick={() => setRenameTarget(null)} className="btn-secondary flex-1 justify-center py-2.5 rounded-xl">Cancel</button>
            </div>
          </div>
        </div>
      )}

      {/* Delete confirmation modal */}
      {deleteTarget && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white border border-slate-200 rounded-2xl p-6 w-full max-w-sm animate-slide-up shadow-2xl">
            <h2 className="text-[16px] font-bold text-slate-900 mb-2">Delete Project?</h2>
            <p className="text-[13px] text-slate-500 mb-6 leading-relaxed">
              This will permanently delete "<strong className="text-slate-900">{deleteTarget.name}</strong>". This action cannot be undone.
            </p>
            <div className="flex gap-2.5">
              <button onClick={() => handleDelete(deleteTarget)} className="btn-danger flex-1 justify-center py-2.5 rounded-xl text-[13px]">Delete</button>
              <button onClick={() => setDeleteTarget(null)} className="btn-secondary flex-1 justify-center py-2.5 rounded-xl text-[13px]">Cancel</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
