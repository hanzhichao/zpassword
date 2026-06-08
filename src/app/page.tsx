"use client";
import { useEffect, useState } from "react";
import {
  Plus, Upload, Search, LayoutList, Table2, LayoutGrid,
} from "lucide-react";
import { useStore, useFilteredCredentials } from "@/lib/store";
import { Sidebar } from "@/components/Sidebar";
import { CredentialList } from "@/components/CredentialList";
import { CredentialDetail, EmptyDetail } from "@/components/CredentialDetail";
import { CredentialTable } from "@/components/CredentialTable";
import { CredentialCards } from "@/components/CredentialCards";
import { CredentialForm } from "@/components/CredentialForm";
import { ImportDialog } from "@/components/ImportDialog";
import { BatchToolbar } from "@/components/BatchToolbar";
import { Dashboard } from "@/components/Dashboard";
import {
  Dialog, DialogContent, DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import type { Credential } from "@/lib/types";
import { cn } from "@/lib/utils";

type ViewMode = "list" | "table" | "card";

const VIEW_BUTTONS: { mode: ViewMode; icon: React.ReactNode; title: string }[] = [
  { mode: "list",  icon: <LayoutList className="h-4 w-4" />,  title: "列表视图" },
  { mode: "table", icon: <Table2 className="h-4 w-4" />,      title: "表格视图" },
  { mode: "card",  icon: <LayoutGrid className="h-4 w-4" />,  title: "卡片视图" },
];

export default function Home() {
  const {
    loadAll, credentials, selectedId, selectCredential,
    toggleArchive, isLoading, searchQuery, setSearch, filter,
  } = useStore();
  const filtered = useFilteredCredentials();

  const [viewMode, setViewMode] = useState<ViewMode>("list");
  const [formOpen, setFormOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [editingCredential, setEditingCredential] = useState<Credential | null>(null);
  // For table / card views: show detail in a dialog
  const [detailOpen, setDetailOpen] = useState(false);

  useEffect(() => { loadAll(); }, [loadAll]);

  const selectedCredential = credentials.find((c) => c.id === selectedId) ?? null;

  // Archive from list view → auto-advance to adjacent item
  const handleArchiveFromList = (id: string) => {
    const idx = filtered.findIndex((c) => c.id === id);
    const next = filtered[idx + 1] ?? filtered[idx - 1] ?? null;
    toggleArchive(id, next?.id ?? null);
  };

  const handleEdit = (c: Credential) => {
    setEditingCredential(c);
    setFormOpen(true);
    setDetailOpen(false);
  };

  const handleFormClose = () => {
    setFormOpen(false);
    setEditingCredential(null);
  };

  // Called when user clicks a row/card in table or card view
  const handleItemClick = (c: Credential) => {
    selectCredential(c.id);
    setDetailOpen(true);
  };

  if (isLoading) {
    return (
      <div className="h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="h-8 w-8 border-2 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-3" />
          <p className="text-sm text-muted-foreground">加载中...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-screen flex overflow-hidden bg-background">
      <Sidebar />

      <div className="flex-1 flex flex-col overflow-hidden">

        {/* ── Dashboard view (no toolbar) ── */}
        {filter.kind === "dashboard" && <Dashboard />}

        {/* ── Normal views ── */}
        {filter.kind !== "dashboard" && (
          <>
            {/* Shared toolbar */}
            <header className="h-11 border-b flex items-center gap-2 px-3 shrink-0 bg-background">
              <div className="relative w-56">
                <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground pointer-events-none" />
                <Input
                  value={searchQuery}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="搜索..."
                  className="pl-8 h-7 text-sm"
                />
              </div>
              <span className="text-xs text-muted-foreground whitespace-nowrap">
                共 {filtered.length} 条
              </span>
              <div className="flex-1" />
              <div className="flex items-center border rounded-md overflow-hidden">
                {VIEW_BUTTONS.map(({ mode, icon, title }) => (
                  <button
                    key={mode}
                    title={title}
                    onClick={() => setViewMode(mode)}
                    className={cn(
                      "h-7 w-8 flex items-center justify-center transition-colors",
                      viewMode === mode
                        ? "bg-primary text-primary-foreground"
                        : "text-muted-foreground hover:bg-muted"
                    )}
                  >
                    {icon}
                  </button>
                ))}
              </div>
              <Separator orientation="vertical" className="h-5" />
              <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => setFormOpen(true)} title="新增条目">
                <Plus className="h-4 w-4" />
              </Button>
              <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => setImportOpen(true)} title="导入 Chrome 密码">
                <Upload className="h-4 w-4" />
              </Button>
            </header>

            {/* Content area */}
            {viewMode === "list" && (
              <div className="relative flex flex-1 overflow-hidden">
                <CredentialList />
                <div className="flex-1 flex overflow-hidden">
                  {selectedCredential
                    ? <CredentialDetail
                        credential={selectedCredential}
                        onEdit={handleEdit}
                        onArchive={handleArchiveFromList}
                      />
                    : <EmptyDetail />}
                </div>
                <BatchToolbar isArchivedView={filter.kind === "archived"} />
              </div>
            )}
            {viewMode === "table" && (
              <div className="relative flex flex-1 overflow-hidden">
                <CredentialTable onEdit={handleEdit} onRowClick={handleItemClick} />
                <BatchToolbar isArchivedView={filter.kind === "archived"} />
              </div>
            )}
            {viewMode === "card" && (
              <div className="relative flex flex-1 overflow-hidden">
                <CredentialCards onCardClick={handleItemClick} />
                <BatchToolbar isArchivedView={filter.kind === "archived"} />
              </div>
            )}
          </>
        )}
      </div>

      {/* ── Detail dialog (table / card mode) ── */}
      <Dialog open={detailOpen && viewMode !== "list"} onOpenChange={setDetailOpen}>
        <DialogContent className="max-w-2xl p-0 overflow-hidden max-h-[85vh] flex flex-col">
          <DialogTitle className="sr-only">
            {selectedCredential?.title ?? "凭证详情"}
          </DialogTitle>
          {selectedCredential && (
            <CredentialDetail credential={selectedCredential} onEdit={handleEdit} />
          )}
        </DialogContent>
      </Dialog>

      {/* ── Modals ── */}
      <CredentialForm open={formOpen} onClose={handleFormClose} editing={editingCredential} />
      <ImportDialog open={importOpen} onClose={() => setImportOpen(false)} />
    </div>
  );
}
