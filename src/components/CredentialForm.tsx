"use client";
import { useState, useEffect } from "react";
import { Plus, X } from "lucide-react";
import { useStore } from "@/lib/store";
import type { Credential, CredentialType, Priority } from "@/lib/types";
import { CREDENTIAL_TYPE_LABELS, PRIORITY_LABELS, PRIORITIES } from "@/lib/types";
import type { CreateCredentialInput } from "@/lib/db";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "./ui/dialog";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { Textarea } from "./ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./ui/select";
import { Checkbox } from "./ui/checkbox";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "./ui/tabs";
import { toast } from "sonner";

const CREDENTIAL_TYPES: CredentialType[] = [
  "password", "api_key", "api_secret", "private_key", "token", "wifi", "note", "other",
];

const EXTRA_FIELDS_MAP: Record<CredentialType, { key: string; label: string; secret?: boolean }[]> = {
  password: [],
  api_key: [],
  api_secret: [{ key: "api_key", label: "API Key" }],
  private_key: [
    { key: "public_key", label: "Public Key" },
    { key: "passphrase", label: "Passphrase", secret: true },
  ],
  token: [
    { key: "token_type", label: "Token 类型" },
    { key: "expires_at", label: "过期时间" },
  ],
  wifi: [{ key: "security_type", label: "加密类型" }],
  note: [],
  other: [],
};

interface ContactInput {
  type: "phone" | "email";
  value: string;
}

interface CredentialFormProps {
  open: boolean;
  onClose: () => void;
  editing?: Credential | null;
}

export function CredentialForm({ open, onClose, editing }: CredentialFormProps) {
  const { createCredential, updateCredential, platforms, categories, subcategories, tags } = useStore();

  const [title, setTitle] = useState("");
  const [type, setType] = useState<CredentialType>("password");
  const [platformId, setPlatformId] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [subcategoryId, setSubcategoryId] = useState("");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [secret, setSecret] = useState("");
  const [extraFields, setExtraFields] = useState<Record<string, string>>({});
  const [url, setUrl] = useState("");
  const [notes, setNotes] = useState("");
  const [isFavorite, setIsFavorite] = useState(false);
  const [priority, setPriority] = useState<Priority>("medium");
  const [selectedTagIds, setSelectedTagIds] = useState<string[]>([]);
  const [contacts, setContacts] = useState<ContactInput[]>([]);
  const [saving, setSaving] = useState(false);

  const filteredSubcategories = subcategories.filter((s) => s.category_id === categoryId);

  useEffect(() => {
    if (!open) return;
    if (editing) {
      setTitle(editing.title);
      setType(editing.type);
      setPlatformId(editing.platform_id ?? "");
      setCategoryId(editing.category_id ?? "");
      setSubcategoryId(editing.subcategory_id ?? "");
      setUsername(editing.username ?? "");
      setEmail(editing.email ?? "");
      setPhone(editing.phone ?? "");
      setSecret(editing.secret);
      try { setExtraFields(JSON.parse(editing.extra_fields || "{}")); } catch { setExtraFields({}); }
      setUrl(editing.url ?? "");
      setNotes(editing.notes ?? "");
      setIsFavorite(editing.is_favorite === 1);
      setPriority((editing.priority ?? "medium") as Priority);
      setSelectedTagIds(editing.tags?.map((t) => t.id) ?? []);
      setContacts(editing.contacts?.map((c) => ({ type: c.type, value: c.value })) ?? []);
    } else {
      setTitle(""); setType("password"); setPlatformId(""); setCategoryId(""); setSubcategoryId("");
      setUsername(""); setEmail(""); setPhone(""); setSecret(""); setExtraFields({});
      setUrl(""); setNotes(""); setIsFavorite(false); setPriority("medium");
      setSelectedTagIds([]); setContacts([]);
    }
  }, [open, editing]);

  // Reset subcategory when category changes
  useEffect(() => { setSubcategoryId(""); }, [categoryId]);

  const toggleTag = (id: string) => {
    setSelectedTagIds((prev) => prev.includes(id) ? prev.filter((t) => t !== id) : [...prev, id]);
  };

  const addContact = () => setContacts((prev) => [...prev, { type: "email", value: "" }]);
  const removeContact = (i: number) => setContacts((prev) => prev.filter((_, idx) => idx !== i));
  const updateContact = (i: number, field: "type" | "value", val: string) => {
    setContacts((prev) => prev.map((c, idx) => idx === i ? { ...c, [field]: val } : c));
  };

  const handleSave = async () => {
    if (!title.trim()) { toast.error("请输入标题"); return; }
    if (!secret.trim() && type !== "note") { toast.error("请输入密钥/密码"); return; }

    setSaving(true);
    try {
      const input: CreateCredentialInput = {
        title: title.trim(),
        type,
        platform_id: platformId || undefined,
        category_id: categoryId || undefined,
        subcategory_id: subcategoryId || undefined,
        username: username.trim() || undefined,
        email: email.trim() || undefined,
        phone: phone.trim() || undefined,
        secret: secret,
        extra_fields: extraFields,
        url: url.trim() || undefined,
        notes: notes.trim() || undefined,
        is_favorite: isFavorite,
        priority,
        tag_ids: selectedTagIds,
        contact_values: contacts.filter((c) => c.value.trim()),
      };

      if (editing) {
        await updateCredential(editing.id, input);
        toast.success("更新成功");
      } else {
        await createCredential(input);
        toast.success("添加成功");
      }
      onClose();
    } catch (err) {
      toast.error("保存失败: " + String(err));
    } finally {
      setSaving(false);
    }
  };

  const extraFieldDefs = EXTRA_FIELDS_MAP[type] ?? [];

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-hidden flex flex-col">
        <DialogHeader>
          <DialogTitle>{editing ? "编辑条目" : "新增条目"}</DialogTitle>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto">
          <Tabs defaultValue="basic">
            <TabsList className="mb-4">
              <TabsTrigger value="basic">基本信息</TabsTrigger>
              <TabsTrigger value="classify">分类 & 标签</TabsTrigger>
              <TabsTrigger value="contacts">绑定联系方式</TabsTrigger>
            </TabsList>

            {/* Basic tab */}
            <TabsContent value="basic" className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1 col-span-2">
                  <Label>标题 *</Label>
                  <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="条目名称" />
                </div>

                <div className="space-y-1">
                  <Label>类型 *</Label>
                  <Select value={type} onValueChange={(v) => setType(v as CredentialType)}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {CREDENTIAL_TYPES.map((t) => (
                        <SelectItem key={t} value={t}>{CREDENTIAL_TYPE_LABELS[t]}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1">
                  <Label>网址</Label>
                  <Input value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://..." />
                </div>

                {(type !== "note") && (
                  <>
                    {(type === "password" || type === "wifi" || type === "other") && (
                      <div className="space-y-1">
                        <Label>用户名</Label>
                        <Input value={username} onChange={(e) => setUsername(e.target.value)} placeholder="用户名" />
                      </div>
                    )}

                    <div className="space-y-1">
                      <Label>邮箱</Label>
                      <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="email@example.com" />
                    </div>

                    <div className="space-y-1">
                      <Label>手机号</Label>
                      <Input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+86 138..." />
                    </div>
                  </>
                )}

                <div className="space-y-1 col-span-2">
                  <Label>
                    {type === "password" ? "密码 *" :
                     type === "api_key" ? "API Key *" :
                     type === "api_secret" ? "API Secret *" :
                     type === "private_key" ? "Private Key *" :
                     type === "token" ? "Token *" :
                     type === "wifi" ? "WiFi 密码 *" :
                     type === "note" ? "内容" : "密钥 *"}
                  </Label>
                  {type === "note" ? (
                    <Textarea
                      value={secret}
                      onChange={(e) => setSecret(e.target.value)}
                      placeholder="安全笔记内容..."
                      rows={5}
                      className="font-mono"
                    />
                  ) : (
                    <Input
                      type="password"
                      value={secret}
                      onChange={(e) => setSecret(e.target.value)}
                      placeholder="••••••••"
                      className="font-mono"
                    />
                  )}
                </div>

                {/* Extra fields per type */}
                {extraFieldDefs.map((f) => (
                  <div key={f.key} className="space-y-1">
                    <Label>{f.label}</Label>
                    <Input
                      type={f.secret ? "password" : "text"}
                      value={extraFields[f.key] ?? ""}
                      onChange={(e) => setExtraFields((prev) => ({ ...prev, [f.key]: e.target.value }))}
                      className={f.secret ? "font-mono" : ""}
                    />
                  </div>
                ))}

                <div className="space-y-1 col-span-2">
                  <Label>备注</Label>
                  <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="备注..." rows={3} />
                </div>

                <div className="flex items-center gap-2 col-span-2">
                  <Checkbox
                    id="favorite"
                    checked={isFavorite}
                    onCheckedChange={(v) => setIsFavorite(!!v)}
                  />
                  <Label htmlFor="favorite">加入收藏</Label>
                </div>
              </div>
            </TabsContent>

            {/* Classify tab */}
            <TabsContent value="classify" className="space-y-4">
              <div className="space-y-3">
                <div className="space-y-1">
                  <Label>平台</Label>
                  <Select value={platformId || "__none__"} onValueChange={(v) => setPlatformId(v === "__none__" ? "" : v)}>
                    <SelectTrigger><SelectValue placeholder="选择平台..." /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="__none__">无</SelectItem>
                      {platforms.map((p) => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1">
                  <Label>分类</Label>
                  <Select value={categoryId || "__none__"} onValueChange={(v) => setCategoryId(v === "__none__" ? "" : v)}>
                    <SelectTrigger><SelectValue placeholder="选择分类..." /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="__none__">无</SelectItem>
                      {categories.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>

                {categoryId && filteredSubcategories.length > 0 && (
                  <div className="space-y-1">
                    <Label>子分类</Label>
                    <Select value={subcategoryId || "__none__"} onValueChange={(v) => setSubcategoryId(v === "__none__" ? "" : v)}>
                      <SelectTrigger><SelectValue placeholder="选择子分类..." /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="__none__">无</SelectItem>
                        {filteredSubcategories.map((s) => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                )}

                <div className="space-y-1">
                  <Label>优先级 / 重要程度</Label>
                  <div className="flex gap-2">
                    {PRIORITIES.map((p) => (
                      <button
                        key={p}
                        type="button"
                        onClick={() => setPriority(p)}
                        className={`flex-1 h-9 rounded-lg border text-sm font-medium transition-colors ${
                          priority === p
                            ? "border-primary bg-primary/10 text-primary"
                            : "border-border hover:bg-muted text-muted-foreground"
                        }`}
                      >
                        {PRIORITY_LABELS[p]}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <Label>标签</Label>
                  {tags.length === 0 ? (
                    <p className="text-sm text-muted-foreground">暂无标签，请先在侧边栏添加标签</p>
                  ) : (
                    <div className="flex flex-wrap gap-2">
                      {tags.map((t) => (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => toggleTag(t.id)}
                          className="text-sm px-3 py-1 rounded-full border-2 transition-all"
                          style={
                            selectedTagIds.includes(t.id)
                              ? { backgroundColor: t.color, borderColor: t.color, color: "white" }
                              : { borderColor: t.color, color: t.color }
                          }
                        >
                          {t.name}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </TabsContent>

            {/* Contacts tab */}
            <TabsContent value="contacts" className="space-y-4">
              <p className="text-sm text-muted-foreground">
                绑定手机号或邮箱，可通过联系方式反查所有关联账号。
              </p>
              <div className="space-y-3">
                {contacts.map((c, i) => (
                  <div key={i} className="flex items-center gap-2">
                    <Select value={c.type} onValueChange={(v) => updateContact(i, "type", v)}>
                      <SelectTrigger className="w-24 shrink-0">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="email">邮箱</SelectItem>
                        <SelectItem value="phone">手机号</SelectItem>
                      </SelectContent>
                    </Select>
                    <Input
                      value={c.value}
                      onChange={(e) => updateContact(i, "value", e.target.value)}
                      placeholder={c.type === "email" ? "email@example.com" : "+86 138..."}
                      className="flex-1"
                    />
                    <Button size="icon" variant="ghost" className="h-9 w-9 shrink-0" onClick={() => removeContact(i)}>
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                ))}
                <Button variant="outline" size="sm" onClick={addContact} className="gap-1">
                  <Plus className="h-4 w-4" /> 添加联系方式
                </Button>
              </div>
            </TabsContent>
          </Tabs>
        </div>

        <DialogFooter className="mt-4 pt-4 border-t">
          <Button variant="outline" onClick={onClose} disabled={saving}>取消</Button>
          <Button onClick={handleSave} disabled={saving}>
            {saving ? "保存中..." : editing ? "保存更改" : "添加"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
