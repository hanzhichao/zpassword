"use client";
import { useMemo } from "react";
import { Lock, Key, Shield, Cpu, Hash, Wifi, FileText, Globe, Star } from "lucide-react";
import { cn } from "@/lib/utils";
import { useStore, useFilteredCredentials } from "@/lib/store";
import type { Credential, CredentialType } from "@/lib/types";
import { CREDENTIAL_TYPE_LABELS, PRIORITY_LABELS, PRIORITY_COLORS } from "@/lib/types";
import type { Priority } from "@/lib/types";
import { ScrollArea } from "./ui/scroll-area";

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
  weak: "text-red-600 bg-red-50 border-red-200",
  average: "text-yellow-700 bg-yellow-50 border-yellow-200",
  strong: "text-green-700 bg-green-50 border-green-200",
};
const STRENGTH_LABEL = { weak: "弱", average: "中等", strong: "强" };

function CredCard({
  c, multiSelected, onClick,
}: {
  c: Credential;
  multiSelected: boolean;
  onClick: (e: React.MouseEvent) => void;
}) {
  const subtitle = c.username ?? c.email ?? c.url ?? "";
  return (
    <button
      onClick={onClick}
      className={cn(
        "relative group text-left border rounded-xl p-4 bg-card hover:bg-accent/50 hover:shadow-md transition-all flex flex-col gap-3 cursor-pointer",
        multiSelected && "ring-2 ring-primary bg-primary/5 border-primary/40"
      )}
    >
      {/* Multi-select checkmark */}
      {multiSelected && (
        <div className="absolute top-2 right-2 h-5 w-5 rounded-full bg-primary flex items-center justify-center shadow">
          <svg className="h-3 w-3 text-white" viewBox="0 0 12 12" fill="none">
            <path d="M2 6l3 3 5-5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </div>
      )}

      {/* Header row */}
      <div className="flex items-start gap-3">
        <div className={cn("h-10 w-10 rounded-xl flex items-center justify-center text-white shrink-0 shadow-sm", TYPE_BG[c.type])}>
          {TYPE_ICONS[c.type]}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1">
            <p className="font-semibold text-sm leading-tight truncate">{c.title}</p>
            {c.is_favorite === 1 && (
              <Star className="h-3.5 w-3.5 text-yellow-500 fill-yellow-500 shrink-0" />
            )}
          </div>
          <p className="text-xs text-muted-foreground mt-0.5">{CREDENTIAL_TYPE_LABELS[c.type]}</p>
        </div>
        <div className="flex flex-col items-end gap-1 shrink-0">
          {c.strength && (
            <span className={cn("text-[10px] px-1.5 py-0.5 rounded border font-medium",
              STRENGTH_STYLE[c.strength as keyof typeof STRENGTH_STYLE])}>
              {STRENGTH_LABEL[c.strength as keyof typeof STRENGTH_LABEL]}
            </span>
          )}
          {c.priority && c.priority !== "medium" && (
            <span className={cn(
              "text-[10px] px-1.5 py-0.5 rounded border font-medium",
              PRIORITY_COLORS[c.priority as Priority]
            )}>
              {PRIORITY_LABELS[c.priority as Priority]}
            </span>
          )}
        </div>
      </div>

      {subtitle && (
        <p className="text-xs text-muted-foreground truncate -mt-1">{subtitle}</p>
      )}

      {c.tags && c.tags.length > 0 && (
        <div className="flex flex-wrap gap-1">
          {c.tags.slice(0, 3).map((t) => (
            <span
              key={t.id}
              className="text-[10px] px-2 py-0.5 rounded-full text-white leading-none"
              style={{ backgroundColor: t.color }}
            >
              {t.name}
            </span>
          ))}
          {c.tags.length > 3 && (
            <span className="text-[10px] text-muted-foreground">+{c.tags.length - 3}</span>
          )}
        </div>
      )}
    </button>
  );
}

interface CredentialCardsProps {
  onCardClick: (c: Credential) => void;
}

export function CredentialCards({ onCardClick }: CredentialCardsProps) {
  const {
    categories,
    multiSelectedIds, setMultiSelectedIds, lastMultiSelectedId,
  } = useStore();
  const filtered = useFilteredCredentials();

  const groups = useMemo(() => {
    const map = new Map<string, { label: string; items: Credential[] }>();
    map.set("__none__", { label: "未分类", items: [] });
    for (const cat of categories) {
      map.set(cat.id, { label: cat.name, items: [] });
    }
    for (const c of filtered) {
      const key = c.category_id ?? "__none__";
      if (!map.has(key)) map.set(key, { label: "未分类", items: [] });
      map.get(key)!.items.push(c);
    }
    return Array.from(map.entries())
      .filter(([, g]) => g.items.length > 0)
      .sort(([a], [b]) => {
        if (a === "__none__") return 1;
        if (b === "__none__") return -1;
        return 0;
      });
  }, [filtered, categories]);

  const handleClick = (c: Credential, e: React.MouseEvent) => {
    if (e.ctrlKey || e.metaKey) {
      const next = multiSelectedIds.includes(c.id)
        ? multiSelectedIds.filter((id) => id !== c.id)
        : [...multiSelectedIds, c.id];
      setMultiSelectedIds(next);
    } else if (e.shiftKey && lastMultiSelectedId) {
      const ids = filtered.map((x) => x.id);
      const from = ids.indexOf(lastMultiSelectedId);
      const to = ids.indexOf(c.id);
      if (from !== -1 && to !== -1) {
        const [lo, hi] = from < to ? [from, to] : [to, from];
        const rangeIds = ids.slice(lo, hi + 1);
        const merged = Array.from(new Set([...multiSelectedIds, ...rangeIds]));
        setMultiSelectedIds(merged);
      }
    } else if (multiSelectedIds.length > 0) {
      // Already in multi-select mode: toggle
      const next = multiSelectedIds.includes(c.id)
        ? multiSelectedIds.filter((id) => id !== c.id)
        : [...multiSelectedIds, c.id];
      setMultiSelectedIds(next);
    } else {
      onCardClick(c);
    }
  };

  if (filtered.length === 0) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <div className="text-center">
          <Lock className="h-14 w-14 text-muted-foreground/20 mx-auto mb-3" />
          <p className="text-muted-foreground text-sm">暂无记录</p>
        </div>
      </div>
    );
  }

  return (
    <ScrollArea className="flex-1">
      <div className="p-5 space-y-8">
        {multiSelectedIds.length > 0 && (
          <div className="text-xs text-primary font-medium -mb-4">
            已选 {multiSelectedIds.length} 条 · Ctrl/Shift 继续选，再次点击取消
          </div>
        )}
        {groups.map(([key, group]) => (
          <section key={key}>
            <div className="flex items-center gap-3 mb-4">
              <h2 className="text-sm font-semibold text-foreground">{group.label}</h2>
              <div className="flex-1 h-px bg-border" />
              <span className="text-xs text-muted-foreground">{group.items.length} 条</span>
            </div>
            <div className="grid gap-3" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))" }}>
              {group.items.map((c) => (
                <CredCard
                  key={c.id}
                  c={c}
                  multiSelected={multiSelectedIds.includes(c.id)}
                  onClick={(e) => handleClick(c, e)}
                />
              ))}
            </div>
          </section>
        ))}
      </div>
    </ScrollArea>
  );
}
