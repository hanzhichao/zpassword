"use client";
import { useState, useRef, useEffect } from "react";
import {
  Eye, EyeOff, Copy, Star, Pencil, Trash2,
  Globe, Phone, Mail, Link, Calendar, Tag, Lock,
  Key, Shield, Cpu, Hash, Wifi, FileText,
  Archive, ArchiveRestore, Check, X, ChevronDown,
} from "lucide-react";
import { cn, formatDate } from "@/lib/utils";
import { useStore } from "@/lib/store";
import type { Credential, CredentialType, Priority } from "@/lib/types";
import {
  CREDENTIAL_TYPE_LABELS, PRIORITY_LABELS, PRIORITY_COLORS, PRIORITIES,
} from "@/lib/types";
import { Button } from "./ui/button";
import { Badge } from "./ui/badge";
import { ScrollArea } from "./ui/scroll-area";
import { Separator } from "./ui/separator";
import { Checkbox } from "./ui/checkbox";
import { PlatformAvatar } from "./PlatformAvatar";
import { toast } from "sonner";

// ─── Type helpers ─────────────────────────────────────────────────────────────

const TYPE_ICONS: Record<CredentialType, React.ReactNode> = {
  password: <Lock className="h-5 w-5" />,
  api_key: <Key className="h-5 w-5" />,
  api_secret: <Shield className="h-5 w-5" />,
  private_key: <Cpu className="h-5 w-5" />,
  token: <Hash className="h-5 w-5" />,
  wifi: <Wifi className="h-5 w-5" />,
  note: <FileText className="h-5 w-5" />,
  other: <Globe className="h-5 w-5" />,
};

const TYPE_COLORS: Record<CredentialType, string> = {
  password: "bg-blue-500",
  api_key: "bg-purple-500",
  api_secret: "bg-violet-600",
  private_key: "bg-orange-500",
  token: "bg-green-500",
  wifi: "bg-sky-500",
  note: "bg-yellow-500",
  other: "bg-gray-500",
};

const STRENGTH_COLORS = {
  weak: "text-red-500 bg-red-50 border-red-200",
  average: "text-yellow-600 bg-yellow-50 border-yellow-200",
  strong: "text-green-600 bg-green-50 border-green-200",
};
const STRENGTH_LABELS = { weak: "弱", average: "中等", strong: "强" };

// ─── Secret field ─────────────────────────────────────────────────────────────

function SecretField({ label, value, mono = true }: { label: string; value: string; mono?: boolean }) {
  const [visible, setVisible] = useState(false);
  const copy = () => navigator.clipboard.writeText(value).then(() => toast.success(`已复制 ${label}`));
  return (
    <div className="space-y-1">
      <span className="text-xs font-medium text-muted-foreground uppercase tracking-wide">{label}</span>
      <div className="flex items-center gap-2 group">
        <div className={cn(
          "flex-1 text-sm break-all rounded px-2 py-1.5 bg-muted/50 min-w-0",
          mono && "font-mono",
          !visible && "blur-sm select-none"
        )}>
          {visible ? value : "••••••••••••"}
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => setVisible((v) => !v)}>
            {visible ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
          </Button>
          <Button size="icon" variant="ghost" className="h-7 w-7" onClick={copy}>
            <Copy className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>
    </div>
  );
}

// ─── Text field ───────────────────────────────────────────────────────────────

function TextField({ label, value, icon }: { label: string; value: string; icon?: React.ReactNode }) {
  const copy = () => navigator.clipboard.writeText(value).then(() => toast.success(`已复制 ${label}`));
  return (
    <div className="space-y-1">
      <span className="text-xs font-medium text-muted-foreground uppercase tracking-wide">{label}</span>
      <div className="flex items-center gap-2 group">
        {icon && <span className="text-muted-foreground shrink-0">{icon}</span>}
        <span className="flex-1 text-sm break-all">{value}</span>
        <Button size="icon" variant="ghost"
          className="h-7 w-7 opacity-0 group-hover:opacity-100 transition-opacity shrink-0"
          onClick={copy}>
          <Copy className="h-3.5 w-3.5" />
        </Button>
      </div>
    </div>
  );
}

// ─── Inline category selector ─────────────────────────────────────────────────

function QuickCategory({ credId, categoryId }: { credId: string; categoryId?: string }) {
  const { categories, updateCredential } = useStore();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const cat = categories.find((c) => c.id === categoryId);

  useEffect(() => {
    if (!open) return;
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen((v) => !v)}
        className={cn(
          "flex items-center gap-1 text-xs px-2 py-1 rounded-md border transition-colors",
          cat
            ? "border-border hover:bg-muted text-foreground"
            : "border-dashed border-muted-foreground/40 text-muted-foreground hover:border-primary hover:text-primary"
        )}
      >
        {cat?.name ?? "未分类"}
        <ChevronDown className="h-3 w-3 opacity-60" />
      </button>
      {open && (
        <div className="absolute top-8 left-0 z-30 bg-popover border rounded-lg shadow-lg py-1 min-w-[140px]">
          <button
            className="w-full text-left px-3 py-1.5 text-sm hover:bg-muted text-muted-foreground"
            onClick={async () => {
              await updateCredential(credId, { category_id: "" });
              setOpen(false);
            }}
          >无分类</button>
          {categories.map((c) => (
            <button
              key={c.id}
              className={cn(
                "w-full text-left px-3 py-1.5 text-sm hover:bg-muted flex items-center gap-2",
                c.id === categoryId && "text-primary font-medium"
              )}
              onClick={async () => {
                await updateCredential(credId, { category_id: c.id });
                setOpen(false);
              }}
            >
              {c.id === categoryId && <Check className="h-3.5 w-3.5 shrink-0" />}
              <span>{c.name}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

// ─── Inline priority selector ─────────────────────────────────────────────────

function QuickPriority({ credId, priority }: { credId: string; priority?: Priority | null }) {
  const { updateCredential } = useStore();
  const p = (priority ?? "medium") as Priority;
  return (
    <div className="flex gap-1 flex-wrap">
      {PRIORITIES.map((pr) => (
        <button
          key={pr}
          onClick={() => updateCredential(credId, { priority: pr })}
          className={cn(
            "text-[11px] px-2 py-0.5 rounded border font-medium transition-all",
            pr === p
              ? PRIORITY_COLORS[pr] + " ring-1 ring-offset-1 ring-current"
              : "border-border text-muted-foreground hover:bg-muted"
          )}
        >
          {PRIORITY_LABELS[pr]}
        </button>
      ))}
    </div>
  );
}

// ─── Inline tags editor ───────────────────────────────────────────────────────

function QuickTags({ cred }: { cred: Credential }) {
  const { tags, updateCredential } = useStore();
  const [editing, setEditing] = useState(false);
  const [selected, setSelected] = useState<string[]>([]);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!editing) return;
    setSelected(cred.tags?.map((t) => t.id) ?? []);
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setEditing(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [editing, cred.tags]);

  const handleSave = async () => {
    await updateCredential(cred.id, { tag_ids: selected });
    setEditing(false);
  };

  if (!editing) {
    return (
      <div className="flex flex-wrap gap-1.5 items-center">
        {cred.tags && cred.tags.length > 0
          ? cred.tags.map((t) => (
            <span
              key={t.id}
              className="text-xs px-2.5 py-0.5 rounded-full text-white"
              style={{ backgroundColor: t.color }}
            >
              {t.name}
            </span>
          ))
          : <span className="text-xs text-muted-foreground">未设置</span>
        }
        <button
          onClick={() => setEditing(true)}
          className="text-xs text-muted-foreground hover:text-primary transition-colors ml-1"
          title="编辑标签"
        >
          <Pencil className="h-3 w-3" />
        </button>
      </div>
    );
  }

  return (
    <div ref={ref} className="border rounded-lg p-2 bg-popover shadow-md">
      <div className="space-y-1 max-h-36 overflow-y-auto mb-2">
        {tags.length === 0 && <p className="text-xs text-muted-foreground px-1">暂无标签</p>}
        {tags.map((t) => (
          <label key={t.id} className="flex items-center gap-2 cursor-pointer text-xs p-1 rounded hover:bg-muted">
            <Checkbox
              checked={selected.includes(t.id)}
              onCheckedChange={(checked) =>
                setSelected((prev) => checked ? [...prev, t.id] : prev.filter((id) => id !== t.id))
              }
            />
            <span className="h-2.5 w-2.5 rounded-full shrink-0" style={{ backgroundColor: t.color }} />
            {t.name}
          </label>
        ))}
      </div>
      <div className="flex gap-1.5 border-t pt-2">
        <button
          className="flex-1 text-xs py-1 rounded bg-primary text-primary-foreground hover:bg-primary/90"
          onClick={handleSave}
        >保存</button>
        <button
          className="flex-1 text-xs py-1 rounded border hover:bg-muted"
          onClick={() => setEditing(false)}
        >取消</button>
      </div>
    </div>
  );
}

// ─── Inline notes editor ──────────────────────────────────────────────────────

function QuickNotes({ cred }: { cred: Credential }) {
  const { updateCredential } = useStore();
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState(cred.notes ?? "");

  useEffect(() => {
    if (!editing) setValue(cred.notes ?? "");
  }, [editing, cred.notes]);

  const handleSave = async () => {
    await updateCredential(cred.id, { notes: value });
    setEditing(false);
    toast.success("备注已保存");
  };

  if (!editing) {
    return (
      <div
        className="group flex gap-2 items-start cursor-pointer min-h-[2rem]"
        onClick={() => setEditing(true)}
      >
        <p className={cn(
          "flex-1 text-sm whitespace-pre-wrap",
          cred.notes ? "text-muted-foreground" : "text-muted-foreground/40 italic"
        )}>
          {cred.notes || "点击添加备注…"}
        </p>
        <Pencil className="h-3.5 w-3.5 text-muted-foreground/40 group-hover:text-primary shrink-0 mt-0.5 transition-colors" />
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <textarea
        autoFocus
        value={value}
        onChange={(e) => setValue(e.target.value)}
        rows={4}
        className="w-full text-sm rounded-md border px-3 py-2 bg-background resize-none focus:outline-none focus:ring-1 focus:ring-ring"
        placeholder="备注内容…"
      />
      <div className="flex gap-2">
        <Button size="sm" className="h-7 text-xs" onClick={handleSave}>
          <Check className="h-3.5 w-3.5 mr-1" />保存
        </Button>
        <Button size="sm" variant="ghost" className="h-7 text-xs" onClick={() => setEditing(false)}>
          <X className="h-3.5 w-3.5 mr-1" />取消
        </Button>
      </div>
    </div>
  );
}

// ─── Main Detail component ────────────────────────────────────────────────────

interface CredentialDetailProps {
  credential: Credential;
  onEdit: (c: Credential) => void;
  /** Called instead of built-in toggleArchive — lets parent advance selection */
  onArchive?: (id: string) => void;
}

export function CredentialDetail({ credential: c, onEdit, onArchive }: CredentialDetailProps) {
  const { deleteCredential, toggleFavorite, toggleArchive, platforms, subcategories } = useStore();
  const [confirmDelete, setConfirmDelete] = useState(false);

  const platform = platforms.find((p) => p.id === c.platform_id);
  const subcategory = subcategories.find((s) => s.id === c.subcategory_id);

  const extraFields: Record<string, string> = (() => {
    try { return JSON.parse(c.extra_fields || "{}"); }
    catch { return {}; }
  })();

  const handleDelete = async () => {
    if (!confirmDelete) { setConfirmDelete(true); return; }
    await deleteCredential(c.id);
    setConfirmDelete(false);
  };

  const secretLabel =
    c.type === "api_key" ? "API Key" :
    c.type === "api_secret" ? "API Secret" :
    c.type === "private_key" ? "Private Key" :
    c.type === "token" ? "Token" :
    c.type === "wifi" ? "WiFi 密码" :
    c.type === "note" ? "内容" : "密码";

  return (
    <div className="flex-1 flex flex-col h-full overflow-hidden">

      {/* ── Header ── */}
      <div className="px-5 pt-5 pb-4 border-b shrink-0">
        <div className="flex items-start gap-3">
          <div className={cn("h-11 w-11 rounded-xl flex items-center justify-center text-white shrink-0", TYPE_COLORS[c.type])}>
            {TYPE_ICONS[c.type]}
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-base font-semibold leading-tight truncate">{c.title}</h1>
              {c.strength && (
                <span className={cn("text-[11px] px-1.5 py-0.5 rounded-full border font-medium",
                  STRENGTH_COLORS[c.strength as keyof typeof STRENGTH_COLORS])}>
                  {STRENGTH_LABELS[c.strength as keyof typeof STRENGTH_LABELS]}
                </span>
              )}
              {c.is_archived === 1 && (
                <span className="text-[11px] px-1.5 py-0.5 rounded-full border border-amber-300 bg-amber-50 text-amber-700 font-medium">
                  已归档
                </span>
              )}
            </div>
            <div className="flex items-center gap-1.5 mt-1 flex-wrap">
              <Badge variant="secondary" className="text-xs">{CREDENTIAL_TYPE_LABELS[c.type]}</Badge>
              {platform && (
                <Badge variant="outline" className="text-xs flex items-center gap-1 pl-0.5">
                  <PlatformAvatar name={platform.name} size="xs" className="rounded" />
                  {platform.name}
                </Badge>
              )}
              {subcategory && <Badge variant="outline" className="text-xs">{subcategory.name}</Badge>}
            </div>
          </div>
          {/* Actions */}
          <div className="flex items-center gap-0.5 shrink-0">
            <Button size="icon" variant="ghost" className="h-8 w-8"
              onClick={() => toggleFavorite(c.id)}
              title={c.is_favorite ? "取消收藏" : "收藏"}>
              <Star className={cn("h-4 w-4", c.is_favorite === 1 && "text-yellow-500 fill-yellow-500")} />
            </Button>
            <Button size="icon" variant="ghost" className="h-8 w-8"
              onClick={() => onArchive ? onArchive(c.id) : toggleArchive(c.id)}
              title={c.is_archived === 1 ? "取消归档" : "归档"}>
              {c.is_archived === 1
                ? <ArchiveRestore className="h-4 w-4" />
                : <Archive className="h-4 w-4" />}
            </Button>
            <Button size="icon" variant="ghost" className="h-8 w-8"
              onClick={() => onEdit(c)} title="完整编辑">
              <Pencil className="h-4 w-4" />
            </Button>
            <Button
              size="icon"
              variant={confirmDelete ? "destructive" : "ghost"}
              className="h-8 w-8"
              onClick={handleDelete}
              onBlur={() => setConfirmDelete(false)}
              title={confirmDelete ? "确认删除" : "删除"}
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>

      <ScrollArea className="flex-1">
        <div className="p-5 space-y-5">

          {/* ── Credentials / secret fields ── */}
          <div className="space-y-4">
            {c.username && <TextField label="用户名" value={c.username} />}
            {c.email    && <TextField label="邮箱" value={c.email} icon={<Mail className="h-3.5 w-3.5" />} />}
            {c.phone    && <TextField label="手机号" value={c.phone} icon={<Phone className="h-3.5 w-3.5" />} />}
            {c.secret   && <SecretField label={secretLabel} value={c.secret} />}
            {Object.entries(extraFields).map(([key, val]) =>
              val ? <SecretField key={key} label={key} value={val} /> : null
            )}
            {c.url && (
              <div className="space-y-1">
                <span className="text-xs font-medium text-muted-foreground uppercase tracking-wide">网址</span>
                <div className="flex items-center gap-2 group">
                  <Link className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                  <a href={c.url} target="_blank" rel="noopener noreferrer"
                    className="text-sm text-blue-500 hover:underline truncate flex-1">
                    {c.url}
                  </a>
                  <Button size="icon" variant="ghost"
                    className="h-7 w-7 opacity-0 group-hover:opacity-100 transition-opacity"
                    onClick={() => navigator.clipboard.writeText(c.url!).then(() => toast.success("已复制网址"))}>
                    <Copy className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            )}
          </div>

          <Separator />

          {/* ── Quick Edit ── */}
          <div className="space-y-4">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">快速编辑</p>

            {/* Category */}
            <div className="flex items-start gap-3">
              <span className="text-xs text-muted-foreground w-14 shrink-0 pt-1">分类</span>
              <QuickCategory credId={c.id} categoryId={c.category_id} />
            </div>

            {/* Priority */}
            <div className="flex items-start gap-3">
              <span className="text-xs text-muted-foreground w-14 shrink-0 pt-1">优先级</span>
              <QuickPriority credId={c.id} priority={c.priority} />
            </div>

            {/* Tags */}
            <div className="flex items-start gap-3">
              <span className="text-xs text-muted-foreground w-14 shrink-0 pt-1">
                <Tag className="h-3.5 w-3.5 inline mr-0.5" />标签
              </span>
              <div className="flex-1 min-w-0">
                <QuickTags cred={c} />
              </div>
            </div>

            {/* Notes */}
            <div className="flex items-start gap-3">
              <span className="text-xs text-muted-foreground w-14 shrink-0 pt-0.5">备注</span>
              <div className="flex-1 min-w-0">
                <QuickNotes cred={c} />
              </div>
            </div>
          </div>

          {/* ── Bound contacts ── */}
          {c.contacts && c.contacts.length > 0 && (
            <>
              <Separator />
              <div className="space-y-2">
                <span className="text-xs font-medium text-muted-foreground uppercase tracking-wide">绑定联系方式</span>
                {c.contacts.map((ct) => (
                  <div key={ct.id} className="flex items-center gap-2 text-sm">
                    {ct.type === "phone"
                      ? <Phone className="h-3.5 w-3.5 text-muted-foreground" />
                      : <Mail className="h-3.5 w-3.5 text-muted-foreground" />}
                    <span>{ct.value}</span>
                    {ct.label && <span className="text-muted-foreground text-xs">({ct.label})</span>}
                  </div>
                ))}
              </div>
            </>
          )}

          {/* ── Meta ── */}
          <Separator />
          <div className="space-y-1.5 text-xs text-muted-foreground">
            <div className="flex items-center gap-2">
              <Calendar className="h-3.5 w-3.5" />
              <span>创建于 {formatDate(c.created_at)}</span>
            </div>
            <div className="flex items-center gap-2">
              <Calendar className="h-3.5 w-3.5" />
              <span>修改于 {formatDate(c.updated_at)}</span>
            </div>
          </div>

        </div>
      </ScrollArea>
    </div>
  );
}

// ─── Empty state ──────────────────────────────────────────────────────────────

export function EmptyDetail() {
  return (
    <div className="flex-1 flex items-center justify-center">
      <div className="text-center">
        <Lock className="h-16 w-16 text-muted-foreground/20 mx-auto mb-4" />
        <p className="text-muted-foreground text-sm">选择一条记录查看详情</p>
        <p className="text-muted-foreground/50 text-xs mt-1">Ctrl/Shift 点击可多选</p>
      </div>
    </div>
  );
}
