"use client";
import { useState } from "react";
import { Archive, Tag, FolderOpen, Flag, X, ArchiveRestore } from "lucide-react";
import { useStore } from "@/lib/store";
import { PRIORITY_LABELS, PRIORITIES } from "@/lib/types";
import type { Priority } from "@/lib/types";
import { Button } from "./ui/button";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "./ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./ui/select";
import { Checkbox } from "./ui/checkbox";
import { Label } from "./ui/label";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

type BatchDialogType = "category" | "tags" | "priority" | null;

interface BatchToolbarProps {
  isArchivedView?: boolean;
}

export function BatchToolbar({ isArchivedView = false }: BatchToolbarProps) {
  const {
    multiSelectedIds,
    clearMultiSelect,
    batchArchive,
    batchSetCategory,
    batchAddTags,
    batchSetPriority,
    categories,
    tags,
  } = useStore();

  const [dialog, setDialog] = useState<BatchDialogType>(null);
  const [selCategoryId, setSelCategoryId] = useState("__none__");
  const [selTagIds, setSelTagIds] = useState<string[]>([]);
  const [selPriority, setSelPriority] = useState<Priority>("medium");

  const count = multiSelectedIds.length;
  if (count === 0) return null;

  const handleArchive = async () => {
    await batchArchive(multiSelectedIds, !isArchivedView);
    toast.success(isArchivedView ? `已取消归档 ${count} 条` : `已归档 ${count} 条`);
  };

  const handleCategoryConfirm = async () => {
    const catId = selCategoryId === "__none__" ? null : selCategoryId;
    await batchSetCategory(multiSelectedIds, catId);
    toast.success(`已更新 ${count} 条的分类`);
    setDialog(null);
    setSelCategoryId("__none__");
  };

  const handleTagsConfirm = async () => {
    if (selTagIds.length === 0) { setDialog(null); return; }
    await batchAddTags(multiSelectedIds, selTagIds);
    toast.success(`已为 ${count} 条添加 ${selTagIds.length} 个标签`);
    setDialog(null);
    setSelTagIds([]);
  };

  const handlePriorityConfirm = async () => {
    await batchSetPriority(multiSelectedIds, selPriority);
    toast.success(`已更新 ${count} 条的优先级`);
    setDialog(null);
  };

  return (
    <>
      {/* Floating toolbar */}
      <div className="absolute bottom-6 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2
                      bg-popover border shadow-xl rounded-full px-4 py-2 text-sm animate-in fade-in slide-in-from-bottom-3">
        <span className="font-semibold text-primary mr-1">已选 {count} 条</span>

        <div className="h-4 w-px bg-border mx-1" />

        <Button
          size="sm" variant="ghost"
          className="h-8 gap-1.5 rounded-full"
          onClick={handleArchive}
        >
          {isArchivedView
            ? <><ArchiveRestore className="h-3.5 w-3.5" />取消归档</>
            : <><Archive className="h-3.5 w-3.5" />归档</>
          }
        </Button>

        <Button
          size="sm" variant="ghost"
          className="h-8 gap-1.5 rounded-full"
          onClick={() => { setSelCategoryId("__none__"); setDialog("category"); }}
        >
          <FolderOpen className="h-3.5 w-3.5" />设置分类
        </Button>

        <Button
          size="sm" variant="ghost"
          className="h-8 gap-1.5 rounded-full"
          onClick={() => { setSelTagIds([]); setDialog("tags"); }}
        >
          <Tag className="h-3.5 w-3.5" />添加标签
        </Button>

        <Button
          size="sm" variant="ghost"
          className="h-8 gap-1.5 rounded-full"
          onClick={() => { setSelPriority("medium"); setDialog("priority"); }}
        >
          <Flag className="h-3.5 w-3.5" />设置优先级
        </Button>

        <div className="h-4 w-px bg-border mx-1" />

        <Button
          size="icon" variant="ghost"
          className="h-7 w-7 rounded-full"
          onClick={clearMultiSelect}
          title="取消选择"
        >
          <X className="h-4 w-4" />
        </Button>
      </div>

      {/* Category dialog */}
      <Dialog open={dialog === "category"} onOpenChange={(o) => !o && setDialog(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>批量设置分类（{count} 条）</DialogTitle>
          </DialogHeader>
          <div className="py-2">
            <Select value={selCategoryId} onValueChange={setSelCategoryId}>
              <SelectTrigger>
                <SelectValue placeholder="选择分类" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="__none__">无分类</SelectItem>
                {categories.map((c) => (
                  <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setDialog(null)}>取消</Button>
            <Button onClick={handleCategoryConfirm}>确定</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Tags dialog */}
      <Dialog open={dialog === "tags"} onOpenChange={(o) => !o && setDialog(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>批量添加标签（{count} 条）</DialogTitle>
          </DialogHeader>
          <div className="py-2 max-h-64 overflow-y-auto space-y-2">
            {tags.length === 0 && (
              <p className="text-sm text-muted-foreground text-center py-4">暂无标签</p>
            )}
            {tags.map((t) => (
              <div key={t.id} className="flex items-center gap-2">
                <Checkbox
                  id={`btag-${t.id}`}
                  checked={selTagIds.includes(t.id)}
                  onCheckedChange={(checked) => {
                    setSelTagIds((prev) =>
                      checked ? [...prev, t.id] : prev.filter((id) => id !== t.id)
                    );
                  }}
                />
                <Label htmlFor={`btag-${t.id}`} className="flex items-center gap-2 cursor-pointer">
                  <span
                    className="h-3 w-3 rounded-full shrink-0"
                    style={{ backgroundColor: t.color }}
                  />
                  {t.name}
                </Label>
              </div>
            ))}
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setDialog(null)}>取消</Button>
            <Button onClick={handleTagsConfirm} disabled={selTagIds.length === 0}>
              添加 {selTagIds.length > 0 ? `(${selTagIds.length})` : ""}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Priority dialog */}
      <Dialog open={dialog === "priority"} onOpenChange={(o) => !o && setDialog(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>批量设置优先级（{count} 条）</DialogTitle>
          </DialogHeader>
          <div className="py-2 grid grid-cols-2 gap-2">
            {PRIORITIES.map((p) => (
              <button
                key={p}
                onClick={() => setSelPriority(p)}
                className={cn(
                  "h-10 rounded-lg border text-sm font-medium transition-colors",
                  selPriority === p
                    ? "border-primary bg-primary/10 text-primary"
                    : "border-border hover:bg-muted"
                )}
              >
                {PRIORITY_LABELS[p]}
              </button>
            ))}
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setDialog(null)}>取消</Button>
            <Button onClick={handlePriorityConfirm}>确定</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
