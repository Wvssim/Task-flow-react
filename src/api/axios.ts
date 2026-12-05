import axios from "axios";
import MockAdapter from "axios-mock-adapter";
import { getDb, saveDb, generateId } from "./mockDb";
import type { Column, Project } from "./mockDb";

const api = axios.create({
  baseURL: "http://localhost:4000",
  headers: { "Content-Type": "application/json" },
  timeout: 5000,
});

// Intercept requests to add the token
api.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Demo mode: when deployed without a real json-server backend (e.g. GitHub
// Pages), attach a mock adapter that serves/mutates an in-browser dataset
// seeded from db.json and persisted to localStorage. Every handler here maps
// 1:1 to a real request the app makes against json-server, so the rest of
// the app (useProjects.ts, Login.tsx, etc.) is unaware it's talking to a mock.
if (import.meta.env.VITE_DEMO === "true") {
  const mock = new MockAdapter(api, { delayResponse: 150 });

  // GET /users?email=... — used by the login screen to look up a user.
  mock.onGet(/\/users(\?.*)?$/).reply((config) => {
    const db = getDb();
    const url = new URL(config.url ?? "", "http://mock");
    const email = url.searchParams.get("email");
    const users = email
      ? db.users.filter((u) => u.email === email)
      : db.users;
    return [200, users];
  });

  // GET /projects/:id — single project lookup (ProjectDetail page).
  mock.onGet(/\/projects\/[^/?]+$/).reply((config) => {
    const db = getDb();
    const id = config.url!.split("/").pop();
    const project = db.projects.find((p) => p.id === id);
    return project ? [200, project] : [404, { error: "Not found" }];
  });

  // GET /projects — list all projects (Dashboard via useProjects).
  mock.onGet(/\/projects(\?.*)?$/).reply(() => {
    const db = getDb();
    return [200, db.projects];
  });

  // POST /projects — create a project with a generated id.
  mock.onPost(/\/projects$/).reply((config) => {
    const db = getDb();
    const body = JSON.parse(config.data ?? "{}") as Partial<Project>;
    const project: Project = {
      id: generateId(),
      name: body.name ?? "",
      color: body.color ?? "#3498db",
    };
    db.projects.push(project);
    saveDb();
    return [201, project];
  });

  // PUT /projects/:id — rename/update a project.
  mock.onPut(/\/projects\/[^/?]+$/).reply((config) => {
    const db = getDb();
    const id = config.url!.split("/").pop();
    const body = JSON.parse(config.data ?? "{}") as Partial<Project>;
    const index = db.projects.findIndex((p) => p.id === id);
    if (index === -1) return [404, { error: "Not found" }];
    const updated: Project = { ...db.projects[index], ...body, id: id! };
    db.projects[index] = updated;
    saveDb();
    return [200, updated];
  });

  // DELETE /projects/:id — delete a project (and its columns/tasks).
  mock.onDelete(/\/projects\/[^/?]+$/).reply((config) => {
    const db = getDb();
    const id = config.url!.split("/").pop();
    const index = db.projects.findIndex((p) => p.id === id);
    if (index === -1) return [404, { error: "Not found" }];
    db.projects.splice(index, 1);
    db.columns = db.columns.filter((c) => c.projectId !== id);
    saveDb();
    return [200, {}];
  });

  // GET /columns?projectId=:id — kanban columns for the selected project.
  mock.onGet(/\/columns(\?.*)?$/).reply((config) => {
    const db = getDb();
    const url = new URL(config.url ?? "", "http://mock");
    const projectId = url.searchParams.get("projectId");
    const columns = projectId
      ? db.columns.filter((c) => c.projectId === projectId)
      : db.columns;
    return [200, columns];
  });

  // GET /columns/:id — single column lookup.
  mock.onGet(/\/columns\/[^/?]+$/).reply((config) => {
    const db = getDb();
    const id = config.url!.split("/").pop();
    const column = db.columns.find((c) => c.id === id);
    return column ? [200, column] : [404, { error: "Not found" }];
  });

  // POST /columns — create a column (not exercised by current UI, but kept
  // for completeness/future use since columns live under /columns in the API).
  mock.onPost(/\/columns$/).reply((config) => {
    const db = getDb();
    const body = JSON.parse(config.data ?? "{}") as Partial<Column>;
    const column: Column = {
      id: generateId(),
      title: body.title ?? "",
      projectId: body.projectId ?? "",
      tasks: body.tasks ?? [],
    };
    db.columns.push(column);
    saveDb();
    return [201, column];
  });

  // PUT/PATCH /columns/:id — update a column (e.g. its task list), used for
  // adding/editing/moving tasks between columns.
  const updateColumn = (config: {
    url?: string;
    data?: string;
  }): [number, unknown] => {
    const db = getDb();
    const id = config.url!.split("/").pop();
    const body = JSON.parse(config.data ?? "{}") as Partial<Column>;
    const index = db.columns.findIndex((c) => c.id === id);
    if (index === -1) return [404, { error: "Not found" }];
    const updated: Column = { ...db.columns[index], ...body, id: id! };
    db.columns[index] = updated;
    saveDb();
    return [200, updated];
  };
  mock.onPut(/\/columns\/[^/?]+$/).reply(updateColumn);
  mock.onPatch(/\/columns\/[^/?]+$/).reply(updateColumn);

  // DELETE /columns/:id — remove a column.
  mock.onDelete(/\/columns\/[^/?]+$/).reply((config) => {
    const db = getDb();
    const id = config.url!.split("/").pop();
    const index = db.columns.findIndex((c) => c.id === id);
    if (index === -1) return [404, { error: "Not found" }];
    db.columns.splice(index, 1);
    saveDb();
    return [200, {}];
  });
}

export default api;
