"use client";
import { useState, useRef } from "react";
import Papa from "papaparse";
import { Upload, FileText, CheckCircle, AlertCircle, X } from "lucide-react";
import { useStore } from "@/lib/store";
import type { ChromePasswordEntry } from "@/lib/types";
import type { CreateCredentialInput } from "@/lib/db";
import { bulkImportCredentials } from "@/lib/db";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription,
} from "./ui/dialog";
import { Button } from "./ui/button";
import { toast } from "sonner";

interface ImportDialogProps {
  open: boolean;
  onClose: () => void;
}

interface ParsedEntry {
  title: string;
  url: string;
  username: string;
  password: string;
  valid: boolean;
}

export function ImportDialog({ open, onClose }: ImportDialogProps) {
  const { loadAll } = useStore();
  const [parsed, setParsed] = useState<ParsedEntry[]>([]);
  const [importing, setImporting] = useState(false);
  const [done, setDone] = useState(false);
  const [importedCount, setImportedCount] = useState(0);
  const fileRef = useRef<HTMLInputElement>(null);

  const reset = () => {
    setParsed([]); setDone(false); setImportedCount(0);
    if (fileRef.current) fileRef.current.value = "";
  };

  const handleClose = () => { reset(); onClose(); };

  const handleFile = (file: File) => {
    Papa.parse<ChromePasswordEntry>(file, {
      header: true,
      skipEmptyLines: true,
      complete: (result) => {
        const entries: ParsedEntry[] = result.data.map((row) => ({
          title: row.name || new URL(row.url || "http://x").hostname,
          url: row.url || "",
          username: row.username || "",
          password: row.password || "",
          valid: !!(row.url || row.name),
        }));
        setParsed(entries);
      },
      error: () => toast.error("文件解析失败，请确保是 Chrome 导出的 CSV 格式"),
    });
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const file = e.dataTransfer.files[0];
    if (file?.type === "text/csv" || file?.name.endsWith(".csv")) handleFile(file);
    else toast.error("请上传 CSV 文件");
  };

  const handleImport = async () => {
    const valid = parsed.filter((e) => e.valid);
    if (!valid.length) return;
    setImporting(true);
    try {
      const inputs: CreateCredentialInput[] = valid.map((e) => ({
        title: e.title || "未命名",
        type: "password",
        username: e.username || undefined,
        secret: e.password,
        url: e.url || undefined,
      }));
      const count = await bulkImportCredentials(inputs);
      await loadAll();
      setImportedCount(count);
      setDone(true);
      toast.success(`成功导入 ${count} 条记录`);
    } catch (err) {
      toast.error("导入失败: " + String(err));
    } finally {
      setImporting(false);
    }
  };

  const validCount = parsed.filter((e) => e.valid).length;

  return (
    <Dialog open={open} onOpenChange={(o) => !o && handleClose()}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>导入 Chrome 密码</DialogTitle>
          <DialogDescription>
            在 Chrome 中访问 <code className="text-xs bg-muted px-1 rounded">chrome://password-manager/settings</code>，
            导出密码为 CSV 文件后上传。
          </DialogDescription>
        </DialogHeader>

        {!done ? (
          <>
            {parsed.length === 0 ? (
              <div
                className="border-2 border-dashed border-border rounded-lg p-12 text-center cursor-pointer hover:border-primary/50 hover:bg-muted/30 transition-colors"
                onClick={() => fileRef.current?.click()}
                onDrop={handleDrop}
                onDragOver={(e) => e.preventDefault()}
              >
                <Upload className="h-10 w-10 text-muted-foreground/50 mx-auto mb-3" />
                <p className="font-medium text-sm">点击或拖拽 CSV 文件到此处</p>
                <p className="text-xs text-muted-foreground mt-1">支持 Chrome 导出的密码 CSV 文件</p>
                <input
                  ref={fileRef}
                  type="file"
                  accept=".csv"
                  className="hidden"
                  onChange={(e) => e.target.files?.[0] && handleFile(e.target.files[0])}
                />
              </div>
            ) : (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-sm">
                    <FileText className="h-4 w-4 text-muted-foreground" />
                    <span>解析到 <strong>{parsed.length}</strong> 条，其中有效 <strong>{validCount}</strong> 条</span>
                  </div>
                  <Button variant="ghost" size="sm" onClick={reset} className="gap-1">
                    <X className="h-3.5 w-3.5" /> 重新选择
                  </Button>
                </div>

                <div className="border rounded-lg overflow-hidden max-h-64 overflow-y-auto">
                  <table className="w-full text-xs">
                    <thead className="bg-muted/50 sticky top-0">
                      <tr>
                        <th className="text-left px-3 py-2 font-medium text-muted-foreground">状态</th>
                        <th className="text-left px-3 py-2 font-medium text-muted-foreground">名称</th>
                        <th className="text-left px-3 py-2 font-medium text-muted-foreground">用户名</th>
                        <th className="text-left px-3 py-2 font-medium text-muted-foreground">网址</th>
                      </tr>
                    </thead>
                    <tbody>
                      {parsed.map((e, i) => (
                        <tr key={i} className="border-t hover:bg-muted/30">
                          <td className="px-3 py-2">
                            {e.valid
                              ? <CheckCircle className="h-3.5 w-3.5 text-green-500" />
                              : <AlertCircle className="h-3.5 w-3.5 text-red-400" />}
                          </td>
                          <td className="px-3 py-2 max-w-[120px] truncate">{e.title}</td>
                          <td className="px-3 py-2 max-w-[100px] truncate text-muted-foreground">{e.username}</td>
                          <td className="px-3 py-2 max-w-[160px] truncate text-muted-foreground">{e.url}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            <DialogFooter>
              <Button variant="outline" onClick={handleClose}>取消</Button>
              <Button onClick={handleImport} disabled={!validCount || importing}>
                {importing ? "导入中..." : `导入 ${validCount} 条记录`}
              </Button>
            </DialogFooter>
          </>
        ) : (
          <div className="py-8 text-center">
            <CheckCircle className="h-14 w-14 text-green-500 mx-auto mb-3" />
            <p className="text-lg font-semibold">导入完成</p>
            <p className="text-sm text-muted-foreground mt-1">成功导入 {importedCount} 条记录</p>
            <Button className="mt-6" onClick={handleClose}>完成</Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
