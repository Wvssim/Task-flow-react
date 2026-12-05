// In-browser mock database for GitHub Pages demo mode.
//
// Seeds itself from the bundled db.json on first load, then persists every
// mutation to localStorage so changes survive a reload in the same browser.
// This mirrors the shape json-server exposes from db.json so the mock HTTP
// handlers in axios.ts can operate on it without the rest of the app (e.g.
// useProjects.ts) knowing the difference.
import seedDb from "../../db.json";

export interface Project {
  id: string;
  name: string;
  color: string;
}

export interface Column {
  id: string;
  title: string;
  projectId: string;
  tasks: string[];
}

export interface DemoUser {
  id: string;
  email: string;
  password: string;
  name: string;
}

export interface MockDbShape {
  projects: Project[];
  columns: Column[];
  users: DemoUser[];
}

const STORAGE_KEY = "taskflow-demo-db";

function loadDb(): MockDbShape {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      return JSON.parse(raw) as MockDbShape;
    }
  } catch {
    // fall through to re-seed if localStorage is corrupted/unavailable
  }
  const seeded: MockDbShape = {
    projects: seedDb.projects,
    columns: seedDb.columns,
    users: seedDb.users,
  };
  persist(seeded);
  return seeded;
}

function persist(db: MockDbShape) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
  } catch {
    // ignore write failures (e.g. storage quota/full private mode)
  }
}

// Single in-memory instance for the lifetime of the page.
const db: MockDbShape = loadDb();

export function getDb(): MockDbShape {
  return db;
}

export function saveDb() {
  persist(db);
}

export function generateId(): string {
  return Math.random().toString(36).slice(2, 10);
}
