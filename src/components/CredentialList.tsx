"use client";
import { useMemo } from "react";
import { Lock, Key, Shield, Cpu, Hash, Wifi, FileText, Globe, Star } from "lucide-react";
import { cn } from "@/lib/utils";
import { useStore, useFilteredCredentials } from "@/lib/store";
import type { Credential, CredentialType } from "@/lib/types";
import { CREDENTIAL_TYPE_LABELS } from "@/lib/types";
import { ScrollArea } from "./ui/scroll-area";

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

function CredentialCard({
  credential, selected, multiSelected, onClick,
}: {
  credential: Credential;
  selected: boolean;
  multiSelected: boolean;
  onClick: (e: React.MouseEvent) => void;
}) {
  const subtitle = credential.username ?? credential.email ?? credential.url ?? "";
  return (
    <button
      onClick={onClick}
      className={cn(
        "w-full flex items-center gap-3 px-3 py-3 text-left transition-colors border-b border-border/50",
        multiSelected
          ? "bg-primary/10 border-l-2 border-l-primary"
          : selected
          ? "bg-accent"
          : "hover:bg-accent/50"
      )}
    >
      <div className={cn(
        "h-9 w-9 rounded-lg flex items-center justify-center text-white shrink-0",
        TYPE_COLORS[credential.type],
        multiSelected && "ring-2 ring-primary ring-offset-1"
      )}>
        {TYPE_ICONS[credential.type]}
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-1.5">
          <span className="font-medium text-sm truncate">{credential.title}</span>
          {credential.is_favorite === 1 && (
            <Star className="h-3 w-3 text-yellow-500 fill-yellow-500 shrink-0" />
          )}
        </div>
        {subtitle && <p className="text-xs text-muted-foreground truncate">{subtitle}</p>}
        {credential.tags && credential.tags.length > 0 && (
          <div className="flex gap-1 mt-0.5 flex-wrap">
            {credential.tags.slice(0, 2).map((t) => (
              <span key={t.id} className="text-[10px] px-1.5 py-0.5 rounded-full text-white leading-none"
                style={{ backgroundColor: t.color }}>
                {t.name}
              </span>
            ))}
            {credential.tags.length > 2 && (
              <span className="text-[10px] text-muted-foreground">+{credential.tags.length - 2}</span>
            )}
          </div>
        )}
      </div>
      <span className="text-[10px] text-muted-foreground shrink-0">{CREDENTIAL_TYPE_LABELS[credential.type]}</span>
    </button>
  );
}

export function CredentialList() {
  const {
    selectedId, selectCredential,
    multiSelectedIds, setMultiSelectedIds, lastMultiSelectedId,
  } = useStore();
  const filtered = useFilteredCredentials();

  const grouped = useMemo(() => {
    const map = new Map<string, Credential[]>();
    for (const c of filtered) {
      const letter = c.title[0]?.toUpperCase() ?? "#";
      const key = /[A-Z]/.test(letter) ? letter : "#";
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(c);
    }
    return Array.from(map.entries()).sort(([a], [b]) => a.localeCompare(b));
  }, [filtered]);

  const handleClick = (c: Credential, e: React.MouseEvent) => {
    if (e.ctrlKey || e.metaKey) {
      // Ctrl/Cmd: toggle individual
      const next = multiSelectedIds.includes(c.id)
        ? multiSelectedIds.filter((id) => id !== c.id)
        : [...multiSelectedIds, c.id];
      setMultiSelectedIds(next);
    } else if (e.shiftKey && lastMultiSelectedId) {
      // Shift: select range in filtered order
      const ids = filtered.map((x) => x.id);
      const from = ids.indexOf(lastMultiSelectedId);
      const to = ids.indexOf(c.id);
      if (from !== -1 && to !== -1) {
        const [lo, hi] = from < to ? [from, to] : [to, from];
        const rangeIds = ids.slice(lo, hi + 1);
        const merged = Array.from(new Set([...multiSelectedIds, ...rangeIds]));
        setMultiSelectedIds(merged);
      }
    } else {
      // Plain click: single select (clear multi)
      setMultiSelectedIds([]);
      selectCredential(c.id);
    }
  };

  return (
    <div className="w-64 shrink-0 border-r flex flex-col h-full">
      {multiSelectedIds.length > 0 && (
        <div className="px-3 py-1.5 text-xs text-primary font-medium bg-primary/5 border-b">
          已选 {multiSelectedIds.length} 条 · Ctrl/Shift 继续选
        </div>
      )}
      <ScrollArea className="flex-1">
        {filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 px-4 text-center">
            <Lock className="h-10 w-10 text-muted-foreground/30 mb-3" />
            <p className="text-sm text-muted-foreground">暂无记录</p>
          </div>
        ) : (
          grouped.map(([letter, creds]) => (
            <div key={letter}>
              <div className="px-3 py-1 text-xs font-semibold text-muted-foreground bg-muted/30 border-b border-border/50 sticky top-0 z-10">
                {letter}
              </div>
              {creds.map((c) => (
                <CredentialCard
                  key={c.id}
                  credential={c}
                  selected={selectedId === c.id}
                  multiSelected={multiSelectedIds.includes(c.id)}
                  onClick={(e) => handleClick(c, e)}
                />
              ))}
            </div>
          ))
        )}
      </ScrollArea>
    </div>
  );
}
