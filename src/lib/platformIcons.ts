/**
 * Platform brand colors & letter-avatar helper.
 * Works fully offline — no external image fetching.
 */

// Keyword → hex color map for known brands
const BRAND_COLORS: Record<string, string> = {
  // Google family
  google: "#4285F4",
  gmail: "#EA4335",
  youtube: "#FF0000",
  // GitHub / GitLab / Bitbucket
  github: "#24292E",
  gitlab: "#FC6D26",
  bitbucket: "#0052CC",
  // Microsoft / Azure
  microsoft: "#00A4EF",
  azure: "#0078D4",
  outlook: "#0072C6",
  office: "#D83B01",
  // Apple
  apple: "#555555",
  icloud: "#3693DF",
  // Amazon / AWS
  amazon: "#FF9900",
  aws: "#FF9900",
  // Meta
  facebook: "#1877F2",
  instagram: "#E4405F",
  meta: "#0668E1",
  whatsapp: "#25D366",
  // Twitter / X
  twitter: "#1DA1F2",
  x: "#000000",
  // Messaging
  slack: "#4A154B",
  discord: "#5865F2",
  telegram: "#26A5E4",
  signal: "#3A76F0",
  // Streaming
  netflix: "#E50914",
  spotify: "#1DB954",
  twitch: "#9146FF",
  tiktok: "#010101",
  // Payments
  paypal: "#003087",
  stripe: "#635BFF",
  alipay: "#1677FF",
  wechat: "#07C160",
  // Dev / Cloud
  vercel: "#000000",
  netlify: "#00C7B7",
  cloudflare: "#F48120",
  heroku: "#430098",
  digitalocean: "#0080FF",
  // Productivity
  notion: "#000000",
  figma: "#F24E1E",
  atlassian: "#0052CC",
  jira: "#0052CC",
  confluence: "#172B4D",
  trello: "#0052CC",
  dropbox: "#0061FF",
  // Social / Professional
  linkedin: "#0A66C2",
  reddit: "#FF4500",
  pinterest: "#E60023",
  // AI
  openai: "#10A37F",
  anthropic: "#D97757",
  // Chinese platforms
  baidu: "#2932E1",
  alibaba: "#FF6A00",
  tencent: "#12B7F5",
  bytedance: "#161823",
  jd: "#E1251B",
  taobao: "#FF4400",
  tmall: "#D40000",
  meituan: "#FFCD00",
  didi: "#FF6B00",
  // Localhost / IP / dev
  localhost: "#6366F1",
};

/** Palette used for unknown platforms (deterministic by name hash) */
const PALETTE = [
  "#6366F1", "#8B5CF6", "#EC4899", "#14B8A6", "#F59E0B",
  "#10B981", "#3B82F6", "#F97316", "#EF4444", "#06B6D4",
  "#84CC16", "#A855F7", "#0EA5E9", "#D946EF", "#22C55E",
];

function hashName(name: string): number {
  let h = 0;
  for (let i = 0; i < name.length; i++) {
    h = ((h << 5) - h + name.charCodeAt(i)) | 0;
  }
  return Math.abs(h);
}

/** Lowercase all words in a platform name and check for keyword matches */
function matchBrand(name: string): string | null {
  const lower = name.toLowerCase().replace(/[^a-z0-9]/g, "");
  // Exact match
  if (BRAND_COLORS[lower]) return BRAND_COLORS[lower];
  // Prefix match (e.g. "GitHub Enterprise" → "github")
  for (const key of Object.keys(BRAND_COLORS)) {
    if (lower.startsWith(key) || lower.includes(key)) return BRAND_COLORS[key];
  }
  // IP address → indigo
  if (/^\d{1,3}(\d{1,3}){3}$/.test(lower) || lower === "localhost") {
    return BRAND_COLORS.localhost;
  }
  return null;
}

export interface PlatformStyle {
  bg: string;       // hex background color
  letter: string;   // display letter (1-2 chars)
  isDark: boolean;  // whether to use white text
}

/** Get a deterministic color + letter for any platform name */
export function getPlatformStyle(name: string): PlatformStyle {
  const letter = (name[0] ?? "?").toUpperCase();
  const brand = matchBrand(name);
  if (brand) {
    return { bg: brand, letter, isDark: true };
  }
  const bg = PALETTE[hashName(name) % PALETTE.length];
  return { bg, letter, isDark: true };
}

/** Relative luminance for dark/light text decision */
export function needsLightText(hex: string): boolean {
  const r = parseInt(hex.slice(1, 3), 16) / 255;
  const g = parseInt(hex.slice(3, 5), 16) / 255;
  const b = parseInt(hex.slice(5, 7), 16) / 255;
  const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return lum < 0.4;
}
