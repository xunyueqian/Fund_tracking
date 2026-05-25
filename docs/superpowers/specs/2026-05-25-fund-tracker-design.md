# 基金博主动态跟踪分析网站 - 设计文档

> 日期: 2026-05-25 | 版本: v1

## 项目概述

从零构建一个基金博主动态跟踪分析网站，支持博主信息维护、观点跟踪与对比、仓位跟踪与行业分析，用户通过邮箱登录访问个人专属数据。

## 技术选型

| 层 | 选型 | 原因 |
|---|---|---|
| 前端框架 | Next.js 15 (App Router) | React 生态，SSR/SSG 支持，部署简单 |
| 样式 | Tailwind CSS + shadcn/ui | 现代 SaaS 风格，组件即插即用 |
| 图表 | Recharts | React 原生，饼图开箱即用 |
| 数据库 | Supabase PostgreSQL | 自带 Auth、RLS、REST API |
| 认证 | Supabase Auth (email/password) | 零配置登录系统 |
| ORM | @supabase/supabase-js | 直连 SDK，无需额外 ORM |
| AI (OCR+摘要) | 通义千问 Qwen-VL-Max + Qwen-Max | 阿里云百炼 SDK，中文视觉理解强 |
| 网页抓取 | node-fetch + cheerio | 轻量，公众号文章 HTML 提取 |
| 部署 | Vercel | Next.js 官方托管，自动化部署 |
| 架构 | 纯 Next.js 单体应用 (方案 A) | 开发快，适合个人项目 |

## 页面结构

整体布局：**侧边导航栏 + 内容区**，现代化 SaaS 风格（shadcn/ui 默认主题）。

### 1. 登录页 `/login`
- 居中卡片，品牌 Logo + 标题
- 邮箱密码登录/注册切换，Supabase Auth 驱动
- 登录后跳转首页

### 2. 首页 `/`
- 概览统计卡片（今日更新博主数、总博主数、持仓总金额）
- 最新动态时间线，按时间倒序展示近期博主观点更新

### 3. 博主管理页 `/bloggers`
- 卡片网格展示所有博主（头像、名称、简介）
- 搜索/筛选 + 添加博主按钮
- Modal 形式新增/编辑，支持删除

### 4. 观点跟踪页 `/opinions`
- **添加区域**：粘贴公众号链接 + 选择博主，提交触发 AI 提取
- **文章列表**：按日期筛选，表格/卡片展示历史文章
- **观点对比**：选择日期，多博主观点并排展示，提取共同点和分歧点

### 5. 仓位跟踪页 `/positions`
- 博主选择器，选中后展示持仓表格（基金代码、名称、行业、金额）
- 行业分布饼图（Recharts）
- 行内新增、编辑、删除持仓

### 6. 个人中心页 `/profile`
- 展示邮箱、注册时间
- 修改密码、导出数据

## 数据模型

### bloggers（博主表）

| 字段 | 类型 | 约束 |
|------|------|------|
| id | uuid | PK, default gen_random_uuid() |
| user_id | uuid | FK → auth.users, NOT NULL |
| name | text | NOT NULL |
| bio | text | nullable |
| avatar_url | text | nullable |
| created_at | timestamptz | default now() |

### positions（仓位表）

| 字段 | 类型 | 约束 |
|------|------|------|
| id | uuid | PK |
| blogger_id | uuid | FK → bloggers ON DELETE CASCADE |
| fund_code | text | NOT NULL |
| fund_name | text | NOT NULL |
| sector | text | nullable |
| amount | numeric(12,2) | default 0 |
| updated_at | timestamptz | default now() |

### articles（文章动态表）

| 字段 | 类型 | 约束 |
|------|------|------|
| id | uuid | PK |
| blogger_id | uuid | FK → bloggers ON DELETE CASCADE |
| url | text | NOT NULL |
| raw_text | text | nullable |
| ocr_text | text | nullable |
| summary | text | nullable |
| viewpoint | text | nullable |
| operation | text | nullable |
| published_at | date | NOT NULL |
| created_at | timestamptz | default now() |

## 组件树

```
layout/
├── AppLayout          # 侧边栏 + 内容区壳
├── Sidebar            # 导航菜单
└── AuthGuard          # 路由守卫

components/
├── ui/                # shadcn/ui 组件
├── bloggers/
│   ├── BloggerCard
│   └── BloggerForm (Modal)
├── opinions/
│   ├── ArticleInput   # 链接 + 博主选择 + 提交
│   ├── ArticleList    # 筛选 + 列表
│   ├── ArticleCard
│   └── CompareView    # 多博主观点对比
├── positions/
│   ├── PositionTable
│   ├── PositionForm (Modal)
│   └── SectorPieChart
└── home/
    ├── StatsCards
    └── RecentFeed
```

## API Routes

```
/bloggers        GET (列表) / POST (新增)
/bloggers/[id]   GET / PUT / DELETE
/positions       GET (?blogger_id=) / POST
/positions/[id]  PUT / DELETE
/articles        GET (?date, ?blogger_id) / POST (含 AI 提取)
/articles/[id]   GET / DELETE
/articles/compare  GET (?date, ?blogger_ids=1,2,3)
/reports         GET (?date)
```

## AI 提取流程

```
用户提交 (url + blogger_id)
  → node-fetch + cheerio 抓取文章 HTML
  → 提取正文文本 + 收集图片 URL 列表
  → 每张图片 → Qwen-VL-Max OCR/理解（并行）
  → 汇总 (正文 + OCR 文)
  → Qwen-Max 生成：摘要、核心观点、操作建议
  → 写入 articles 表
  → 返回结构化结果
```

## 认证模型

- **前端**：`@supabase/ssr` 在 middleware.ts 中校验 session
- **后端**：API Routes 通过 Supabase service_role 或 RLS 策略确保用户仅访问自己的数据
- **RLS**：所有业务表 (bloggers, positions, articles) 启用 RLS，`user_id = auth.uid()`

## 部署

- Vercel 连接 GitHub 仓库，push main 自动部署
- 环境变量：`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `DASHSCOPE_API_KEY`
- 需要提前创建：Supabase 项目 + 阿里云百炼 API Key

## 不做（V1 范围外）

- 博主数据自动同步/爬虫
- 公众号文章定时自动抓取
- 多用户协作/分享
- 通知推送
- 移动端 App
