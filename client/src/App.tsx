import React, { useState, useEffect, useCallback, lazy, Suspense } from 'react';
import { AuthPage } from './components/dashboard/AuthPage';
import { ToastContainer } from './components/ui/ToastContainer';

const Dashboard = lazy(() => import('./components/dashboard/Dashboard').then(m => ({ default: m.Dashboard })));
const Editor = lazy(() => import('./components/editor/Editor').then(m => ({ default: m.Editor })));
import { useAuthStore } from './store/authStore';
import { useEditorStore } from './store/editorStore';
import { projectsApi } from './api';
import { getDemoProject, isDemoSession } from './utils/demoStorage';
import type { Project } from './types';

function readEditorIdFromUrl(): string | null {
  const match = window.location.pathname.match(/^\/editor\/([^/]+)$/);
  return match ? decodeURIComponent(match[1]) : null;
}

export default function App() {
  const { isAuthenticated, token } = useAuthStore();
  const { project, setProject } = useEditorStore();
  const [editorId, setEditorId] = useState<string | null>(() => readEditorIdFromUrl());
  const [resolvedId, setResolvedId] = useState<string | null>(null);

  const needsRehydrate = Boolean(
    isAuthenticated && editorId && project?._id !== editorId && resolvedId !== editorId
  );

  // Sync browser back/forward navigation
  useEffect(() => {
    const onPopState = () => {
      setEditorId(readEditorIdFromUrl());
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  // Rehydrate active editor project when browser refreshes on /editor/:id
  useEffect(() => {
    if (!isAuthenticated || !editorId || project?._id === editorId) return;

    let cancelled = false;

    const load = async () => {
      try {
        if (isDemoSession(token)) {
          const demo = getDemoProject(editorId);
          if (demo && !cancelled) {
            setProject(demo);
            setResolvedId(editorId);
            return;
          }
        } else {
          const res = await projectsApi.get(editorId);
          if (res.data.data && !cancelled) {
            setProject(res.data.data);
            setResolvedId(editorId);
            return;
          }
        }
        // Not found -> return to dashboard cleanly
        if (!cancelled) {
          window.history.replaceState({}, '', '/');
          setResolvedId(editorId);
          setEditorId(null);
        }
      } catch {
        if (!cancelled) {
          window.history.replaceState({}, '', '/');
          setResolvedId(editorId);
          setEditorId(null);
        }
      }
    };

    void load();
    return () => { cancelled = true; };
  }, [isAuthenticated, editorId, token, project?._id, setProject]);

  const handleOpenEditor = useCallback((p: Project) => {
    const targetPath = `/editor/${encodeURIComponent(p._id)}`;
    if (window.location.pathname !== targetPath) {
      window.history.pushState({}, '', targetPath);
    }
    setEditorId(p._id);
  }, []);

  const handleBackToDashboard = useCallback(() => {
    if (window.location.pathname !== '/') {
      window.history.pushState({}, '', '/');
    }
    setEditorId(null);
  }, []);

  let view: React.ReactNode;
  if (!isAuthenticated) {
    view = <AuthPage />;
  } else if (needsRehydrate) {
    view = (
      <div className="h-screen flex flex-col items-center justify-center bg-slate-50 text-slate-600 gap-3">
        <div className="w-8 h-8 border-2 border-indigo-200 border-t-indigo-600 rounded-full animate-spin" />
        <p className="text-[13px] font-medium">Loading editor workspace…</p>
      </div>
    );
  } else if (editorId && project && project._id === editorId) {
    view = <Editor onBackToDashboard={handleBackToDashboard} />;
  } else {
    view = <Dashboard onOpenEditor={handleOpenEditor} />;
  }

  return (
    <>
      <Suspense fallback={
        <div className="h-screen flex flex-col items-center justify-center bg-slate-50 text-slate-600 gap-3">
          <div className="w-8 h-8 border-2 border-indigo-200 border-t-indigo-600 rounded-full animate-spin" />
          <p className="text-[13px] font-medium">Loading WebCraft Studio…</p>
        </div>
      }>
        {view}
      </Suspense>
      <ToastContainer />
    </>
  );
}
