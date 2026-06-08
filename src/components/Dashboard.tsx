"use client";
import { useMemo } from "react";
import {
  Shield, Star, Archive, Globe, Key, Lock, Hash, Wifi,
  FileText, Cpu, TrendingUp, Clock, Tag, Folder,
} from "lucide-react";
import { useStore } from "@/lib/store";
import { CREDENTIAL_TYPE_LABELS, PRIORITY_LABELS, PRIORITY_COLORS, PRIORITIES } from "@/lib/types";
import type { CredentialType, Priority } from "@/lib/types";
import { formatDate } from "@/lib/utils";
import { cn } from "@/lib/utils";
import { ScrollArea } from "./ui/scroll-area";
import { Separator } from "./ui/separator";
import { PlatformAvatar } from "./PlatformAvatar";

// ─── Type icons & colors ──────────────────────────────────────────────────────
const TYPE_ICONS: Record<CredentialType, React.ReactNode> = {
  password:    <Lock className="h-4 w-4" />,
  api_key:     <Key className="h-4 w-4" />,
  api_secret:  <Shield className="h-4 w-4" />,
  private_key: <Cpu className="h-4 w-4" />,
  token:       <Hash className="h-4 w-4" />,
  wifi:        <Wifi className="h-4 w-4" />,
  note:        <FileText className="h-4 w-4" />,
  other:       <Globe className="h-4 w-4" />,
};
const TYPE_BG: Record<CredentialType, string> = {
  password:    "bg-blue-500",
  api_key:     "bg-purple-500",
  api_secret:  "bg-violet-600",
  private_key: "bg-orange-500",
  token:       "bg-green-500",
  wifi:        "bg-sky-500",
  note:        "bg-yellow-500",
  other:       "bg-gray-500",
};

// ─── Tiny bar chart row ───────────────────────────────────────────────────────
function BarRow({
  label, icon, count, total, color, iconBg,
}: {
  label: string; icon?: React.ReactNode; count: number; total: number;
  color: string; iconBg?: string;
}) {
  const pct = total > 0 ? Math.round((count / total) * 100) : 0;
  return (
    <div className="flex items-center gap-2.5">
      {icon && (
        <div className={cn("h-6 w-6 rounded flex items-center justify-center text-white shrink-0 text-xs", iconBg ?? "bg-muted")}>
          {icon}
        </div>
      )}
      <span className="text-xs text-muted-foreground truncate w-20 shrink-0">{label}</span>
      <div className="flex-1 h-2 rounded-full bg-muted overflow-hidden">
        <div className={cn("h-full rounded-full transition-all", color)} style={{ width: `${pct}%` }} />
      </div>
      <span className="text-xs font-medium w-6 text-right shrink-0">{count}</span>
    </div>
  );
}

// ─── Stat card ────────────────────────────────────────────────────────────────
function StatCard({
  icon, label, value, sub, color,
}: {
  icon: React.ReactNode; label: string; value: number | string;
  sub?: string; color: string;
}) {
  return (
    <div className="rounded-xl border bg-card p-4 flex items-start gap-3">
      <div className={cn("h-10 w-10 rounded-xl flex items-center justify-center text-white shrink-0", color)}>
        {icon}
      </div>
      <div>
        <p className="text-2xl font-bold leading-none">{value}</p>
        <p className="text-xs text-muted-foreground mt-1">{label}</p>
        {sub && <p className="text-[11px] text-muted-foreground/60 mt-0.5">{sub}</p>}
      </div>
    </div>
  );
}

// ─── Section card ─────────────────────────────────────────────────────────────
function SectionCard({ title, icon, children }: {
  title: string; icon: React.ReactNode; children: React.ReactNode;
}) {
  return (
    <div className="rounded-xl border bg-card p-4">
      <div className="flex items-center gap-2 mb-4">
        <span className="text-muted-foreground">{icon}</span>
        <h3 className="text-sm font-semibold">{title}</h3>
      </div>
      {children}
    </div>
  );
}

// ─── Strength donut using SVG ─────────────────────────────────────────────────
function StrengthRing({ weak, average, strong }: { weak: number; average: number; strong: number }) {
  const total = weak + average + strong;
  if (total === 0) return <p className="text-xs text-muted-foreground text-center py-4">暂无密码数据</p>;

  const pctStrong = Math.round((strong / total) * 100);
  const pctAvg = Math.round((average / total) * 100);
  const pctWeak = 100 - pctStrong - pctAvg;

  // SVG donut: circumference = 2πr, r = 36, total = 226
  const C = 2 * Math.PI * 36;
  const segStrong = (strong / total) * C;
  const segAvg    = (average / total) * C;
  const segWeak   = (weak / total) * C;

  // offsets: start from top (rotate -90°)
  const offStrong = 0;
  const offAvg    = segStrong;
  const offWeak   = segStrong + segAvg;

  return (
    <div className="flex items-center gap-4">
      <svg width="88" height="88" viewBox="0 0 88 88" className="shrink-0">
        <circle cx="44" cy="44" r="36" fill="none" stroke="hsl(var(--muted))" strokeWidth="12" />
        {strong > 0 && (
          <circle cx="44" cy="44" r="36" fill="none" stroke="#16a34a" strokeWidth="12"
            strokeDasharray={`${segStrong} ${C - segStrong}`}
            strokeDashoffset={C / 4 - offStrong}
            className="transition-all" />
        )}
        {average > 0 && (
          <circle cx="44" cy="44" r="36" fill="none" stroke="#ca8a04" strokeWidth="12"
            strokeDasharray={`${segAvg} ${C - segAvg}`}
            strokeDashoffset={C / 4 - offAvg}
            className="transition-all" />
        )}
        {weak > 0 && (
          <circle cx="44" cy="44" r="36" fill="none" stroke="#dc2626" strokeWidth="12"
            strokeDasharray={`${segWeak} ${C - segWeak}`}
            strokeDashoffset={C / 4 - offWeak}
            className="transition-all" />
        )}
        <text x="44" y="44" textAnchor="middle" dominantBaseline="central"
          fontSize="18" fontWeight="700" fill="currentColor">
          {pctStrong}%
        </text>
      </svg>
      <div className="space-y-2 flex-1">
        <div className="flex items-center gap-2 text-xs">
          <span className="h-2.5 w-2.5 rounded-full bg-green-600 shrink-0" />
          <span className="flex-1 text-muted-foreground">强</span>
          <span className="font-medium">{strong}</span>
        </div>
        <div className="flex items-center gap-2 text-xs">
          <span className="h-2.5 w-2.5 rounded-full bg-yellow-500 shrink-0" />
          <span className="flex-1 text-muted-foreground">中等</span>
          <span className="font-medium">{average}</span>
        </div>
        <div className="flex items-center gap-2 text-xs">
          <span className="h-2.5 w-2.5 rounded-full bg-red-600 shrink-0" />
          <span className="flex-1 text-muted-foreground">弱</span>
          <span className="font-medium">{weak}</span>
        </div>
      </div>
    </div>
  );
}

// ─── Main dashboard ───────────────────────────────────────────────────────────
export function Dashboard() {
  const { credentials, platforms, categories, tags } = useStore();

  const stats = useMemo(() => {
    const active   = credentials.filter((c) => !c.is_archived);
    const archived = credentials.filter((c) =>  c.is_archived === 1);

    // Type distribution
    const byType = (Object.keys(CREDENTIAL_TYPE_LABELS) as CredentialType[])
      .map((t) => ({ type: t, count: active.filter((c) => c.type === t).length }))
      .filter((x) => x.count > 0)
      .sort((a, b) => b.count - a.count);

    // Priority distribution
    const byPriority = PRIORITIES.map((p) => ({
      priority: p,
      count: active.filter((c) => (c.priority ?? "medium") === p).length,
    }));

    // Password strength
    const passwords = active.filter((c) => c.type === "password");
    const strength = {
      strong:  passwords.filter((c) => c.strength === "strong").length,
      average: passwords.filter((c) => c.strength === "average").length,
      weak:    passwords.filter((c) => c.strength === "weak").length,
    };

    // Top platforms
    const topPlatforms = platforms
      .map((p) => ({ ...p, count: active.filter((c) => c.platform_id === p.id).length }))
      .filter((x) => x.count > 0)
      .sort((a, b) => b.count - a.count)
      .slice(0, 8);

    // Category distribution
    const byCategory = categories
      .map((c) => ({ ...c, count: active.filter((cr) => cr.category_id === c.id).length }))
      .filter((x) => x.count > 0)
      .sort((a, b) => b.count - a.count);

    // Recent (last 8 modified)
    const recent = [...active]
      .sort((a, b) => b.updated_at.localeCompare(a.updated_at))
      .slice(0, 8);

    // Tags usage
    const tagUsage = tags
      .map((t) => ({ ...t, count: active.filter((c) => c.tags?.some((ct) => ct.id === t.id)).length }))
      .filter((x) => x.count > 0)
      .sort((a, b) => b.count - a.count)
      .slice(0, 10);

    return {
      total: active.length,
      favorites: active.filter((c) => c.is_favorite === 1).length,
      archived: archived.length,
      platforms: platforms.length,
      byType,
      byPriority,
      strength,
      topPlatforms,
      byCategory,
      recent,
      tagUsage,
    };
  }, [credentials, platforms, categories, tags]);

  const maxType = Math.max(...stats.byType.map((x) => x.count), 1);
  const maxPlatform = Math.max(...stats.topPlatforms.map((x) => x.count), 1);
  const maxCategory = Math.max(...stats.byCategory.map((x) => x.count), 1);

  return (
    <ScrollArea className="flex-1">
      <div className="p-6 space-y-6 max-w-5xl mx-auto">

        {/* Header */}
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-primary flex items-center justify-center text-primary-foreground">
            <Shield className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold">ZPassword 仪表盘</h1>
            <p className="text-xs text-muted-foreground">共管理 {stats.total} 条凭证</p>
          </div>
        </div>

        {/* Stat cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <StatCard
            icon={<Lock className="h-5 w-5" />}
            label="活跃凭证"
            value={stats.total}
            color="bg-primary"
          />
          <StatCard
            icon={<Star className="h-5 w-5" />}
            label="收藏夹"
            value={stats.favorites}
            sub={`占 ${stats.total ? Math.round(stats.favorites / stats.total * 100) : 0}%`}
            color="bg-yellow-500"
          />
          <StatCard
            icon={<Archive className="h-5 w-5" />}
            label="已归档"
            value={stats.archived}
            color="bg-gray-400"
          />
          <StatCard
            icon={<Globe className="h-5 w-5" />}
            label="平台数量"
            value={stats.platforms}
            color="bg-blue-500"
          />
        </div>

        {/* Row 2: Type + Priority */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <SectionCard title="类型分布" icon={<Key className="h-4 w-4" />}>
            {stats.byType.length === 0
              ? <p className="text-xs text-muted-foreground text-center py-4">暂无数据</p>
              : (
                <div className="space-y-2.5">
                  {stats.byType.map(({ type, count }) => (
                    <BarRow
                      key={type}
                      label={CREDENTIAL_TYPE_LABELS[type]}
                      icon={TYPE_ICONS[type]}
                      iconBg={TYPE_BG[type]}
                      count={count}
                      total={maxType}
                      color="bg-primary"
                    />
                  ))}
                </div>
              )}
          </SectionCard>

          <SectionCard title="优先级分布" icon={<TrendingUp className="h-4 w-4" />}>
            <div className="space-y-2.5">
              {stats.byPriority.map(({ priority, count }) => {
                const colorMap: Record<Priority, string> = {
                  critical: "bg-red-500",
                  high:     "bg-orange-500",
                  medium:   "bg-blue-500",
                  low:      "bg-gray-400",
                };
                return (
                  <BarRow
                    key={priority}
                    label={PRIORITY_LABELS[priority as Priority]}
                    count={count}
                    total={stats.total || 1}
                    color={colorMap[priority as Priority]}
                  />
                );
              })}
            </div>
            <Separator className="my-3" />
            <div className="flex gap-2 flex-wrap">
              {stats.byPriority.map(({ priority, count }) => count > 0 && (
                <span key={priority}
                  className={cn("text-[11px] px-2 py-0.5 rounded border font-medium",
                    PRIORITY_COLORS[priority as Priority])}>
                  {PRIORITY_LABELS[priority as Priority]} {count}
                </span>
              ))}
            </div>
          </SectionCard>
        </div>

        {/* Row 3: Strength + Recent */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <SectionCard title="密码强度" icon={<Shield className="h-4 w-4" />}>
            <StrengthRing {...stats.strength} />
            {stats.strength.weak > 0 && (
              <div className="mt-3 p-2.5 rounded-lg bg-red-50 border border-red-200">
                <p className="text-xs text-red-700 font-medium">
                  ⚠️ {stats.strength.weak} 个密码强度较弱，建议尽快更新
                </p>
              </div>
            )}
          </SectionCard>

          <SectionCard title="最近修改" icon={<Clock className="h-4 w-4" />}>
            {stats.recent.length === 0
              ? <p className="text-xs text-muted-foreground text-center py-4">暂无数据</p>
              : (
                <div className="space-y-2">
                  {stats.recent.map((c) => (
                    <div key={c.id} className="flex items-center gap-2.5">
                      <div className={cn("h-6 w-6 rounded flex items-center justify-center text-white shrink-0", TYPE_BG[c.type])}>
                        {TYPE_ICONS[c.type]}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-medium truncate">{c.title}</p>
                        <p className="text-[11px] text-muted-foreground">{formatDate(c.updated_at)}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
          </SectionCard>
        </div>

        {/* Row 4: Platforms + Categories */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <SectionCard title="平台分布" icon={<Globe className="h-4 w-4" />}>
            {stats.topPlatforms.length === 0
              ? <p className="text-xs text-muted-foreground text-center py-4">暂无数据</p>
              : (
                <div className="space-y-2.5">
                  {stats.topPlatforms.map((p) => (
                    <div key={p.id} className="flex items-center gap-2.5">
                      <PlatformAvatar name={p.name} size="xs" />
                      <span className="text-xs text-muted-foreground truncate flex-1">{p.name}</span>
                      <div className="flex-1 h-2 rounded-full bg-muted overflow-hidden max-w-[80px]">
                        <div
                          className="h-full rounded-full bg-primary/60"
                          style={{ width: `${Math.round(p.count / maxPlatform * 100)}%` }}
                        />
                      </div>
                      <span className="text-xs font-medium w-5 text-right shrink-0">{p.count}</span>
                    </div>
                  ))}
                </div>
              )}
          </SectionCard>

          <SectionCard title="分类分布" icon={<Folder className="h-4 w-4" />}>
            {stats.byCategory.length === 0
              ? <p className="text-xs text-muted-foreground text-center py-4">暂无分类数据</p>
              : (
                <div className="space-y-2.5">
                  {stats.byCategory.map((cat) => (
                    <BarRow
                      key={cat.id}
                      label={cat.name}
                      count={cat.count}
                      total={maxCategory}
                      color="bg-violet-500"
                    />
                  ))}
                </div>
              )}

            {stats.tagUsage.length > 0 && (
              <>
                <Separator className="my-3" />
                <div>
                  <p className="text-xs text-muted-foreground mb-2 flex items-center gap-1">
                    <Tag className="h-3 w-3" />常用标签
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {stats.tagUsage.map((t) => (
                      <span
                        key={t.id}
                        className="text-[11px] px-2 py-0.5 rounded-full text-white"
                        style={{ backgroundColor: t.color }}
                      >
                        {t.name} · {t.count}
                      </span>
                    ))}
                  </div>
                </div>
              </>
            )}
          </SectionCard>
        </div>

      </div>
    </ScrollArea>
  );
}
