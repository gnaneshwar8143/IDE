import type { Project, SavedBlock, Section } from '../types';

const DEMO_PROJECTS_KEY = 'wc_demo_projects';
const DEMO_ASSETS_KEY = 'wc_demo_assets';
const SAVED_BLOCKS_KEY = 'wc_saved_blocks';

export interface UploadedAsset {
  id: string;
  name: string;
  url: string;
  size?: number;
}

export function isDemoSession(token: string | null): boolean {
  return !token || token === 'demo-token';
}

export function loadDemoProjects(): Project[] {
  try {
    const raw = localStorage.getItem(DEMO_PROJECTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveDemoProjects(projects: Project[]): void {
  try {
    localStorage.setItem(DEMO_PROJECTS_KEY, JSON.stringify(projects));
  } catch {
    // Ignore storage quota errors
  }
}

export function upsertDemoProject(project: Project): void {
  const list = loadDemoProjects();
  const idx = list.findIndex(p => p._id === project._id);
  const nextProject = { ...project, updatedAt: new Date().toISOString() };
  if (idx !== -1) {
    list[idx] = nextProject;
  } else {
    list.unshift(nextProject);
  }
  saveDemoProjects(list);
}

export function getDemoProject(id: string): Project | null {
  return loadDemoProjects().find(p => p._id === id) ?? null;
}

export function deleteDemoProject(id: string): void {
  saveDemoProjects(loadDemoProjects().filter(p => p._id !== id));
}

export function loadDemoAssets(): UploadedAsset[] {
  try {
    const raw = localStorage.getItem(DEMO_ASSETS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveDemoAssets(assets: UploadedAsset[]): void {
  try {
    localStorage.setItem(DEMO_ASSETS_KEY, JSON.stringify(assets));
  } catch {
    // Ignore quota errors
  }
}

export function loadSavedBlocks(): SavedBlock[] {
  try {
    const raw = localStorage.getItem(SAVED_BLOCKS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveSavedBlocks(blocks: SavedBlock[]): void {
  try {
    localStorage.setItem(SAVED_BLOCKS_KEY, JSON.stringify(blocks));
  } catch {
    // Ignore quota errors
  }
}

export function addSavedBlock(name: string, section: Section): SavedBlock {
  const block: SavedBlock = {
    id: `blk-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    name,
    section: JSON.parse(JSON.stringify(section)),
    savedAt: new Date().toISOString(),
  };
  const next = [block, ...loadSavedBlocks()];
  saveSavedBlocks(next);
  return block;
}

export function deleteSavedBlock(id: string): void {
  saveSavedBlocks(loadSavedBlocks().filter(b => b.id !== id));
}
