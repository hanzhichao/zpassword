"use client";
import { useState } from "react";
import {
  Key, Star, Lock, Globe, Folder, Tag, Phone,
  ChevronDown, ChevronRight, Plus, Wifi, FileText,
  Cpu, Hash, Mail, Shield, Archive, LayoutDashboard,
} from "lucide-react";
import { PlatformAvatar } from "./PlatformAvatar";
import { Logo } from "./Logo";
import { cn } from "@/lib/utils";
import { useStore } from "@/lib/store";
import type { CredentialType, SidebarFilter } from "@/lib/types";
import { CREDENTIAL_TYPE_LABELS } from "@/lib/types";
import { ScrollArea } from "./ui/scroll-area";
import { Separator } from "./ui/separator";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "./ui/dialog";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Label } from "./ui/label";

const TYPE_ICONS: Record<CredentialType, React.ReactNode> = {
  password: <Lock className="h-4 w-4" />,
  api_key: <Key className="h-4 w-4" />,
  api_secret: <Shield className="h-4 w-4" />,
  private_key: <Cpu className="h-4 w-4" />,
  token: <Hash className="h-4 w-4" />,
  wifi: <Wifi className="h-4 w-4" />,
  note: <FileText className="h-4 w-4" />,
  other: <Globe className="h-4 w-4" />,
};

const CREDENTIAL_TYPES: CredentialType[] = [
  "password", "api_key", "api_secret", "private_key", "token", "wifi", "note", "other",
];

// ─── Sub-components ───────────────────────────────────────────────────────────

interface SectionHeaderProps {
  label: string;
  collapsed: boolean;
  onToggle: () => void;
  onAdd?: () => void;
}

function SectionHeader({ label, collapsed, onToggle, onAdd }: SectionHeaderProps) {
  return (
    <div className="flex items-center group px-1 pt-3 pb-0.5">
      <button
        onClick={onToggle}
        className="flex items-center gap-1 flex-1 min-w-0 px-2 py-0.5 rounded text-left hover:bg-accent/50 transition-colors"
      >
        {collapsed
          ? <ChevronRight className="h-3 w-3 shrink-0 text-muted-foreground" />
          : <ChevronDown className="h-3 w-3 shrink-0 text-muted-foreground" />}
        <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider truncate">
          {label}
        </span>
      </button>
      {onAdd && (
        <button
          onClick={(e) => { e.stopPropagation(); onAdd(); }}
          className="opacity-0 group-hover:opacity-100 p-1 rounded text-muted-foreground hover:text-foreground hover:bg-accent/50 transition-all shrink-0"
        >
          <Plus className="h-3.5 w-3.5" />
        </button>
      )}
    </div>
  );
}

interface NavItemProps {
  icon?: React.ReactNode;
  label: string;
  count?: number;
  active?: boolean;
  onClick: () => void;
  indent?: boolean;
}

function NavItem({ icon, label, count, active, onClick, indent }: NavItemProps) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "w-full flex items-center gap-2 px-3 py-1.5 text-sm rounded-md transition-colors text-left",
        indent && "pl-7",
        active
          ? "bg-accent text-accent-foreground font-medium"
          : "text-muted-foreground hover:text-foreground hover:bg-accent/50"
      )}
    >
      {icon && <span className="shrink-0 opacity-70">{icon}</span>}
      <span className="flex-1 truncate">{label}</span>
      {count !== undefined && (
        <span className="text-xs bg-muted rounded-full px-1.5 py-0.5 min-w-[20px] text-center shrink-0">
          {count}
        </span>
      )}
    </button>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────

export function Sidebar() {
  const { filter, setFilter, credentials, platforms, categories, subcategories, tags, contacts } = useStore();
  const { createPlatform, createCategory, createSubcategory, createTag } = useStore();

  // Section collapse state — all expanded by default
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({
    types: false,
    platforms: false,
    categories: false,
    tags: false,
    contacts: false,
  });
  const toggle = (key: string) =>
    setCollapsed((prev) => ({ ...prev, [key]: !prev[key] }));

  // Expanded category rows (for sub-categories)
  const [expandedCategories, setExpandedCategories] = useState<Set<string>>(new Set());
  const toggleCategory = (id: string) =>
    setExpandedCategories((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });

  // Dialogs
  const [addPlatformOpen, setAddPlatformOpen] = useState(false);
  const [addCategoryOpen, setAddCategoryOpen] = useState(false);
  const [addSubcategoryOpen, setAddSubcategoryOpen] = useState<string | null>(null);
  const [addTagOpen, setAddTagOpen] = useState(false);
  const [inputVal, setInputVal] = useState("");
  const [inputVal2, setInputVal2] = useState("");

  const isActive = (f: SidebarFilter) => JSON.stringify(filter) === JSON.stringify(f);

  const active = credentials.filter((c) => !c.is_archived);
  const archived = credentials.filter((c) => c.is_archived === 1);

  const countFor = (f: SidebarFilter): number => {
    switch (f.kind) {
      case "all": return active.length;
      case "favorites": return active.filter((c) => c.is_favorite === 1).length;
      case "archived": return archived.length;
      case "type": return active.filter((c) => c.type === f.value).length;
      case "platform": return active.filter((c) => c.platform_id === f.id).length;
      case "category": return active.filter((c) => c.category_id === f.id).length;
      case "subcategory": return active.filter((c) => c.subcategory_id === f.id).length;
      case "tag": return active.filter((c) => c.tags?.some((t) => t.id === f.id)).length;
      case "contact": return active.filter((c) => c.contacts?.some((ct) => ct.id === f.id)).length;
      default: return 0;
    }
  };

  // Dialog handlers
  const handleAddPlatform = async () => {
    if (!inputVal.trim()) return;
    await createPlatform(inputVal.trim(), inputVal2.trim() || undefined);
    setInputVal(""); setInputVal2(""); setAddPlatformOpen(false);
  };
  const handleAddCategory = async () => {
    if (!inputVal.trim()) return;
    await createCategory(inputVal.trim());
    setInputVal(""); setAddCategoryOpen(false);
  };
  const handleAddSubcategory = async () => {
    if (!inputVal.trim() || !addSubcategoryOpen) return;
    await createSubcategory(addSubcategoryOpen, inputVal.trim());
    setInputVal(""); setAddSubcategoryOpen(null);
  };
  const handleAddTag = async () => {
    if (!inputVal.trim()) return;
    await createTag(inputVal.trim(), inputVal2 || "#6366f1");
    setInputVal(""); setInputVal2(""); setAddTagOpen(false);
  };

  return (
    <>
      <aside className="w-52 shrink-0 border-r bg-muted/30 flex flex-col h-full">
        {/* App header */}
        <div className="p-3 border-b">
          <div className="px-1">
            <Logo />
          </div>
        </div>

        <ScrollArea className="flex-1">
          <div className="py-2 px-2">

            {/* Dashboard */}
            <NavItem
              icon={<LayoutDashboard className="h-4 w-4" />}
              label="仪表盘"
              active={isActive({ kind: "dashboard" })}
              onClick={() => setFilter({ kind: "dashboard" })}
            />

            <Separator className="my-2" />

            {/* All / Favorites */}
            <NavItem
              icon={<Globe className="h-4 w-4" />}
              label="所有条目"
              count={countFor({ kind: "all" })}
              active={isActive({ kind: "all" })}
              onClick={() => setFilter({ kind: "all" })}
            />
            <NavItem
              icon={<Star className="h-4 w-4" />}
              label="收藏夹"
              count={countFor({ kind: "favorites" })}
              active={isActive({ kind: "favorites" })}
              onClick={() => setFilter({ kind: "favorites" })}
            />
            <NavItem
              icon={<Archive className="h-4 w-4" />}
              label="已归档"
              count={countFor({ kind: "archived" })}
              active={isActive({ kind: "archived" })}
              onClick={() => setFilter({ kind: "archived" })}
            />

            <Separator className="my-2" />

            {/* ── Types ── */}
            <SectionHeader
              label="类型"
              collapsed={collapsed.types}
              onToggle={() => toggle("types")}
            />
            {!collapsed.types && (
              <div className="mt-0.5">
                {CREDENTIAL_TYPES.map((type) => (
                  <NavItem
                    key={type}
                    icon={TYPE_ICONS[type]}
                    label={CREDENTIAL_TYPE_LABELS[type]}
                    count={countFor({ kind: "type", value: type })}
                    active={isActive({ kind: "type", value: type })}
                    onClick={() => setFilter({ kind: "type", value: type })}
                  />
                ))}
              </div>
            )}

            {/* ── Platforms ── */}
            <SectionHeader
              label="平台"
              collapsed={collapsed.platforms}
              onToggle={() => toggle("platforms")}
              onAdd={() => setAddPlatformOpen(true)}
            />
            {!collapsed.platforms && (
              <div className="mt-0.5">
                {platforms.filter((p) => countFor({ kind: "platform", id: p.id }) > 0).length === 0
                  ? <p className="px-3 py-1 text-xs text-muted-foreground">暂无平台</p>
                  : platforms
                    .filter((p) => countFor({ kind: "platform", id: p.id }) > 0)
                    .map((p) => (
                    <NavItem
                      key={p.id}
                      icon={<PlatformAvatar name={p.name} size="xs" />}
                      label={p.name}
                      count={countFor({ kind: "platform", id: p.id })}
                      active={isActive({ kind: "platform", id: p.id })}
                      onClick={() => setFilter({ kind: "platform", id: p.id })}
                    />
                  ))
                }
              </div>
            )}

            {/* ── Categories ── */}
            <SectionHeader
              label="分类"
              collapsed={collapsed.categories}
              onToggle={() => toggle("categories")}
              onAdd={() => setAddCategoryOpen(true)}
            />
            {!collapsed.categories && (
              <div className="mt-0.5">
                {categories.length === 0
                  ? <p className="px-3 py-1 text-xs text-muted-foreground">暂无分类</p>
                  : categories.map((cat) => {
                    const subs = subcategories.filter((s) => s.category_id === cat.id);
                    const expanded = expandedCategories.has(cat.id);
                    return (
                      <div key={cat.id}>
                        <div className="flex items-center group">
                          {/* Expand sub-categories */}
                          <button
                            onClick={() => toggleCategory(cat.id)}
                            className="p-1 text-muted-foreground hover:text-foreground"
                          >
                            {subs.length > 0
                              ? expanded ? <ChevronDown className="h-3 w-3" /> : <ChevronRight className="h-3 w-3" />
                              : <span className="h-3 w-3 block" />}
                          </button>
                          <button
                            onClick={() => setFilter({ kind: "category", id: cat.id })}
                            className={cn(
                              "flex-1 flex items-center gap-2 px-1 py-1.5 text-sm rounded-md transition-colors text-left truncate",
                              isActive({ kind: "category", id: cat.id })
                                ? "text-foreground font-medium"
                                : "text-muted-foreground hover:text-foreground"
                            )}
                          >
                            <Folder className="h-4 w-4 shrink-0 opacity-70" />
                            <span className="flex-1 truncate">{cat.name}</span>
                            <span className="text-xs shrink-0">{countFor({ kind: "category", id: cat.id })}</span>
                          </button>
                          <button
                            onClick={() => setAddSubcategoryOpen(cat.id)}
                            className="opacity-0 group-hover:opacity-100 p-1 text-muted-foreground hover:text-foreground transition-all"
                          >
                            <Plus className="h-3 w-3" />
                          </button>
                        </div>
                        {expanded && subs.map((sub) => (
                          <NavItem
                            key={sub.id}
                            label={sub.name}
                            count={countFor({ kind: "subcategory", id: sub.id })}
                            active={isActive({ kind: "subcategory", id: sub.id })}
                            onClick={() => setFilter({ kind: "subcategory", id: sub.id })}
                            indent
                          />
                        ))}
                      </div>
                    );
                  })
                }
              </div>
            )}

            {/* ── Tags ── */}
            <SectionHeader
              label="标签"
              collapsed={collapsed.tags}
              onToggle={() => toggle("tags")}
              onAdd={() => setAddTagOpen(true)}
            />
            {!collapsed.tags && (
              <div className="mt-0.5">
                {tags.length === 0
                  ? <p className="px-3 py-1 text-xs text-muted-foreground">暂无标签</p>
                  : tags.map((t) => (
                    <NavItem
                      key={t.id}
                      icon={<span className="h-3 w-3 rounded-full shrink-0 block" style={{ backgroundColor: t.color }} />}
                      label={t.name}
                      count={countFor({ kind: "tag", id: t.id })}
                      active={isActive({ kind: "tag", id: t.id })}
                      onClick={() => setFilter({ kind: "tag", id: t.id })}
                    />
                  ))
                }
              </div>
            )}

            {/* ── Contacts ── */}
            <SectionHeader
              label="联系方式"
              collapsed={collapsed.contacts}
              onToggle={() => toggle("contacts")}
            />
            {!collapsed.contacts && (
              <div className="mt-0.5">
                {contacts.length === 0
                  ? <p className="px-3 py-1 text-xs text-muted-foreground">暂无联系方式</p>
                  : contacts.map((c) => (
                    <NavItem
                      key={c.id}
                      icon={c.type === "phone"
                        ? <Phone className="h-4 w-4" />
                        : <Mail className="h-4 w-4" />}
                      label={c.value}
                      count={countFor({ kind: "contact", id: c.id })}
                      active={isActive({ kind: "contact", id: c.id })}
                      onClick={() => setFilter({ kind: "contact", id: c.id })}
                    />
                  ))
                }
              </div>
            )}

          </div>
        </ScrollArea>
      </aside>

      {/* ── Dialogs ── */}
      <Dialog open={addPlatformOpen} onOpenChange={setAddPlatformOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader><DialogTitle>添加平台</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1">
              <Label>平台名称</Label>
              <Input value={inputVal} onChange={(e) => setInputVal(e.target.value)} placeholder="e.g. Google"
                onKeyDown={(e) => e.key === "Enter" && handleAddPlatform()} />
            </div>
            <div className="space-y-1">
              <Label>网址 (可选)</Label>
              <Input value={inputVal2} onChange={(e) => setInputVal2(e.target.value)} placeholder="https://..." />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAddPlatformOpen(false)}>取消</Button>
            <Button onClick={handleAddPlatform}>添加</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={addCategoryOpen} onOpenChange={setAddCategoryOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader><DialogTitle>添加分类</DialogTitle></DialogHeader>
          <div className="space-y-1">
            <Label>分类名称</Label>
            <Input value={inputVal} onChange={(e) => setInputVal(e.target.value)} placeholder="e.g. 工作"
              onKeyDown={(e) => e.key === "Enter" && handleAddCategory()} />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAddCategoryOpen(false)}>取消</Button>
            <Button onClick={handleAddCategory}>添加</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!addSubcategoryOpen} onOpenChange={(o) => !o && setAddSubcategoryOpen(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader><DialogTitle>添加子分类</DialogTitle></DialogHeader>
          <div className="space-y-1">
            <Label>子分类名称</Label>
            <Input value={inputVal} onChange={(e) => setInputVal(e.target.value)} placeholder="e.g. 开发工具"
              onKeyDown={(e) => e.key === "Enter" && handleAddSubcategory()} />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAddSubcategoryOpen(null)}>取消</Button>
            <Button onClick={handleAddSubcategory}>添加</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={addTagOpen} onOpenChange={setAddTagOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader><DialogTitle>添加标签</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1">
              <Label>标签名称</Label>
              <Input value={inputVal} onChange={(e) => setInputVal(e.target.value)} placeholder="e.g. 重要"
                onKeyDown={(e) => e.key === "Enter" && handleAddTag()} />
            </div>
            <div className="space-y-1">
              <Label>颜色</Label>
              <div className="flex items-center gap-2">
                <input type="color" value={inputVal2 || "#6366f1"}
                  onChange={(e) => setInputVal2(e.target.value)}
                  className="h-9 w-16 cursor-pointer rounded border border-input" />
                <span className="text-sm text-muted-foreground">{inputVal2 || "#6366f1"}</span>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAddTagOpen(false)}>取消</Button>
            <Button onClick={handleAddTag}>添加</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
