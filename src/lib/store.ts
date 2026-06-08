import { create } from "zustand";
import type {
  Category,
  Contact,
  Credential,
  Platform,
  Priority,
  SidebarFilter,
  Subcategory,
  Tag,
} from "./types";
import * as db from "./db";

interface AppState {
  // Data
  credentials: Credential[];
  platforms: Platform[];
  categories: Category[];
  subcategories: Subcategory[];
  tags: Tag[];
  contacts: Contact[];

  // UI state
  selectedId: string | null;
  filter: SidebarFilter;
  searchQuery: string;
  isLoading: boolean;

  // Multi-select for batch ops
  multiSelectedIds: string[];
  lastMultiSelectedId: string | null;

  // Actions
  loadAll: () => Promise<void>;
  setFilter: (filter: SidebarFilter) => void;
  setSearch: (q: string) => void;
  selectCredential: (id: string | null) => void;

  // Multi-select actions
  setMultiSelectedIds: (ids: string[]) => void;
  clearMultiSelect: () => void;

  // Credential actions
  createCredential: (input: db.CreateCredentialInput) => Promise<void>;
  updateCredential: (id: string, input: Partial<db.CreateCredentialInput>) => Promise<void>;
  deleteCredential: (id: string) => Promise<void>;
  toggleFavorite: (id: string) => Promise<void>;

  // Single item archive toggle; nextId optionally advances selection
  toggleArchive: (id: string, nextId?: string | null) => Promise<void>;

  // Batch actions
  batchArchive: (ids: string[], archive?: boolean) => Promise<void>;
  batchSetCategory: (ids: string[], categoryId: string | null) => Promise<void>;
  batchAddTags: (ids: string[], tagIds: string[]) => Promise<void>;
  batchSetPriority: (ids: string[], priority: Priority) => Promise<void>;

  // Metadata actions
  createPlatform: (name: string, website?: string) => Promise<Platform>;
  deletePlatform: (id: string) => Promise<void>;
  createCategory: (name: string) => Promise<Category>;
  deleteCategory: (id: string) => Promise<void>;
  createSubcategory: (categoryId: string, name: string) => Promise<Subcategory>;
  deleteSubcategory: (id: string) => Promise<void>;
  createTag: (name: string, color?: string) => Promise<Tag>;
  deleteTag: (id: string) => Promise<void>;
}

export const useStore = create<AppState>((set, get) => ({
  credentials: [],
  platforms: [],
  categories: [],
  subcategories: [],
  tags: [],
  contacts: [],
  selectedId: null,
  filter: { kind: "all" },
  searchQuery: "",
  isLoading: false,
  multiSelectedIds: [],
  lastMultiSelectedId: null,

  loadAll: async () => {
    set({ isLoading: true });
    await db.syncPlatformsFromUrls();
    await db.repairIPPlatforms();
    await db.cleanupEmptyPlatforms();
    const [credentials, platforms, categories, subcategories, tags, contacts] = await Promise.all([
      db.getCredentials(),
      db.getPlatforms(),
      db.getCategories(),
      db.getSubcategories(),
      db.getTags(),
      db.getContacts(),
    ]);
    set({ credentials, platforms, categories, subcategories, tags, contacts, isLoading: false });
  },

  setFilter: (filter) => { set({ filter, selectedId: null, multiSelectedIds: [], lastMultiSelectedId: null }); },
  setSearch: (searchQuery) => { set({ searchQuery }); },
  selectCredential: (selectedId) => { set({ selectedId }); },

  setMultiSelectedIds: (multiSelectedIds) => {
    const last = multiSelectedIds.length > 0 ? multiSelectedIds[multiSelectedIds.length - 1] : null;
    set({ multiSelectedIds, lastMultiSelectedId: last });
  },
  clearMultiSelect: () => { set({ multiSelectedIds: [], lastMultiSelectedId: null }); },

  createCredential: async (input) => {
    await db.createCredential(input);
    await get().loadAll();
  },

  updateCredential: async (id, input) => {
    await db.updateCredential(id, input);
    await get().loadAll();
  },

  deleteCredential: async (id) => {
    await db.deleteCredential(id);
    set((s) => ({
      credentials: s.credentials.filter((c) => c.id !== id),
      selectedId: s.selectedId === id ? null : s.selectedId,
      multiSelectedIds: s.multiSelectedIds.filter((mid) => mid !== id),
    }));
    await get().loadAll();
  },

  toggleFavorite: async (id) => {
    const cred = get().credentials.find((c) => c.id === id);
    if (!cred) return;
    const newVal = cred.is_favorite === 0;
    await db.toggleFavorite(id, newVal);
    set((s) => ({
      credentials: s.credentials.map((c) =>
        c.id === id ? { ...c, is_favorite: newVal ? 1 : 0 } : c
      ),
    }));
  },

  toggleArchive: async (id, nextId) => {
    const cred = get().credentials.find((c) => c.id === id);
    if (!cred) return;
    const archive = cred.is_archived !== 1;
    await db.batchArchive([id], archive);
    set((s) => ({
      credentials: s.credentials.map((c) =>
        c.id === id ? { ...c, is_archived: archive ? 1 : 0 } : c
      ),
      // If archiving (not unarchiving) from the normal view, advance to neighbour
      selectedId:
        archive && s.selectedId === id
          ? (nextId !== undefined ? nextId : null)
          : s.selectedId,
    }));
  },

  batchArchive: async (ids, archive = true) => {
    await db.batchArchive(ids, archive);
    set((s) => ({
      credentials: s.credentials.map((c) =>
        ids.includes(c.id) ? { ...c, is_archived: archive ? 1 : 0 } : c
      ),
      multiSelectedIds: [],
      lastMultiSelectedId: null,
    }));
  },

  batchSetCategory: async (ids, categoryId) => {
    await db.batchSetCategory(ids, categoryId);
    set((s) => ({
      credentials: s.credentials.map((c) =>
        ids.includes(c.id) ? { ...c, category_id: categoryId ?? undefined } : c
      ),
      multiSelectedIds: [],
      lastMultiSelectedId: null,
    }));
  },

  batchAddTags: async (ids, tagIds) => {
    await db.batchAddTags(ids, tagIds);
    await get().loadAll(); // reload to get updated tags
    set({ multiSelectedIds: [], lastMultiSelectedId: null });
  },

  batchSetPriority: async (ids, priority) => {
    await db.batchSetPriority(ids, priority);
    set((s) => ({
      credentials: s.credentials.map((c) =>
        ids.includes(c.id) ? { ...c, priority } : c
      ),
      multiSelectedIds: [],
      lastMultiSelectedId: null,
    }));
  },

  createPlatform: async (name, website) => {
    const p = await db.createPlatform(name, website);
    set((s) => ({ platforms: [...s.platforms, p].sort((a, b) => a.name.localeCompare(b.name)) }));
    return p;
  },

  deletePlatform: async (id) => {
    await db.deletePlatform(id);
    set((s) => ({ platforms: s.platforms.filter((p) => p.id !== id) }));
  },

  createCategory: async (name) => {
    const c = await db.createCategory(name);
    set((s) => ({ categories: [...s.categories, c].sort((a, b) => a.name.localeCompare(b.name)) }));
    return c;
  },

  deleteCategory: async (id) => {
    await db.deleteCategory(id);
    set((s) => ({
      categories: s.categories.filter((c) => c.id !== id),
      subcategories: s.subcategories.filter((s2) => s2.category_id !== id),
    }));
  },

  createSubcategory: async (categoryId, name) => {
    const s = await db.createSubcategory(categoryId, name);
    set((prev) => ({ subcategories: [...prev.subcategories, s].sort((a, b) => a.name.localeCompare(b.name)) }));
    return s;
  },

  deleteSubcategory: async (id) => {
    await db.deleteSubcategory(id);
    set((s) => ({ subcategories: s.subcategories.filter((sub) => sub.id !== id) }));
  },

  createTag: async (name, color) => {
    const t = await db.createTag(name, color);
    set((s) => ({ tags: [...s.tags, t].sort((a, b) => a.name.localeCompare(b.name)) }));
    return t;
  },

  deleteTag: async (id) => {
    await db.deleteTag(id);
    set((s) => ({ tags: s.tags.filter((t) => t.id !== id) }));
  },
}));

export function useFilteredCredentials(): Credential[] {
  const { credentials, filter, searchQuery } = useStore();
  let list = credentials;

  // Dashboard: not used for filtering, return empty
  if (filter.kind === "dashboard") return [];

  // Archived view: show only archived; all others: exclude archived
  if (filter.kind === "archived") {
    list = list.filter((c) => c.is_archived === 1);
  } else {
    list = list.filter((c) => !c.is_archived);
  }

  switch (filter.kind) {
    case "favorites":
      list = list.filter((c) => c.is_favorite === 1);
      break;
    case "type":
      list = list.filter((c) => c.type === filter.value);
      break;
    case "platform":
      list = list.filter((c) => c.platform_id === filter.id);
      break;
    case "category":
      list = list.filter((c) => c.category_id === filter.id);
      break;
    case "subcategory":
      list = list.filter((c) => c.subcategory_id === filter.id);
      break;
    case "tag":
      list = list.filter((c) => c.tags?.some((t) => t.id === filter.id));
      break;
    case "contact":
      list = list.filter((c) => c.contacts?.some((ct) => ct.id === filter.id));
      break;
  }

  if (searchQuery.trim()) {
    const q = searchQuery.toLowerCase();
    list = list.filter(
      (c) =>
        c.title.toLowerCase().includes(q) ||
        (c.username?.toLowerCase().includes(q) ?? false) ||
        (c.email?.toLowerCase().includes(q) ?? false) ||
        (c.url?.toLowerCase().includes(q) ?? false) ||
        (c.notes?.toLowerCase().includes(q) ?? false)
    );
  }

  return list;
}
