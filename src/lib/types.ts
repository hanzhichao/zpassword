export type CredentialType =
  | "password"
  | "api_key"
  | "api_secret"
  | "private_key"
  | "token"
  | "wifi"
  | "note"
  | "other";

export const CREDENTIAL_TYPE_LABELS: Record<CredentialType, string> = {
  password: "密码",
  api_key: "API Key",
  api_secret: "API Secret",
  private_key: "Private Key",
  token: "Token",
  wifi: "WiFi",
  note: "安全笔记",
  other: "其他",
};

export type Priority = "low" | "medium" | "high" | "critical";

export const PRIORITY_LABELS: Record<Priority, string> = {
  low: "低",
  medium: "中",
  high: "高",
  critical: "紧急",
};

export const PRIORITY_COLORS: Record<Priority, string> = {
  low: "text-gray-500 bg-gray-100 border-gray-200",
  medium: "text-blue-600 bg-blue-50 border-blue-200",
  high: "text-orange-600 bg-orange-50 border-orange-200",
  critical: "text-red-600 bg-red-50 border-red-200",
};

export const PRIORITIES: Priority[] = ["low", "medium", "high", "critical"];

export interface Platform {
  id: string;
  name: string;
  icon?: string;
  website?: string;
  created_at: string;
}

export interface Category {
  id: string;
  name: string;
  icon?: string;
  created_at: string;
}

export interface Subcategory {
  id: string;
  category_id: string;
  name: string;
  created_at: string;
}

export interface Tag {
  id: string;
  name: string;
  color: string;
  created_at: string;
}

export interface Contact {
  id: string;
  type: "phone" | "email";
  value: string;
  label?: string;
  created_at: string;
}

export interface Credential {
  id: string;
  title: string;
  type: CredentialType;
  platform_id?: string;
  category_id?: string;
  subcategory_id?: string;
  username?: string;
  email?: string;
  phone?: string;
  secret: string;
  extra_fields: string; // JSON string
  url?: string;
  notes?: string;
  is_favorite: number;
  is_archived: number;
  priority?: Priority | null;
  strength?: string;
  created_at: string;
  updated_at: string;
  // joined relations
  tags?: Tag[];
  contacts?: Contact[];
}

export type SidebarFilter =
  | { kind: "all" }
  | { kind: "favorites" }
  | { kind: "archived" }
  | { kind: "dashboard" }
  | { kind: "type"; value: CredentialType }
  | { kind: "platform"; id: string }
  | { kind: "category"; id: string }
  | { kind: "subcategory"; id: string }
  | { kind: "tag"; id: string }
  | { kind: "contact"; id: string };

export interface ChromePasswordEntry {
  name: string;
  url: string;
  username: string;
  password: string;
}
