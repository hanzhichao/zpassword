"use client";
import { useState, useRef } from "react";
import {
  Lock, Key, Shield, Cpu, Hash, Wifi, FileText, Globe, Star,
  Pencil, Trash2, ChevronUp, ChevronDown, SlidersHorizontal, Check,
} from "lucide-react";
import { cn, formatDate } from "@/lib/utils";
import { useStore, useFilteredCredentials } from "@/lib/store";
import type { Credential, CredentialType } from "@/lib/types";
import { CREDENTIAL_TYPE_LABELS, PRIORITY_LABELS, PRIORITY_COLORS, PRIORITIES } from "@/lib/types";
import type { Priority } from "@/lib/types";
import { Button } from "./ui/button";
import { ScrollArea } from "./ui/scroll-area";
import { Checkbox } from "./ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./ui/select";
import { toast } from "sonner";

const TYPE_ICONS: Record<CredentialType, React.ReactNode> = {
  password: <Lock className="h-3.5 w-3.5" />,
  api_key: <Key className="h-3.5 w-3.5" />,
  api_secret: <Shield className="h-3.5 w-3.5" />,
  private_key: <Cpu className="h-3.5 w-3.5" />,
  token: <Hash className="h-3.5 w-3.5" />,
  wifi: <Wifi className="h-3.5 w-3.5" />,
  note: <FileText className="h-3.5 w-3.5" />,
  other: <Globe className="h-3.5 w-3.5" />,
};

const TYPE_BG: Record<CredentialType, string> = {
  password: "bg-blue-500",
  api_key: "bg-purple-500",
  api_secret: "bg-violet-600",
  private_key: "bg-orange-500",
  token: "bg-green-500",
  wifi: "bg-sky-500",
  note: "bg-yellow-500",
  other: "bg-gray-500",
};

const STRENGTH_STYLE = {
  weak: "text-red-600 bg-red-50",
  average: "text-yellow-700 bg-yellow-50",
  strong: "text-green-700 bg-green-50",
};
const STRENGTH_LABEL = { weak: "弱", average: "中等", strong: "强" };

type SortKey = "title" | "type" | "priority" | "updated_at";

const PRIORITY_ORDER: Record<string, number> = { critical: 4, high: 3, medium: 2, low: 1 };

// ─── Column definitions ───────────────────────────────────────────────────────
export type ColKey =
  | "type" | "username" | "platform" | "category"
  | "tags" | "strength" | "priority" | "updated_at";

const ALL_COLS: { key: ColKey; label: string; width?: string }[] = [
  { key: "type",       label: "类型",    width: "w-28" },
  { key: "username",   label: "用户名",  width: "w-36" },
  { key: "platform",   label: "平台",    width: "w-28" },
  { key: "category",   label: "分类",    width: "w-28" },
  { key: "tags",       label: "标签" },
  { key: "strength",   label: "强度",    width: "w-20" },
  { key: "priority",   label: "优先级",  width: "w-20" },
  { key: "updated_at", label: "修改时间", width: "w-36" },
];

const DEFAULT_COLS: ColKey[] = ["type", "username", "platform", "category", "tags", "priority", "updated_at"];

// ─── Inline category editor ───────────────────────────────────────────────────
function InlineCategorySelect({
  credId, categoryId,
}: { credId: string; categoryId?: string }) {
  const { categories, updateCredential } = useStore();
  const [open, setOpen] = useState(false);
  const cat = categories.find((c) => c.id === categoryId);

  if (!open) {
    return (
      <button
        onClick={(e) => { e.stopPropagation(); setOpen(true); }}
        className="text-xs text-left truncate w-full hover:text-primary transition-colors"
        title="点击编辑分类"
      >
        {cat?.name ?? <span className="text-muted-foreground/50">—</span>}
      </button>
    );
  }

  return (
    <div onClick={(e) => e.stopPropagation()}>
      <Select
        defaultOpen
        value={categoryId ?? "__none__"}
        onValueChange={async (v) => {
          const newCat = v === "__none__" ? "" : v;
          await updateCredential(credId, { category_id: newCat });
          setOpen(false);
        }}
        onOpenChange={(o) => { if (!o) setOpen(false); }}
      >
        <SelectTrigger className="h-6 text-xs px-1.5 min-w-[80px]">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="__none__">无分类</SelectItem>
          {categories.map((c) => (
            <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

// ─── Inline tags editor ───────────────────────────────────────────────────────
function InlineTagsCell({
  cred,
}: { cred: Credential }) {
  const { tags, updateCredential } = useStore();
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState<string[]>(cred.tags?.map((t) => t.id) ?? []);
  const panelRef = useRef<HTMLDivElement>(null);

  const handleSave = async () => {
    await updateCredential(cred.id, { tag_ids: selected });
    setOpen(false);
  };

  if (!open) {
    return (
      <button
        onClick={(e) => { e.stopPropagation(); setSelected(cred.tags?.map((t) => t.id) ?? []); setOpen(true); }}
        className="flex flex-wrap gap-1 min-w-[60px] text-left hover:opacity-80 transition-opacity"
        title="点击编辑标签"
      >
        {cred.tags && cred.tags.length > 0 ? (
          <>
            {cred.tags.slice(0, 2).map((t) => (
              <span key={t.id} className="text-[10px] px-1.5 py-0.5 rounded-full text-white leading-none"
                style={{ backgroundColor: t.color }}>
                {t.name}
              </span>
            ))}
            {cred.tags.length > 2 && (
              <span className="text-[10px] text-muted-foreground">+{cred.tags.length - 2}</span>
            )}
          </>
        ) : (
          <span className="text-muted-foreground/50 text-xs">—</span>
        )}
      </button>
    );
  }

  return (
    <div
      ref={panelRef}
      onClick={(e) => e.stopPropagation()}
      className="relative"
    >
      <div className="absolute top-0 left-0 z-20 bg-popover border rounded-lg shadow-lg p-2 min-w-[140px]">
        <div className="space-y-1 max-h-40 overflow-y-auto mb-2">
          {tags.length === 0 && <p className="text-xs text-muted-foreground px-1">暂无标签</p>}
          {tags.map((t) => (
            <label key={t.id} className="flex items-center gap-1.5 cursor-pointer text-xs p-1 rounded hover:bg-muted">
              <Checkbox
                checked={selected.includes(t.id)}
                onCheckedChange={(checked) => {
                  setSelected((prev) => checked ? [...prev, t.id] : prev.filter((id) => id !== t.id));
                }}
              />
              <span className="h-2.5 w-2.5 rounded-full shrink-0" style={{ backgroundColor: t.color }} />
              {t.name}
            </label>
          ))}
        </div>
        <div className="flex gap-1 border-t pt-1.5">
          <button
            className="flex-1 text-xs text-center py-0.5 rounded bg-primary text-primary-foreground hover:bg-primary/90"
            onClick={handleSave}
          >保存</button>
          <button
            className="flex-1 text-xs text-center py-0.5 rounded hover:bg-muted"
            onClick={() => setOpen(false)}
          >取消</button>
        </div>
      </div>
    </div>
  );
}

// ─── Inline priority editor ───────────────────────────────────────────────────
function InlinePriorityCell({ cred }: { cred: Credential }) {
  const { updateCredential } = useStore();
  const p = (cred.priority ?? "medium") as Priority;
  return (
    <div onClick={(e) => e.stopPropagation()}>
      <Select
        value={p}
        onValueChange={async (v) => {
          await updateCredential(cred.id, { priority: v as Priority });
        }}
      >
        <SelectTrigger className={cn(
          "h-6 text-[10px] px-1.5 border-0 bg-transparent font-medium w-auto min-w-0 shadow-none",
          PRIORITY_COLORS[p]
        )}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {PRIORITIES.map((pr) => (
            <SelectItem key={pr} value={pr}>
              <span className={cn("text-xs font-medium px-1 rounded", PRIORITY_COLORS[pr])}>
                {PRIORITY_LABELS[pr]}
              </span>
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

// ─── Column visibility toggle ─────────────────────────────────────────────────
function ColumnToggle({
  visibleCols, setVisibleCols,
}: {
  visibleCols: Set<ColKey>;
  setVisibleCols: (cols: Set<ColKey>) => void;
}) {
  const [open, setOpen] = useState(false);

  return (
    <div className="relative">
      <Button
        size="sm" variant="ghost"
        className="h-7 gap-1.5 text-xs"
        onClick={() => setOpen((v) => !v)}
      >
        <SlidersHorizontal className="h-3.5 w-3.5" />列
      </Button>
      {open && (
        <div
          className="absolute right-0 top-8 z-20 bg-popover border rounded-lg shadow-lg p-2 min-w-[130px]"
          onBlur={() => setOpen(false)}
        >
          {ALL_COLS.map((col) => (
            <label key={col.key} className="flex items-center gap-2 p-1.5 rounded hover:bg-muted cursor-pointer text-xs">
              <div
                className={cn(
                  "h-4 w-4 rounded border flex items-center justify-center",
                  visibleCols.has(col.key)
                    ? "bg-primary border-primary text-primary-foreground"
                    : "border-border"
                )}
                onClick={() => {
                  const next = new Set(visibleCols);
                  if (next.has(col.key)) next.delete(col.key);
                  else next.add(col.key);
                  setVisibleCols(next);
                }}
              >
                {visibleCols.has(col.key) && <Check className="h-3 w-3" />}
              </div>
              {col.label}
            </label>
          ))}
        </div>
      )}
    </div>
  );
}

// ─── Main table ───────────────────────────────────────────────────────────────
interface CredentialTableProps {
  onEdit: (c: Credential) => void;
  onRowClick: (c: Credential) => void;
}

export function CredentialTable({ onEdit, onRowClick }: CredentialTableProps) {
  const {
    toggleFavorite, deleteCredential,
    platforms, categories,
    multiSelectedIds, setMultiSelectedIds, lastMultiSelectedId,
  } = useStore();
  const filtered = useFilteredCredentials();

  const [sortKey, setSortKey] = useState<SortKey>("title");
  const [sortAsc, setSortAsc] = useState(true);
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);
  const [visibleCols, setVisibleCols] = useState<Set<ColKey>>(new Set(DEFAULT_COLS));

  const handleSort = (key: SortKey) => {
    if (sortKey === key) setSortAsc((v) => !v);
    else { setSortKey(key); setSortAsc(true); }
  };

  const sorted = [...filtered].sort((a, b) => {
    let cmp = 0;
    if (sortKey === "title") cmp = a.title.localeCompare(b.title);
    else if (sortKey === "type") cmp = a.type.localeCompare(b.type);
    else if (sortKey === "priority") {
      cmp = (PRIORITY_ORDER[a.priority ?? "medium"] ?? 2) - (PRIORITY_ORDER[b.priority ?? "medium"] ?? 2);
    }
    else cmp = a.updated_at.localeCompare(b.updated_at);
    return sortAsc ? cmp : -cmp;
  });

  const allSelected = sorted.length > 0 && sorted.every((c) => multiSelectedIds.includes(c.id));
  const someSelected = !allSelected && sorted.some((c) => multiSelectedIds.includes(c.id));

  const toggleAll = () => {
    if (allSelected) {
      setMultiSelectedIds(multiSelectedIds.filter((id) => !sorted.find((c) => c.id === id)));
    } else {
      const allIds = sorted.map((c) => c.id);
      const merged = Array.from(new Set([...multiSelectedIds, ...allIds]));
      setMultiSelectedIds(merged);
    }
  };

  const handleRowClick = (c: Credential, e: React.MouseEvent) => {
    if (e.ctrlKey || e.metaKey) {
      const next = multiSelectedIds.includes(c.id)
        ? multiSelectedIds.filter((id) => id !== c.id)
        : [...multiSelectedIds, c.id];
      setMultiSelectedIds(next);
    } else if (e.shiftKey && lastMultiSelectedId) {
      const ids = sorted.map((x) => x.id);
      const from = ids.indexOf(lastMultiSelectedId);
      const to = ids.indexOf(c.id);
      if (from !== -1 && to !== -1) {
        const [lo, hi] = from < to ? [from, to] : [to, from];
        const rangeIds = ids.slice(lo, hi + 1);
        const merged = Array.from(new Set([...multiSelectedIds, ...rangeIds]));
        setMultiSelectedIds(merged);
      }
    } else if (multiSelectedIds.length > 0) {
      const next = multiSelectedIds.includes(c.id)
        ? multiSelectedIds.filter((id) => id !== c.id)
        : [...multiSelectedIds, c.id];
      setMultiSelectedIds(next);
    } else {
      onRowClick(c);
    }
  };

  const SortIcon = ({ k }: { k: SortKey }) => {
    if (sortKey !== k) return null;
    return sortAsc ? <ChevronUp className="h-3 w-3 ml-1" /> : <ChevronDown className="h-3 w-3 ml-1" />;
  };

  const handleDelete = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (confirmDelete !== id) { setConfirmDelete(id); return; }
    await deleteCredential(id);
    setConfirmDelete(null);
    toast.success("已删除");
  };

  const show = (k: ColKey) => visibleCols.has(k);

  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      {/* Table toolbar */}
      <div className="flex items-center justify-end px-3 py-1 border-b gap-2 shrink-0">
        <ColumnToggle visibleCols={visibleCols} setVisibleCols={setVisibleCols} />
      </div>

      <ScrollArea className="flex-1">
        <table className="w-full text-sm border-collapse">
          <thead className="sticky top-0 z-10 bg-muted/80 backdrop-blur-sm">
            <tr className="border-b">
              {/* Checkbox column */}
              <th className="w-10 px-3 py-2.5 text-left">
                <Checkbox
                  checked={allSelected ? true : someSelected ? "indeterminate" : false}
                  onCheckedChange={toggleAll}
                />
              </th>
              {/* Favorite */}
              <th className="w-8 px-2 py-2.5" />
              {/* Title — always visible */}
              <th
                className="px-3 py-2.5 text-left font-semibold text-muted-foreground cursor-pointer hover:text-foreground select-none"
                onClick={() => handleSort("title")}
              >
                <span className="flex items-center">名称 <SortIcon k="title" /></span>
              </th>
              {show("type") && (
                <th
                  className="px-3 py-2.5 text-left font-semibold text-muted-foreground cursor-pointer hover:text-foreground select-none w-28"
                  onClick={() => handleSort("type")}
                >
                  <span className="flex items-center">类型 <SortIcon k="type" /></span>
                </th>
              )}
              {show("username") && (
                <th className="px-3 py-2.5 text-left font-semibold text-muted-foreground w-36">用户名</th>
              )}
              {show("platform") && (
                <th className="px-3 py-2.5 text-left font-semibold text-muted-foreground w-28">平台</th>
              )}
              {show("category") && (
                <th className="px-3 py-2.5 text-left font-semibold text-muted-foreground w-28">分类</th>
              )}
              {show("tags") && (
                <th className="px-3 py-2.5 text-left font-semibold text-muted-foreground">标签</th>
              )}
              {show("strength") && (
                <th className="px-3 py-2.5 text-left font-semibold text-muted-foreground w-20">强度</th>
              )}
              {show("priority") && (
                <th
                  className="px-3 py-2.5 text-left font-semibold text-muted-foreground cursor-pointer hover:text-foreground select-none w-24"
                  onClick={() => handleSort("priority")}
                >
                  <span className="flex items-center">优先级 <SortIcon k="priority" /></span>
                </th>
              )}
              {show("updated_at") && (
                <th
                  className="px-3 py-2.5 text-left font-semibold text-muted-foreground cursor-pointer hover:text-foreground select-none w-36"
                  onClick={() => handleSort("updated_at")}
                >
                  <span className="flex items-center">修改时间 <SortIcon k="updated_at" /></span>
                </th>
              )}
              <th className="px-3 py-2.5 w-20" />
            </tr>
          </thead>
          <tbody>
            {sorted.length === 0 && (
              <tr>
                <td colSpan={99} className="px-3 py-16 text-center text-muted-foreground text-sm">
                  暂无记录
                </td>
              </tr>
            )}
            {sorted.map((c) => {
              const platform = platforms.find((p) => p.id === c.platform_id);
              const isMulti = multiSelectedIds.includes(c.id);
              return (
                <tr
                  key={c.id}
                  className={cn(
                    "border-b cursor-pointer group",
                    isMulti ? "bg-primary/8 hover:bg-primary/12" : "hover:bg-muted/40"
                  )}
                  onClick={(e) => handleRowClick(c, e)}
                >
                  {/* Checkbox */}
                  <td className="px-3 py-2.5" onClick={(e) => e.stopPropagation()}>
                    <Checkbox
                      checked={isMulti}
                      onCheckedChange={(checked) => {
                        const next = checked
                          ? [...multiSelectedIds, c.id]
                          : multiSelectedIds.filter((id) => id !== c.id);
                        setMultiSelectedIds(next);
                      }}
                    />
                  </td>
                  {/* Favorite */}
                  <td className="px-2 py-2.5" onClick={(e) => e.stopPropagation()}>
                    <button onClick={() => toggleFavorite(c.id)}>
                      <Star className={cn("h-3.5 w-3.5", c.is_favorite === 1
                        ? "fill-yellow-400 text-yellow-400"
                        : "text-muted-foreground/40 hover:text-muted-foreground"
                      )} />
                    </button>
                  </td>
                  {/* Title */}
                  <td className="px-3 py-2.5 font-medium max-w-[180px]">
                    <div className="flex items-center gap-2">
                      <div className={cn("h-6 w-6 rounded flex items-center justify-center text-white shrink-0", TYPE_BG[c.type])}>
                        {TYPE_ICONS[c.type]}
                      </div>
                      <span className="truncate">{c.title}</span>
                    </div>
                  </td>
                  {/* Type */}
                  {show("type") && (
                    <td className="px-3 py-2.5 text-muted-foreground text-xs">
                      {CREDENTIAL_TYPE_LABELS[c.type]}
                    </td>
                  )}
                  {/* Username */}
                  {show("username") && (
                    <td className="px-3 py-2.5 text-muted-foreground text-xs truncate max-w-[140px]">
                      {c.username ?? c.email ?? "—"}
                    </td>
                  )}
                  {/* Platform */}
                  {show("platform") && (
                    <td className="px-3 py-2.5 text-xs text-muted-foreground truncate">
                      {platform?.name ?? "—"}
                    </td>
                  )}
                  {/* Category — inline edit */}
                  {show("category") && (
                    <td className="px-3 py-2.5 max-w-[112px]">
                      <InlineCategorySelect credId={c.id} categoryId={c.category_id} />
                    </td>
                  )}
                  {/* Tags — inline edit */}
                  {show("tags") && (
                    <td className="px-3 py-2.5">
                      <InlineTagsCell cred={c} />
                    </td>
                  )}
                  {/* Strength */}
                  {show("strength") && (
                    <td className="px-3 py-2.5">
                      {c.strength && (
                        <span className={cn("text-[10px] px-1.5 py-0.5 rounded font-medium",
                          STRENGTH_STYLE[c.strength as keyof typeof STRENGTH_STYLE])}>
                          {STRENGTH_LABEL[c.strength as keyof typeof STRENGTH_LABEL]}
                        </span>
                      )}
                    </td>
                  )}
                  {/* Priority — inline edit */}
                  {show("priority") && (
                    <td className="px-1 py-2.5">
                      <InlinePriorityCell cred={c} />
                    </td>
                  )}
                  {/* Updated at */}
                  {show("updated_at") && (
                    <td className="px-3 py-2.5 text-xs text-muted-foreground whitespace-nowrap">
                      {formatDate(c.updated_at)}
                    </td>
                  )}
                  {/* Actions */}
                  <td className="px-3 py-2.5" onClick={(e) => e.stopPropagation()}>
                    <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <Button size="icon" variant="ghost" className="h-6 w-6"
                        onClick={(e) => { e.stopPropagation(); onEdit(c); }}>
                        <Pencil className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        size="icon"
                        variant={confirmDelete === c.id ? "destructive" : "ghost"}
                        className="h-6 w-6"
                        onClick={(e) => handleDelete(c.id, e)}
                        onBlur={() => setConfirmDelete(null)}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </ScrollArea>
    </div>
  );
}
