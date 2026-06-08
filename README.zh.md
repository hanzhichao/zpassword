# ZPassword

一款基于 Tauri v2 + Next.js 15 + shadcn/ui + SQLite 构建的安全本地密码与凭证管理器。

[English](README.md)

![ZPassword 截图](public/screenshot.png)

## 功能特性

### 核心功能
- **多种凭证类型** — 密码、API Key、API Secret、Private Key、Token、WiFi 密码、安全笔记等
- **三维分类体系** — 平台、分类/子分类、标签三个维度灵活组合
- **联系方式绑定** — 为凭证绑定手机号或邮箱，支持通过联系方式反查所有关联账号
- **Chrome 密码导入** — 直接导入 Chrome 导出的 CSV 文件，预览后确认导入

### 视图与导航
- **3 种视图模式** — 列表+详情面板、可排序表格、卡片网格
- **仪表盘** — 一览全局统计：条目数量、类型分布、优先级分布、密码强度环形图、热门平台、近期记录
- **侧边栏** — 按类型、平台（自动从 URL 提取）、分类、标签、联系方式、收藏、归档快速筛选
- **全文搜索** — 跨标题、用户名、邮箱、网址、备注搜索

### 编辑功能
- **详情面板快速编辑** — 在详情面板内直接编辑分类、优先级、标签、备注，无需打开编辑表单
- **优先级** — 低 / 中 / 高 / 紧急，带颜色标识
- **归档** — 归档后自动跳转到下一条，保持操作流畅
- **收藏** — 一键收藏常用凭证

### 批量操作
- **多选** — Shift 连续选中、Ctrl/Cmd 逐个切换，三种视图均支持
- **批量归档** — 一次归档或取消归档多条记录
- **批量设置分类** — 批量调整所选条目的分类
- **批量添加标签** — 一次为多条记录添加标签
- **批量设置优先级** — 批量调整所选条目的优先级

### 安全与隐私
- **本地 SQLite 存储** — 所有数据存储在设备本地，不上传任何数据
- **安全遮罩** — 所有密钥字段默认隐藏，点击眼睛图标可显示
- **密码强度检测** — 自动评估密码强度（弱 / 中等 / 强），可视化展示
- **一键复制** — 所有敏感字段一键复制到剪贴板

## 技术栈

| 层级 | 技术 |
|------|------|
| 桌面外壳 | Tauri v2 |
| 前端框架 | Next.js 15（静态导出） |
| UI 组件 | shadcn/ui + Radix UI |
| 样式系统 | Tailwind CSS v4 |
| 数据库 | SQLite（通过 `@tauri-apps/plugin-sql`） |
| 状态管理 | Zustand |
| CSV 解析 | Papa Parse |

## 数据库结构

```
platforms           — 平台定义（自动从 URL 提取）
categories          — 一级分类
subcategories       — 子分类（关联到一级分类）
tags                — 彩色标签
credentials         — 凭证主表（支持所有类型、归档、优先级）
credential_tags     — 多对多：凭证 ↔ 标签
contacts            — 手机号和邮箱联系方式
credential_contacts — 多对多：凭证 ↔ 联系方式
```

## 凭证类型说明

| 类型 | 说明 |
|------|------|
| `password` | 网站/应用登录密码 |
| `api_key` | API Key |
| `api_secret` | API Key + Secret 密钥对 |
| `private_key` | 私钥（支持公钥和 passphrase） |
| `token` | 访问令牌（支持类型和过期时间） |
| `wifi` | WiFi 密码（支持加密类型） |
| `note` | 安全文本笔记 |
| `other` | 其他通用凭证 |

## Chrome 密码导入

1. 打开 Chrome → 设置 → 自动填充 → 密码管理器 → 设置
2. 点击"导出密码"，保存为 CSV 文件
3. 在 ZPassword 中，点击工具栏的上传图标
4. 选择 CSV 文件，预览无误后点击"导入"

## 开发运行

```bash
# 安装依赖
pnpm install

# 启动开发服务器（Tauri + Next.js）
pnpm tauri dev

# 构建生产版本
pnpm tauri build
```

### 前置要求

- [Rust](https://rustup.rs/)（stable 版本）
- [Node.js](https://nodejs.org/) 18+
- [pnpm](https://pnpm.io/)

## 数据存储位置

| 操作系统 | 路径 |
|---------|------|
| macOS | `~/Library/Application Support/com.zpassword.dev/zpassword.db` |
| Windows | `%APPDATA%\com.zpassword.dev\zpassword.db` |
| Linux | `~/.local/share/com.zpassword.dev/zpassword.db` |

## 安全说明

- 所有数据以明文形式存储在本地 SQLite 数据库中，**请勿将数据库文件存储在共享或云同步目录**
- UI 中所有密钥字段默认隐藏，复制通过系统剪贴板完成
- 后续版本将加入数据库加密支持

## 开源协议

MIT
