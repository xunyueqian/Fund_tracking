# Fund Tracker Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a fund blogger tracking web app with blogger CRUD, AI-powered article extraction & comparison, position tracking with pie charts, and email auth.

**Architecture:** Next.js 15 App Router monolith with Supabase for auth/database and shadcn/ui for the UI layer. All business logic lives in API routes; the frontend calls them via fetch wrappers. RLS ensures per-user data isolation.

**Tech Stack:** Next.js 15, TypeScript, Tailwind CSS, shadcn/ui, Recharts, Supabase (Auth + PostgreSQL + RLS), 通义千问 (Qwen-VL-Max + Qwen-Max), cheerio for HTML parsing.

---

## File Structure (Post-Implementation)

```
src/
├── app/
│   ├── layout.tsx              # Root layout (html/body shell)
│   ├── page.tsx                # Home page
│   ├── globals.css             # Tailwind + shadcn variables
│   ├── login/
│   │   └── page.tsx            # Login / register page
│   ├── (dashboard)/
│   │   ├── layout.tsx          # AppLayout + Sidebar + AuthGuard
│   │   ├── bloggers/
│   │   │   └── page.tsx        # Blogger management
│   │   ├── opinions/
│   │   │   └── page.tsx        # Opinion tracking + compare
│   │   ├── positions/
│   │   │   └── page.tsx        # Position tracking
│   │   └── profile/
│   │       └── page.tsx        # User profile
│   └── api/
│       ├── bloggers/
│       │   ├── route.ts        # GET (list), POST (create)
│       │   └── [id]/
│       │       └── route.ts    # GET, PUT, DELETE
│       ├── positions/
│       │   ├── route.ts        # GET (by blogger), POST
│       │   └── [id]/
│       │       └── route.ts    # PUT, DELETE
│       ├── articles/
│       │   ├── route.ts        # GET (filter), POST (extract)
│       │   ├── [id]/
│       │   │   └── route.ts    # GET, DELETE
│       │   └── compare/
│       │       └── route.ts    # GET (?date&blogger_ids)
│       └── reports/
│           └── route.ts        # GET (?date)
├── components/
│   ├── layout/
│   │   ├── app-layout.tsx
│   │   ├── sidebar.tsx
│   │   └── auth-guard.tsx
│   ├── home/
│   │   ├── stats-cards.tsx
│   │   └── recent-feed.tsx
│   ├── bloggers/
│   │   ├── blogger-card.tsx
│   │   └── blogger-form.tsx
│   ├── opinions/
│   │   ├── article-input.tsx
│   │   ├── article-list.tsx
│   │   ├── article-card.tsx
│   │   └── compare-view.tsx
│   ├── positions/
│   │   ├── position-table.tsx
│   │   ├── position-form.tsx
│   │   └── sector-pie-chart.tsx
│   └── ui/                     # shadcn/ui generated components
├── lib/
│   ├── supabase/
│   │   ├── client.ts           # Browser client
│   │   ├── server.ts           # Server client (cookies)
│   │   └── admin.ts            # Service-role client
│   ├── types.ts                # TypeScript types for all models
│   └── utils.ts                # Shared helpers (cn, etc.)
└── middleware.ts               # Supabase auth middleware
```

---

### Task 1: Scaffold Next.js Project

**Files:**
- Create: project root via `create-next-app`

- [ ] **Step 1: Create Next.js app**

```bash
cd "d:/学习资料/2026code/Fund_tracking"
npx create-next-app@latest . --typescript --tailwind --eslint --app --src-dir --import-alias "@/*" --no-turbopack
```

Expected: Scaffolded Next.js 15 project with TypeScript, Tailwind, App Router, src/ directory.

- [ ] **Step 2: Install core dependencies**

```bash
npm install @supabase/supabase-js @supabase/ssr recharts lucide-react class-variance-authority clsx tailwind-merge next-themes
```

Expected: All packages installed.

- [ ] **Step 3: Install dev dependencies and init shadcn/ui**

```bash
npm install -D @types/node
npx shadcn@latest init -d
```

Expected: shadcn/ui initialized, `components.json` created, `src/lib/utils.ts` created with `cn` helper.

- [ ] **Step 4: Add shadcn/ui components**

```bash
npx shadcn@latest add button input card dialog table select tabs avatar dropdown-menu sheet label form toast separator badge skeleton textarea
```

Expected: All UI components added to `src/components/ui/`.

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "chore: scaffold Next.js project with Tailwind, shadcn/ui, core deps"
```

---

### Task 2: Supabase Client Setup

**Files:**
- Create: `src/lib/supabase/client.ts`
- Create: `src/lib/supabase/server.ts`
- Create: `src/lib/supabase/admin.ts`
- Create: `src/lib/types.ts`

- [ ] **Step 1: Create TypeScript types**

Write `src/lib/types.ts`:

```typescript
export interface Blogger {
  id: string;
  user_id: string;
  name: string;
  bio: string | null;
  avatar_url: string | null;
  created_at: string;
}

export interface Position {
  id: string;
  blogger_id: string;
  fund_code: string;
  fund_name: string;
  sector: string | null;
  amount: number;
  updated_at: string;
}

export interface Article {
  id: string;
  blogger_id: string;
  url: string;
  raw_text: string | null;
  ocr_text: string | null;
  summary: string | null;
  viewpoint: string | null;
  operation: string | null;
  published_at: string;
  created_at: string;
}

export interface HomeStats {
  today_blogger_count: number;
  total_blogger_count: number;
  total_amount: number;
}

export interface CompareResult {
  date: string;
  articles: (Article & { blogger_name: string })[];
  common_points: string;
  divergent_points: string;
}
```

- [ ] **Step 2: Create browser Supabase client**

Write `src/lib/supabase/client.ts`:

```typescript
import { createBrowserClient } from "@supabase/ssr";

export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );
}
```

- [ ] **Step 3: Create server Supabase client**

Write `src/lib/supabase/server.ts`:

```typescript
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

export async function createServerSupabaseClient() {
  const cookieStore = await cookies();

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            );
          } catch {}
        },
      },
    }
  );
}
```

- [ ] **Step 4: Create admin Supabase client (service_role)**

Write `src/lib/supabase/admin.ts`:

```typescript
import { createClient } from "@supabase/supabase-js";

export function createAdminClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    }
  );
}
```

- [ ] **Step 5: Create .env.local**

Write `.env.local`:

```
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key
DASHSCOPE_API_KEY=your_dashscope_api_key
```

- [ ] **Step 6: Commit**

```bash
git add -A
git commit -m "feat: add Supabase clients and TypeScript types"
```

---

### Task 3: Auth Middleware & Login Page

**Files:**
- Create: `src/middleware.ts`
- Modify: `src/app/globals.css` (if needed)
- Create: `src/app/login/page.tsx`
- Create: `src/app/auth/callback/route.ts`

- [ ] **Step 1: Write auth middleware**

Write `src/middleware.ts`:

```typescript
import { updateSession } from "@/lib/supabase/middleware";
import { type NextRequest } from "next/server";

export async function middleware(request: NextRequest) {
  return await updateSession(request);
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
```

Write `src/lib/supabase/middleware.ts`:

```typescript
import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          );
          supabaseResponse = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const isLoginPage = request.nextUrl.pathname === "/login";

  if (!user && !isLoginPage) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  if (user && isLoginPage) {
    return NextResponse.redirect(new URL("/", request.url));
  }

  return supabaseResponse;
}
```

- [ ] **Step 2: Write login page**

Write `src/app/login/page.tsx`:

```typescript
"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { BarChart3 } from "lucide-react";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const router = useRouter();
  const supabase = createClient();

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) setError(error.message);
    else router.push("/");
    setLoading(false);
  }

  async function handleSignUp(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    const { error } = await supabase.auth.signUp({ email, password });
    if (error) setError(error.message);
    else setError("注册成功！请检查邮箱确认。");
    setLoading(false);
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-muted/50 px-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-primary/10">
            <BarChart3 className="h-6 w-6 text-primary" />
          </div>
          <CardTitle className="text-2xl">基金博主跟踪分析</CardTitle>
          <CardDescription>登录以管理您的博主数据和观点</CardDescription>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue="login">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="login">登录</TabsTrigger>
              <TabsTrigger value="register">注册</TabsTrigger>
            </TabsList>
            <TabsContent value="login">
              <form onSubmit={handleLogin} className="space-y-4 mt-4">
                <div className="space-y-2">
                  <Label htmlFor="login-email">邮箱</Label>
                  <Input id="login-email" type="email" value={email} onChange={e => setEmail(e.target.value)} required />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="login-password">密码</Label>
                  <Input id="login-password" type="password" value={password} onChange={e => setPassword(e.target.value)} required />
                </div>
                {error && <p className="text-sm text-destructive">{error}</p>}
                <Button type="submit" className="w-full" disabled={loading}>{loading ? "登录中..." : "登录"}</Button>
              </form>
            </TabsContent>
            <TabsContent value="register">
              <form onSubmit={handleSignUp} className="space-y-4 mt-4">
                <div className="space-y-2">
                  <Label htmlFor="reg-email">邮箱</Label>
                  <Input id="reg-email" type="email" value={email} onChange={e => setEmail(e.target.value)} required />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="reg-password">密码</Label>
                  <Input id="reg-password" type="password" value={password} onChange={e => setPassword(e.target.value)} required minLength={6} />
                </div>
                {error && <p className="text-sm text-destructive">{error}</p>}
                <Button type="submit" className="w-full" disabled={loading}>{loading ? "注册中..." : "注册"}</Button>
              </form>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
}
```

- [ ] **Step 3: Write auth callback route**

Write `src/app/auth/callback/route.ts`:

```typescript
import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const next = searchParams.get("next") ?? "/";

  if (code) {
    const supabase = await createServerSupabaseClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      return NextResponse.redirect(`${origin}${next}`);
    }
  }

  return NextResponse.redirect(`${origin}/login?error=auth_failed`);
}
```

- [ ] **Step 4: Update root layout**

Modify `src/app/layout.tsx`:

```typescript
import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "基金博主跟踪分析",
  description: "跟踪基金博主观点与持仓变动",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-CN" suppressHydrationWarning>
      <body className={inter.className}>{children}</body>
    </html>
  );
}
```

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "feat: add auth middleware and login page"
```

---

### Task 4: Dashboard Layout with Sidebar

**Files:**
- Create: `src/components/layout/sidebar.tsx`
- Create: `src/components/layout/app-layout.tsx`
- Create: `src/app/(dashboard)/layout.tsx`

- [ ] **Step 1: Write Sidebar component**

Write `src/components/layout/sidebar.tsx`:

```typescript
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { BarChart3, Users, Newspaper, PieChart, UserCircle, LogOut, Home } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";

const navItems = [
  { href: "/", label: "首页", icon: Home },
  { href: "/bloggers", label: "博主管理", icon: Users },
  { href: "/opinions", label: "观点跟踪", icon: Newspaper },
  { href: "/positions", label: "仓位跟踪", icon: PieChart },
  { href: "/profile", label: "个人中心", icon: UserCircle },
];

export function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const supabase = createClient();

  async function handleSignOut() {
    await supabase.auth.signOut();
    router.push("/login");
  }

  return (
    <aside className="flex h-full w-64 flex-col border-r bg-card">
      <div className="flex h-14 items-center gap-2 border-b px-4">
        <BarChart3 className="h-5 w-5 text-primary" />
        <span className="font-semibold">基金博主跟踪</span>
      </div>
      <nav className="flex-1 space-y-1 p-3">
        {navItems.map(({ href, label, icon: Icon }) => (
          <Link
            key={href}
            href={href}
            className={cn(
              "flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors hover:bg-accent",
              pathname === href ? "bg-accent text-accent-foreground font-medium" : "text-muted-foreground"
            )}
          >
            <Icon className="h-4 w-4" />
            {label}
          </Link>
        ))}
      </nav>
      <div className="border-t p-3">
        <Button variant="ghost" className="w-full justify-start gap-3 text-muted-foreground" onClick={handleSignOut}>
          <LogOut className="h-4 w-4" />
          退出登录
        </Button>
      </div>
    </aside>
  );
}
```

- [ ] **Step 2: Write dashboard layout**

Write `src/app/(dashboard)/layout.tsx`:

```typescript
import { Sidebar } from "@/components/layout/sidebar";

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex h-screen overflow-hidden">
      <Sidebar />
      <main className="flex-1 overflow-y-auto bg-muted/30 p-6">{children}</main>
    </div>
  );
}
```

- [ ] **Step 3: Commit**

```bash
git add -A
git commit -m "feat: add dashboard layout with sidebar navigation"
```

---

### Task 5: Home Page (Stats + Recent Feed)

**Files:**
- Create: `src/components/home/stats-cards.tsx`
- Create: `src/components/home/recent-feed.tsx`
- Modify: `src/app/page.tsx` (move to `(dashboard)/page.tsx`)
- Create: `src/app/api/bloggers/stats/route.ts`

- [ ] **Step 1: Fix root page routing**

Since the root page should be in the dashboard group, move the default page:
Delete `src/app/page.tsx` (create-next-app default).
Create `src/app/(dashboard)/page.tsx` as the home page.

- [ ] **Step 2: Write stats API route**

Write `src/app/api/bloggers/stats/route.ts`:

```typescript
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

export async function GET() {
  const supabase = await createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const admin = createAdminClient();

  const { count: totalBloggers } = await admin
    .from("bloggers")
    .select("*", { count: "exact", head: true })
    .eq("user_id", user.id);

  // Get user's blogger IDs to filter positions and articles
  const { data: userBloggers } = await admin
    .from("bloggers")
    .select("id")
    .eq("user_id", user.id);
  const bloggerIds = (userBloggers ?? []).map(b => b.id);

  let totalAmount = 0;
  if (bloggerIds.length > 0) {
    const { data: positions } = await admin
      .from("positions")
      .select("amount")
      .in("blogger_id", bloggerIds);
    totalAmount = (positions ?? []).reduce((s, p) => s + Number(p.amount), 0);
  }

  const today = new Date().toISOString().slice(0, 10);
  let todayBloggers = 0;
  if (bloggerIds.length > 0) {
    const { count } = await admin
      .from("articles")
      .select("blogger_id", { count: "exact", head: true })
      .eq("published_at", today)
      .in("blogger_id", bloggerIds);
    todayBloggers = count ?? 0;
  }

  return NextResponse.json({
    total_blogger_count: totalBloggers ?? 0,
    total_amount: totalAmount,
    today_blogger_count: todayBloggers ?? 0,
  });
}
```

- [ ] **Step 3: Write StatsCards component**

Write `src/components/home/stats-cards.tsx`:

```typescript
"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Users, DollarSign, TrendingUp } from "lucide-react";
import { useEffect, useState } from "react";
import type { HomeStats } from "@/lib/types";

export function StatsCards() {
  const [stats, setStats] = useState<HomeStats | null>(null);

  useEffect(() => {
    fetch("/api/bloggers/stats")
      .then(r => r.json())
      .then(setStats);
  }, []);

  const items = [
    { title: "今日更新博主", value: stats?.today_blogger_count ?? "-", icon: TrendingUp },
    { title: "关注博主总数", value: stats?.total_blogger_count ?? "-", icon: Users },
    { title: "持仓总金额", value: stats ? `¥${stats.total_amount.toLocaleString()}` : "-", icon: DollarSign },
  ];

  return (
    <div className="grid gap-4 md:grid-cols-3">
      {items.map(({ title, value, icon: Icon }) => (
        <Card key={title}>
          <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
            <CardTitle className="text-sm font-medium text-muted-foreground">{title}</CardTitle>
            <Icon className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{value}</div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
```

- [ ] **Step 4: Write RecentFeed component**

Write `src/components/home/recent-feed.tsx`:

```typescript
"use client";

import { useEffect, useState } from "react";
import type { Article } from "@/lib/types";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { format } from "date-fns";
import { zhCN } from "date-fns/locale";

interface ArticleWithBlogger extends Article {
  blogger_name: string;
}

export function RecentFeed() {
  const [articles, setArticles] = useState<ArticleWithBlogger[]>([]);

  useEffect(() => {
    fetch("/api/articles?limit=10")
      .then(r => r.json())
      .then(setArticles);
  }, []);

  if (articles.length === 0) {
    return (
      <Card>
        <CardHeader><CardTitle className="text-lg">最新动态</CardTitle></CardHeader>
        <CardContent><p className="text-muted-foreground text-sm">暂无动态，去观点跟踪页添加文章吧</p></CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader><CardTitle className="text-lg">最新动态</CardTitle></CardHeader>
      <CardContent>
        <div className="space-y-4">
          {articles.map((a) => (
            <div key={a.id} className="flex items-start gap-4 border-b pb-4 last:border-0 last:pb-0">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <span className="font-medium text-sm">{a.blogger_name}</span>
                  <Badge variant="secondary" className="text-xs">
                    {format(new Date(a.published_at), "MM月dd日", { locale: zhCN })}
                  </Badge>
                </div>
                <p className="text-sm text-muted-foreground line-clamp-2">{a.summary ?? a.viewpoint ?? "暂无摘要"}</p>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
```

Wait — I just referenced `date-fns` without installing it. Need to include in deps.

- [ ] **Step 5: Write home page**

Write `src/app/(dashboard)/page.tsx`:

```typescript
import { StatsCards } from "@/components/home/stats-cards";
import { RecentFeed } from "@/components/home/recent-feed";

export default function HomePage() {
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold tracking-tight">首页概览</h1>
      <StatsCards />
      <RecentFeed />
    </div>
  );
}
```

- [ ] **Step 6: Install date-fns**

```bash
npm install date-fns
```

- [ ] **Step 7: Verify project builds**

```bash
npm run build
```

Expected: Build succeeds.

- [ ] **Step 8: Commit**

```bash
git add -A
git commit -m "feat: add home page with stats cards and recent feed"
```

---

### Task 6: Bloggers CRUD Page

**Files:**
- Create: `src/components/bloggers/blogger-card.tsx`
- Create: `src/components/bloggers/blogger-form.tsx`
- Modify: `src/app/(dashboard)/bloggers/page.tsx`
- Create: `src/app/api/bloggers/route.ts`
- Create: `src/app/api/bloggers/[id]/route.ts`

- [ ] **Step 1: Write Bloggers API — GET list & POST create**

Write `src/app/api/bloggers/route.ts`:

```typescript
import { NextRequest, NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export async function GET(req: NextRequest) {
  const supabase = await createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const search = req.nextUrl.searchParams.get("search") ?? "";

  let query = supabase.from("bloggers").select("*").eq("user_id", user.id).order("created_at", { ascending: false });

  if (search) {
    query = query.ilike("name", `%${search}%`);
  }

  const { data, error } = await query;
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  return NextResponse.json(data);
}

export async function POST(req: NextRequest) {
  const supabase = await createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  const { data, error } = await supabase
    .from("bloggers")
    .insert({ ...body, user_id: user.id })
    .select()
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json(data, { status: 201 });
}
```

- [ ] **Step 2: Write Bloggers API — GET/PUT/DELETE single**

Write `src/app/api/bloggers/[id]/route.ts`:

```typescript
import { NextRequest, NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { data, error } = await supabase.from("bloggers").select("*").eq("id", id).eq("user_id", user.id).single();
  if (error) return NextResponse.json({ error: error.message }, { status: 404 });
  return NextResponse.json(data);
}

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  const { data, error } = await supabase
    .from("bloggers")
    .update(body)
    .eq("id", id)
    .eq("user_id", user.id)
    .select()
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json(data);
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { error } = await supabase.from("bloggers").delete().eq("id", id).eq("user_id", user.id);
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ success: true });
}
```

- [ ] **Step 3: Write BloggerCard component**

Write `src/components/bloggers/blogger-card.tsx`:

```typescript
"use client";

import type { Blogger } from "@/lib/types";
import { Card, CardContent } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Pencil, Trash2 } from "lucide-react";

interface Props {
  blogger: Blogger;
  onEdit: (b: Blogger) => void;
  onDelete: (id: string) => void;
}

export function BloggerCard({ blogger, onEdit, onDelete }: Props) {
  return (
    <Card className="hover:shadow-md transition-shadow">
      <CardContent className="flex items-start gap-4 p-4">
        <Avatar className="h-12 w-12">
          <AvatarFallback className="bg-primary/10 text-primary text-lg">
            {blogger.name.slice(0, 2)}
          </AvatarFallback>
        </Avatar>
        <div className="flex-1 min-w-0">
          <h3 className="font-semibold truncate">{blogger.name}</h3>
          <p className="text-sm text-muted-foreground line-clamp-2 mt-1">
            {blogger.bio ?? "暂无简介"}
          </p>
        </div>
        <div className="flex gap-1 shrink-0">
          <Button variant="ghost" size="icon" onClick={() => onEdit(blogger)}>
            <Pencil className="h-4 w-4" />
          </Button>
          <Button variant="ghost" size="icon" onClick={() => onDelete(blogger.id)}>
            <Trash2 className="h-4 w-4 text-destructive" />
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
```

- [ ] **Step 4: Write BloggerForm (modal dialog)**

Write `src/components/bloggers/blogger-form.tsx`:

```typescript
"use client";

import { useEffect, useState } from "react";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { Blogger } from "@/lib/types";

interface Props {
  open: boolean;
  onClose: () => void;
  onSaved: () => void;
  blogger?: Blogger | null;
}

export function BloggerForm({ open, onClose, onSaved, blogger }: Props) {
  const [name, setName] = useState("");
  const [bio, setBio] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (blogger) { setName(blogger.name); setBio(blogger.bio ?? ""); }
    else { setName(""); setBio(""); }
  }, [blogger, open]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    const url = blogger ? `/api/bloggers/${blogger.id}` : "/api/bloggers";
    const method = blogger ? "PUT" : "POST";
    await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name, bio: bio || null }) });
    setSaving(false);
    onSaved();
    onClose();
  }

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{blogger ? "编辑博主" : "添加博主"}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="name">博主名称</Label>
            <Input id="name" value={name} onChange={e => setName(e.target.value)} required />
          </div>
          <div className="space-y-2">
            <Label htmlFor="bio">简介</Label>
            <Textarea id="bio" value={bio} onChange={e => setBio(e.target.value)} rows={3} />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>取消</Button>
            <Button type="submit" disabled={saving}>{saving ? "保存中..." : "保存"}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
```

- [ ] **Step 5: Write Bloggers page**

Write `src/app/(dashboard)/bloggers/page.tsx`:

```typescript
"use client";

import { useEffect, useState } from "react";
import type { Blogger } from "@/lib/types";
import { BloggerCard } from "@/components/bloggers/blogger-card";
import { BloggerForm } from "@/components/bloggers/blogger-form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Plus } from "lucide-react";

export default function BloggersPage() {
  const [bloggers, setBloggers] = useState<Blogger[]>([]);
  const [search, setSearch] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Blogger | null>(null);

  function fetchBloggers() {
    const params = new URLSearchParams();
    if (search) params.set("search", search);
    fetch(`/api/bloggers?${params}`).then(r => r.json()).then(setBloggers);
  }

  useEffect(() => { fetchBloggers(); }, [search]);

  async function handleDelete(id: string) {
    await fetch(`/api/bloggers/${id}`, { method: "DELETE" });
    fetchBloggers();
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold tracking-tight">博主管理</h1>
        <Button onClick={() => { setEditing(null); setFormOpen(true); }}>
          <Plus className="mr-2 h-4 w-4" />添加博主
        </Button>
      </div>
      <Input placeholder="搜索博主名称..." value={search} onChange={e => setSearch(e.target.value)} className="max-w-sm" />
      <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
        {bloggers.map(b => (
          <BloggerCard key={b.id} blogger={b} onEdit={b2 => { setEditing(b2); setFormOpen(true); }} onDelete={handleDelete} />
        ))}
      </div>
      {bloggers.length === 0 && (
        <p className="text-center text-muted-foreground py-12">暂无博主，点击上方按钮添加</p>
      )}
      <BloggerForm open={formOpen} onClose={() => setFormOpen(false)} blogger={editing} onSaved={fetchBloggers} />
    </div>
  );
}
```

- [ ] **Step 6: Commit**

```bash
git add -A
git commit -m "feat: add bloggers CRUD page with modal form"
```

---

### Task 7: Positions Page (Table + Pie Chart)

**Files:**
- Create: `src/components/positions/position-table.tsx`
- Create: `src/components/positions/position-form.tsx`
- Create: `src/components/positions/sector-pie-chart.tsx`
- Modify: `src/app/(dashboard)/positions/page.tsx`
- Create: `src/app/api/positions/route.ts`
- Create: `src/app/api/positions/[id]/route.ts`

- [ ] **Step 1: Write Positions API — list & create**

Write `src/app/api/positions/route.ts`:

```typescript
import { NextRequest, NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export async function GET(req: NextRequest) {
  const supabase = await createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const bloggerId = req.nextUrl.searchParams.get("blogger_id");
  if (!bloggerId) return NextResponse.json([]);

  const { data, error } = await supabase
    .from("positions")
    .select("*")
    .eq("blogger_id", bloggerId)
    .order("updated_at", { ascending: false });

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json(data);
}

export async function POST(req: NextRequest) {
  const supabase = await createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  const { data, error } = await supabase.from("positions").insert(body).select().single();
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json(data, { status: 201 });
}
```

- [ ] **Step 2: Write Positions API — update & delete**

Write `src/app/api/positions/[id]/route.ts`:

```typescript
import { NextRequest, NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  const { data, error } = await supabase
    .from("positions")
    .update({ ...body, updated_at: new Date().toISOString() })
    .eq("id", id)
    .select()
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json(data);
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { error } = await supabase.from("positions").delete().eq("id", id);
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ success: true });
}
```

- [ ] **Step 3: Write SectorPieChart component**

Write `src/components/positions/sector-pie-chart.tsx`:

```typescript
"use client";

import { PieChart, Pie, Cell, Tooltip, Legend, ResponsiveContainer } from "recharts";
import type { Position } from "@/lib/types";

const COLORS = ["#3b82f6", "#10b981", "#f59e0b", "#ef4444", "#8b5cf6", "#ec4899", "#06b6d4", "#f97316"];

interface Props {
  positions: Position[];
}

export function SectorPieChart({ positions }: Props) {
  const sectorMap = new Map<string, number>();
  positions.forEach(p => {
    const sector = p.sector || "未分类";
    sectorMap.set(sector, (sectorMap.get(sector) ?? 0) + Number(p.amount));
  });

  const data = Array.from(sectorMap.entries()).map(([name, value]) => ({ name, value }));

  if (data.length === 0) {
    return <div className="flex items-center justify-center h-64 text-muted-foreground">暂无持仓数据</div>;
  }

  return (
    <ResponsiveContainer width="100%" height={320}>
      <PieChart>
        <Pie data={data} cx="50%" cy="50%" outerRadius={100} dataKey="value" label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}>
          {data.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
        </Pie>
        <Tooltip formatter={(value: number) => `¥${value.toLocaleString()}`} />
        <Legend />
      </PieChart>
    </ResponsiveContainer>
  );
}
```

- [ ] **Step 4: Write PositionForm component**

Write `src/components/positions/position-form.tsx`:

```typescript
"use client";

import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { Position } from "@/lib/types";

interface Props {
  open: boolean;
  onClose: () => void;
  onSaved: () => void;
  bloggerId: string;
  position?: Position | null;
}

export function PositionForm({ open, onClose, onSaved, bloggerId, position }: Props) {
  const [fundCode, setFundCode] = useState("");
  const [fundName, setFundName] = useState("");
  const [sector, setSector] = useState("");
  const [amount, setAmount] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (position) {
      setFundCode(position.fund_code); setFundName(position.fund_name);
      setSector(position.sector ?? ""); setAmount(String(position.amount));
    } else {
      setFundCode(""); setFundName(""); setSector(""); setAmount("");
    }
  }, [position, open]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    const body = { fund_code: fundCode, fund_name: fundName, sector: sector || null, amount: Number(amount), blogger_id: bloggerId };
    const url = position ? `/api/positions/${position.id}` : "/api/positions";
    const method = position ? "PUT" : "POST";
    await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    setSaving(false);
    onSaved();
    onClose();
  }

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent>
        <DialogHeader><DialogTitle>{position ? "编辑持仓" : "添加持仓"}</DialogTitle></DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label>基金代码</Label>
              <Input value={fundCode} onChange={e => setFundCode(e.target.value)} required />
            </div>
            <div className="space-y-2">
              <Label>基金名称</Label>
              <Input value={fundName} onChange={e => setFundName(e.target.value)} required />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label>所属行业</Label>
              <Input value={sector} onChange={e => setSector(e.target.value)} placeholder="如：新能源" />
            </div>
            <div className="space-y-2">
              <Label>标的金额 (元)</Label>
              <Input type="number" step="0.01" value={amount} onChange={e => setAmount(e.target.value)} required />
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>取消</Button>
            <Button type="submit" disabled={saving}>{saving ? "保存中..." : "保存"}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
```

- [ ] **Step 5: Write PositionTable component**

Write `src/components/positions/position-table.tsx`:

```typescript
"use client";

import type { Position } from "@/lib/types";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Pencil, Trash2 } from "lucide-react";

interface Props {
  positions: Position[];
  onEdit: (p: Position) => void;
  onDelete: (id: string) => void;
}

export function PositionTable({ positions, onEdit, onDelete }: Props) {
  if (positions.length === 0) {
    return <p className="text-center text-muted-foreground py-8">暂无持仓数据，点击上方按钮添加</p>;
  }

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>基金代码</TableHead>
          <TableHead>基金名称</TableHead>
          <TableHead>所属行业</TableHead>
          <TableHead className="text-right">标的金额</TableHead>
          <TableHead className="w-24">操作</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {positions.map(p => (
          <TableRow key={p.id}>
            <TableCell className="font-mono">{p.fund_code}</TableCell>
            <TableCell>{p.fund_name}</TableCell>
            <TableCell>{p.sector ?? "-"}</TableCell>
            <TableCell className="text-right">¥{Number(p.amount).toLocaleString()}</TableCell>
            <TableCell>
              <div className="flex gap-1">
                <Button variant="ghost" size="icon" onClick={() => onEdit(p)}><Pencil className="h-4 w-4" /></Button>
                <Button variant="ghost" size="icon" onClick={() => onDelete(p.id)}><Trash2 className="h-4 w-4 text-destructive" /></Button>
              </div>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
```

- [ ] **Step 6: Write Positions page**

Write `src/app/(dashboard)/positions/page.tsx`:

```typescript
"use client";

import { useEffect, useState } from "react";
import type { Blogger, Position } from "@/lib/types";
import { PositionTable } from "@/components/positions/position-table";
import { PositionForm } from "@/components/positions/position-form";
import { SectorPieChart } from "@/components/positions/sector-pie-chart";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Plus } from "lucide-react";

export default function PositionsPage() {
  const [bloggers, setBloggers] = useState<Blogger[]>([]);
  const [selectedBloggerId, setSelectedBloggerId] = useState<string>("");
  const [positions, setPositions] = useState<Position[]>([]);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Position | null>(null);

  useEffect(() => {
    fetch("/api/bloggers").then(r => r.json()).then(setBloggers);
  }, []);

  useEffect(() => {
    if (!selectedBloggerId) { setPositions([]); return; }
    fetch(`/api/positions?blogger_id=${selectedBloggerId}`).then(r => r.json()).then(setPositions);
  }, [selectedBloggerId]);

  async function handleDelete(id: string) {
    await fetch(`/api/positions/${id}`, { method: "DELETE" });
    if (selectedBloggerId) {
      fetch(`/api/positions?blogger_id=${selectedBloggerId}`).then(r => r.json()).then(setPositions);
    }
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold tracking-tight">仓位跟踪</h1>

      <div className="flex items-center gap-4">
        <Select value={selectedBloggerId} onValueChange={setSelectedBloggerId}>
          <SelectTrigger className="w-64">
            <SelectValue placeholder="选择基金博主" />
          </SelectTrigger>
          <SelectContent>
            {bloggers.map(b => (<SelectItem key={b.id} value={b.id}>{b.name}</SelectItem>))}
          </SelectContent>
        </Select>
        {selectedBloggerId && (
          <Button onClick={() => { setEditing(null); setFormOpen(true); }}>
            <Plus className="mr-2 h-4 w-4" />添加持仓
          </Button>
        )}
      </div>

      {selectedBloggerId && (
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="lg:col-span-2">
            <PositionTable positions={positions} onEdit={p => { setEditing(p); setFormOpen(true); }} onDelete={handleDelete} />
          </div>
          <Card>
            <CardHeader><CardTitle className="text-base">行业分布</CardTitle></CardHeader>
            <CardContent><SectorPieChart positions={positions} /></CardContent>
          </Card>
        </div>
      )}

      {!selectedBloggerId && (
        <p className="text-center text-muted-foreground py-12">请先选择一个基金博主</p>
      )}

      <PositionForm
        open={formOpen}
        onClose={() => setFormOpen(false)}
        onSaved={() => { fetch(`/api/positions?blogger_id=${selectedBloggerId}`).then(r => r.json()).then(setPositions); }}
        bloggerId={selectedBloggerId}
        position={editing}
      />
    </div>
  );
}
```

- [ ] **Step 7: Commit**

```bash
git add -A
git commit -m "feat: add positions page with table, pie chart, and CRUD"
```

---

### Task 8: Opinion Tracking & AI Extraction

**Files:**
- Create: `src/app/api/articles/route.ts`
- Create: `src/app/api/articles/[id]/route.ts`
- Create: `src/app/api/articles/compare/route.ts`
- Create: `src/components/opinions/article-input.tsx`
- Create: `src/components/opinions/article-list.tsx`
- Create: `src/components/opinions/article-card.tsx`
- Create: `src/components/opinions/compare-view.tsx`
- Modify: `src/app/(dashboard)/opinions/page.tsx`
- Install: `cheerio`, `openai` (DashScope SDK)

- [ ] **Step 1: Install AI & scraping deps**

```bash
npm install cheerio openai
npm install -D @types/node
```

- [ ] **Step 2: Create DashScope AI utility**

Write `src/lib/ai.ts`:

```typescript
import OpenAI from "openai";

const client = new OpenAI({
  apiKey: process.env.DASHSCOPE_API_KEY,
  baseURL: "https://dashscope.aliyuncs.com/compatible-mode/v1",
});

export async function ocrImage(imageUrl: string): Promise<string> {
  const response = await client.chat.completions.create({
    model: "qwen-vl-max",
    messages: [
      {
        role: "user",
        content: [
          { type: "image_url", image_url: { url: imageUrl } },
          { type: "text", text: "请提取这张图片中的所有文字内容。直接输出文字，不要添加额外说明。" },
        ],
      },
    ],
    max_tokens: 2000,
  });
  return response.choices[0].message.content ?? "";
}

export async function analyzeArticle(text: string): Promise<{ summary: string; viewpoint: string; operation: string }> {
  const prompt = `请分析以下基金相关文章内容，输出三个部分：

1. 摘要：用一段话概括文章核心内容（不超过200字）
2. 核心观点：列出文章的核心观点和市场判断（每条一行，用项目符号）
3. 操作建议：提取文章中提到的具体操作建议（如加仓/减仓/调仓），如果没有则写"无"

请用JSON格式输出，字段为 summary, viewpoint, operation。

文章内容：
${text.slice(0, 8000)}`;

  const response = await client.chat.completions.create({
    model: "qwen-max",
    messages: [{ role: "user", content: prompt }],
    temperature: 0.3,
    response_format: { type: "json_object" },
  });

  const content = response.choices[0].message.content ?? "{}";
  return JSON.parse(content);
}
```

- [ ] **Step 3: Write Articles API — GET list & POST (with AI extraction)**

Write `src/app/api/articles/route.ts`:

```typescript
import { NextRequest, NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { ocrImage, analyzeArticle } from "@/lib/ai";
import * as cheerio from "cheerio";

export async function GET(req: NextRequest) {
  const supabase = await createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const date = req.nextUrl.searchParams.get("date");
  const bloggerId = req.nextUrl.searchParams.get("blogger_id");
  const limit = parseInt(req.nextUrl.searchParams.get("limit") ?? "50");

  let query = supabase
    .from("articles")
    .select("*, blogger:blogger_id(name)")
    .order("created_at", { ascending: false })
    .limit(limit);

  // RLS should handle user_id, but we filter via blogger ownership
  // Use inner join pattern: get bloggers owned by user, then articles for those bloggers
  const { data: userBloggers } = await supabase.from("bloggers").select("id").eq("user_id", user.id);
  const bloggerIds = (userBloggers ?? []).map(b => b.id);
  if (bloggerIds.length === 0) return NextResponse.json([]);

  query = query.in("blogger_id", bloggerIds);

  if (date) query = query.eq("published_at", date);
  if (bloggerId) query = query.eq("blogger_id", bloggerId);

  const { data, error } = await query;
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  const articles = (data ?? []).map((a: Record<string, unknown>) => ({
    ...a,
    blogger_name: (a.blogger as Record<string, unknown> | null)?.name ?? "",
    blogger: undefined,
  }));

  return NextResponse.json(articles);
}

export async function POST(req: NextRequest) {
  const supabase = await createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { url, blogger_id, published_at } = await req.json();

  // 1. Fetch article HTML
  let rawText = "";
  let images: string[] = [];
  try {
    const res = await fetch(url, { headers: { "User-Agent": "Mozilla/5.0" } });
    const html = await res.text();
    const $ = cheerio.load(html);
    rawText = $("#js_content").text() || $("article").text() || $("body").text();
    $("img").each((_, el) => {
      const src = $(el).attr("data-src") || $(el).attr("src");
      if (src) images.push(src);
    });
  } catch {
    rawText = "";
  }

  // 2. OCR images in parallel (limit to 5 images to avoid timeout)
  const ocrResults = await Promise.all(
    images.slice(0, 5).map(async (imgUrl) => {
      try { return await ocrImage(imgUrl); }
      catch { return ""; }
    })
  );
  const ocrText = ocrResults.filter(Boolean).join("\n---\n");

  // 3. AI analysis
  const fullText = `${rawText}\n\n图片文字内容：\n${ocrText}`;
  let summary = "", viewpoint = "", operation = "";
  if (fullText.trim()) {
    try {
      const analysis = await analyzeArticle(fullText);
      summary = analysis.summary ?? "";
      viewpoint = analysis.viewpoint ?? "";
      operation = analysis.operation ?? "";
    } catch {}
  }

  // 4. Save to DB
  const { data, error } = await supabase
    .from("articles")
    .insert({
      blogger_id, url, published_at,
      raw_text: rawText.slice(0, 10000),
      ocr_text: ocrText.slice(0, 10000),
      summary, viewpoint, operation,
    })
    .select()
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json(data, { status: 201 });
}
```

- [ ] **Step 4: Write Articles single API — GET & DELETE**

Write `src/app/api/articles/[id]/route.ts`:

```typescript
import { NextRequest, NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createServerSupabaseClient();
  const { data, error } = await supabase.from("articles").select("*, blogger:blogger_id(name)").eq("id", id).single();
  if (error) return NextResponse.json({ error: error.message }, { status: 404 });

  const article = {
    ...data,
    blogger_name: (data.blogger as Record<string, unknown> | null)?.name ?? "",
    blogger: undefined,
  };
  return NextResponse.json(article);
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createServerSupabaseClient();
  const { error } = await supabase.from("articles").delete().eq("id", id);
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ success: true });
}
```

- [ ] **Step 5: Write Compare API**

Write `src/app/api/articles/compare/route.ts`:

```typescript
import { NextRequest, NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { analyzeArticle } from "@/lib/ai";

export async function GET(req: NextRequest) {
  const supabase = await createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const date = req.nextUrl.searchParams.get("date");
  const bloggerIds = req.nextUrl.searchParams.get("blogger_ids")?.split(",") ?? [];

  if (!date || bloggerIds.length < 2) {
    return NextResponse.json({ error: "Need date and at least 2 blogger_ids" }, { status: 400 });
  }

  const { data: articles } = await supabase
    .from("articles")
    .select("*, blogger:blogger_id(name)")
    .eq("published_at", date)
    .in("blogger_id", bloggerIds);

  if (!articles || articles.length < 2) {
    return NextResponse.json({ articles: articles ?? [], common_points: "", divergent_points: "" });
  }

  const articlesWithNames = articles.map(a => ({
    ...a,
    blogger_name: (a.blogger as Record<string, unknown> | null)?.name ?? "",
    blogger: undefined,
  }));

  // Use AI to compare viewpoints
  const comparisonText = articlesWithNames
    .map(a => `【${a.blogger_name}】\n观点：${a.viewpoint ?? "无"}\n操作：${a.operation ?? "无"}`)
    .join("\n\n");

  let commonPoints = "", divergentPoints = "";
  try {
    const prompt = `请对比以下多位基金博主的观点，输出两段：

共同观点：归纳多位博主一致看好的行业/方向、一致的操作建议
分歧观点：归纳博主之间观点的差异和矛盾之处

请用JSON格式输出，字段为 common_points, divergent_points。

${comparisonText}`;

    const OpenAI = (await import("openai")).default;
    const client = new OpenAI({
      apiKey: process.env.DASHSCOPE_API_KEY,
      baseURL: "https://dashscope.aliyuncs.com/compatible-mode/v1",
    });
    const response = await client.chat.completions.create({
      model: "qwen-max",
      messages: [{ role: "user", content: prompt }],
      temperature: 0.3,
      response_format: { type: "json_object" },
    });
    const result = JSON.parse(response.choices[0].message.content ?? "{}");
    commonPoints = result.common_points ?? "";
    divergentPoints = result.divergent_points ?? "";
  } catch {}

  return NextResponse.json({ articles: articlesWithNames, common_points: commonPoints, divergent_points: divergentPoints });
}
```

- [ ] **Step 6: Write ArticleInput component**

Write `src/components/opinions/article-input.tsx`:

```typescript
"use client";

import { useEffect, useState } from "react";
import type { Blogger } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Loader2 } from "lucide-react";

interface Props {
  onExtracted: () => void;
}

export function ArticleInput({ onExtracted }: Props) {
  const [bloggers, setBloggers] = useState<Blogger[]>([]);
  const [bloggerId, setBloggerId] = useState("");
  const [url, setUrl] = useState("");
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [extracting, setExtracting] = useState(false);

  useEffect(() => {
    fetch("/api/bloggers").then(r => r.json()).then(setBloggers);
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!bloggerId || !url) return;
    setExtracting(true);
    await fetch("/api/articles", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ blogger_id: bloggerId, url, published_at: date }),
    });
    setExtracting(false);
    setUrl("");
    onExtracted();
  }

  return (
    <Card>
      <CardHeader><CardTitle className="text-lg">添加文章</CardTitle></CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="flex flex-wrap gap-3 items-end">
          <div className="space-y-1 flex-1 min-w-[150px]">
            <Label>基金博主</Label>
            <Select value={bloggerId} onValueChange={setBloggerId}>
              <SelectTrigger><SelectValue placeholder="选择博主" /></SelectTrigger>
              <SelectContent>
                {bloggers.map(b => (<SelectItem key={b.id} value={b.id}>{b.name}</SelectItem>))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1 flex-1 min-w-[150px]">
            <Label>发布日期</Label>
            <Input type="date" value={date} onChange={e => setDate(e.target.value)} required />
          </div>
          <div className="space-y-1 flex-[2] min-w-[250px]">
            <Label>文章链接</Label>
            <Input type="url" value={url} onChange={e => setUrl(e.target.value)} placeholder="粘贴公众号文章链接" required />
          </div>
          <Button type="submit" disabled={extracting || !bloggerId}>
            {extracting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            {extracting ? "提取中..." : "提取分析"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
```

- [ ] **Step 7: Write ArticleList component**

Write `src/components/opinions/article-list.tsx`:

```typescript
"use client";

import type { Article } from "@/lib/types";
import { ArticleCard } from "./article-card";

interface Props {
  articles: (Article & { blogger_name: string })[];
  onDelete: (id: string) => void;
}

export function ArticleList({ articles, onDelete }: Props) {
  if (articles.length === 0) {
    return <p className="text-center text-muted-foreground py-8">暂无文章数据</p>;
  }

  return (
    <div className="space-y-3">
      {articles.map(a => (<ArticleCard key={a.id} article={a} onDelete={onDelete} />))}
    </div>
  );
}
```

- [ ] **Step 8: Write ArticleCard component**

Write `src/components/opinions/article-card.tsx`:

```typescript
"use client";

import type { Article } from "@/lib/types";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Trash2 } from "lucide-react";

interface Props {
  article: Article & { blogger_name: string };
  onDelete: (id: string) => void;
}

export function ArticleCard({ article, onDelete }: Props) {
  return (
    <Card>
      <CardContent className="p-4">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2">
            <span className="font-semibold">{article.blogger_name}</span>
            <Badge variant="outline">{article.published_at}</Badge>
          </div>
          <Button variant="ghost" size="icon" onClick={() => onDelete(article.id)}>
            <Trash2 className="h-4 w-4 text-destructive" />
          </Button>
        </div>
        {article.summary && <p className="text-sm mb-2"><span className="font-medium">摘要：</span>{article.summary}</p>}
        {article.viewpoint && (
          <div className="text-sm mb-2">
            <span className="font-medium">核心观点：</span>
            <div className="whitespace-pre-wrap text-muted-foreground mt-1">{article.viewpoint}</div>
          </div>
        )}
        {article.operation && (
          <div className="text-sm">
            <span className="font-medium">操作建议：</span>
            <span className="text-muted-foreground ml-1">{article.operation}</span>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
```

- [ ] **Step 9: Write CompareView component**

Write `src/components/opinions/compare-view.tsx`:

```typescript
"use client";

import { useState } from "react";
import type { Article, CompareResult } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Loader2, GitCompare } from "lucide-react";

export function CompareView() {
  const [date, setDate] = useState("");
  const [result, setResult] = useState<CompareResult | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleCompare() {
    if (!date) return;
    // Get all articles for this date to find blogger_ids
    setLoading(true);
    const res = await fetch(`/api/articles?date=${date}`);
    const articles: (Article & { blogger_name: string })[] = await res.json();

    if (articles.length < 2) {
      setResult({ date, articles, common_points: "需要至少两位博主才能对比", divergent_points: "" });
      setLoading(false);
      return;
    }

    const bloggerIds = [...new Set(articles.map(a => a.blogger_id))].join(",");
    const compRes = await fetch(`/api/articles/compare?date=${date}&blogger_ids=${bloggerIds}`);
    const data: CompareResult = await compRes.json();
    setResult(data);
    setLoading(false);
  }

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader><CardTitle className="text-lg">观点对比</CardTitle></CardHeader>
        <CardContent>
          <div className="flex items-end gap-3">
            <div className="space-y-1">
              <Label>选择日期</Label>
              <Input type="date" value={date} onChange={e => setDate(e.target.value)} />
            </div>
            <Button onClick={handleCompare} disabled={loading || !date}>
              {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              <GitCompare className="mr-2 h-4 w-4" />
              开始对比
            </Button>
          </div>
        </CardContent>
      </Card>

      {result && (
        <div className="grid gap-4 lg:grid-cols-2">
          <Card>
            <CardHeader><CardTitle className="text-base text-green-600">共同观点</CardTitle></CardHeader>
            <CardContent><p className="text-sm whitespace-pre-wrap">{result.common_points || "暂无分析结果"}</p></CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle className="text-base text-orange-600">分歧观点</CardTitle></CardHeader>
            <CardContent><p className="text-sm whitespace-pre-wrap">{result.divergent_points || "暂无分析结果"}</p></CardContent>
          </Card>
          <div className="lg:col-span-2 space-y-3">
            <h3 className="font-semibold">各博主观点</h3>
            {result.articles.map(a => (
              <Card key={a.id}>
                <CardContent className="p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="font-semibold">{a.blogger_name}</span>
                    <Badge variant="secondary">{a.published_at}</Badge>
                  </div>
                  {a.viewpoint && <div className="text-sm whitespace-pre-wrap text-muted-foreground">{a.viewpoint}</div>}
                  {a.operation && <p className="text-sm mt-1"><span className="font-medium">操作：</span>{a.operation}</p>}
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
```

- [ ] **Step 10: Write Opinions page**

Write `src/app/(dashboard)/opinions/page.tsx`:

```typescript
"use client";

import { useEffect, useState, useCallback } from "react";
import type { Article } from "@/lib/types";
import { ArticleInput } from "@/components/opinions/article-input";
import { ArticleList } from "@/components/opinions/article-list";
import { CompareView } from "@/components/opinions/compare-view";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export default function OpinionsPage() {
  const [articles, setArticles] = useState<(Article & { blogger_name: string })[]>([]);
  const [filterDate, setFilterDate] = useState("");

  const fetchArticles = useCallback(() => {
    const params = new URLSearchParams();
    if (filterDate) params.set("date", filterDate);
    fetch(`/api/articles?${params}`).then(r => r.json()).then(setArticles);
  }, [filterDate]);

  useEffect(() => { fetchArticles(); }, [fetchArticles]);

  async function handleDelete(id: string) {
    await fetch(`/api/articles/${id}`, { method: "DELETE" });
    fetchArticles();
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold tracking-tight">观点跟踪</h1>

      <ArticleInput onExtracted={fetchArticles} />

      <Tabs defaultValue="list">
        <TabsList>
          <TabsTrigger value="list">文章列表</TabsTrigger>
          <TabsTrigger value="compare">观点对比</TabsTrigger>
        </TabsList>
        <TabsContent value="list" className="mt-4 space-y-4">
          <div className="flex items-center gap-3">
            <Label>筛选日期</Label>
            <Input type="date" value={filterDate} onChange={e => setFilterDate(e.target.value)} className="w-48" />
            {filterDate && (
              <button onClick={() => setFilterDate("")} className="text-sm text-primary hover:underline">清除</button>
            )}
          </div>
          <ArticleList articles={articles} onDelete={handleDelete} />
        </TabsContent>
        <TabsContent value="compare" className="mt-4">
          <CompareView />
        </TabsContent>
      </Tabs>
    </div>
  );
}
```

- [ ] **Step 11: Commit**

```bash
git add -A
git commit -m "feat: add opinion tracking with AI extraction and comparison"
```

---

### Task 9: Profile Page

**Files:**
- Modify: `src/app/(dashboard)/profile/page.tsx`

- [ ] **Step 1: Write Profile page**

Write `src/app/(dashboard)/profile/page.tsx`:

```typescript
"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { User } from "@supabase/supabase-js";

export default function ProfilePage() {
  const [user, setUser] = useState<User | null>(null);
  const [newPassword, setNewPassword] = useState("");
  const [msg, setMsg] = useState("");
  const supabase = createClient();

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => setUser(data.user));
  }, []);

  async function handleChangePassword(e: React.FormEvent) {
    e.preventDefault();
    setMsg("");
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    if (error) setMsg(error.message);
    else { setMsg("密码修改成功"); setNewPassword(""); }
  }

  if (!user) return null;

  return (
    <div className="space-y-6 max-w-2xl">
      <h1 className="text-2xl font-bold tracking-tight">个人中心</h1>

      <Card>
        <CardHeader>
          <CardTitle>账号信息</CardTitle>
          <CardDescription>您的登录信息</CardDescription>
        </CardHeader>
        <CardContent className="space-y-2 text-sm">
          <div><span className="text-muted-foreground">邮箱：</span>{user.email}</div>
          <div><span className="text-muted-foreground">注册时间：</span>{new Date(user.created_at).toLocaleDateString("zh-CN")}</div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>修改密码</CardTitle>
          <CardDescription>输入新密码进行修改</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleChangePassword} className="flex items-end gap-3">
            <div className="space-y-2 flex-1">
              <Label htmlFor="new-password">新密码</Label>
              <Input id="new-password" type="password" value={newPassword} onChange={e => setNewPassword(e.target.value)} required minLength={6} className="max-w-xs" />
            </div>
            <Button type="submit">修改</Button>
          </form>
          {msg && <p className="text-sm mt-3 text-muted-foreground">{msg}</p>}
        </CardContent>
      </Card>
    </div>
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add -A
git commit -m "feat: add profile page with password change"
```

---

### Task 10: Supabase Database Setup

**Note:** This task requires a real Supabase project. Create one at https://supabase.com before running.

**Files:**
- Create: `supabase/migrations/001_initial_schema.sql`
- Create: `supabase/migrations/002_rls_policies.sql`

- [ ] **Step 1: Create initial schema migration**

Write `supabase/migrations/001_initial_schema.sql`:

```sql
-- Bloggers table
CREATE TABLE bloggers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  bio TEXT,
  avatar_url TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Positions table
CREATE TABLE positions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  blogger_id UUID NOT NULL REFERENCES bloggers(id) ON DELETE CASCADE,
  fund_code TEXT NOT NULL,
  fund_name TEXT NOT NULL,
  sector TEXT,
  amount NUMERIC(12,2) DEFAULT 0,
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Articles table
CREATE TABLE articles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  blogger_id UUID NOT NULL REFERENCES bloggers(id) ON DELETE CASCADE,
  url TEXT NOT NULL,
  raw_text TEXT,
  ocr_text TEXT,
  summary TEXT,
  viewpoint TEXT,
  operation TEXT,
  published_at DATE NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Indexes
CREATE INDEX idx_bloggers_user_id ON bloggers(user_id);
CREATE INDEX idx_positions_blogger_id ON positions(blogger_id);
CREATE INDEX idx_articles_blogger_id ON articles(blogger_id);
CREATE INDEX idx_articles_published_at ON articles(published_at);
```

- [ ] **Step 2: Create RLS policies migration**

Write `supabase/migrations/002_rls_policies.sql`:

```sql
-- Enable RLS
ALTER TABLE bloggers ENABLE ROW LEVEL SECURITY;
ALTER TABLE positions ENABLE ROW LEVEL SECURITY;
ALTER TABLE articles ENABLE ROW LEVEL SECURITY;

-- Bloggers policies
CREATE POLICY "Users can view own bloggers" ON bloggers
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own bloggers" ON bloggers
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own bloggers" ON bloggers
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own bloggers" ON bloggers
  FOR DELETE USING (auth.uid() = user_id);

-- Positions policies (via blogger ownership)
CREATE POLICY "Users can view positions of own bloggers" ON positions
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM bloggers WHERE bloggers.id = positions.blogger_id AND bloggers.user_id = auth.uid())
  );

CREATE POLICY "Users can insert positions for own bloggers" ON positions
  FOR INSERT WITH CHECK (
    EXISTS (SELECT 1 FROM bloggers WHERE bloggers.id = positions.blogger_id AND bloggers.user_id = auth.uid())
  );

CREATE POLICY "Users can update positions of own bloggers" ON positions
  FOR UPDATE USING (
    EXISTS (SELECT 1 FROM bloggers WHERE bloggers.id = positions.blogger_id AND bloggers.user_id = auth.uid())
  );

CREATE POLICY "Users can delete positions of own bloggers" ON positions
  FOR DELETE USING (
    EXISTS (SELECT 1 FROM bloggers WHERE bloggers.id = positions.blogger_id AND bloggers.user_id = auth.uid())
  );

-- Articles policies (via blogger ownership)
CREATE POLICY "Users can view articles of own bloggers" ON articles
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM bloggers WHERE bloggers.id = articles.blogger_id AND bloggers.user_id = auth.uid())
  );

CREATE POLICY "Users can insert articles for own bloggers" ON articles
  FOR INSERT WITH CHECK (
    EXISTS (SELECT 1 FROM bloggers WHERE bloggers.id = articles.blogger_id AND bloggers.user_id = auth.uid())
  );

CREATE POLICY "Users can delete articles of own bloggers" ON articles
  FOR DELETE USING (
    EXISTS (SELECT 1 FROM bloggers WHERE bloggers.id = articles.blogger_id AND bloggers.user_id = auth.uid())
  );
```

- [ ] **Step 3: Create supabase directory**

```bash
mkdir -p supabase/migrations
```

Then write both SQL files above.

- [ ] **Step 4: Commit**

```bash
git add -A
git commit -m "feat: add Supabase migrations with schema and RLS policies"
```

---

### Task 11: Final Polish — Build Verification & Fixes

**Files:**
- All files (build check)

- [ ] **Step 1: Run build to catch errors**

```bash
npm run build
```

Fix any TypeScript/build errors found.

- [ ] **Step 2: Verify all pages compile**

Check each route has a page file:
- `src/app/login/page.tsx`
- `src/app/(dashboard)/page.tsx`
- `src/app/(dashboard)/bloggers/page.tsx`
- `src/app/(dashboard)/opinions/page.tsx`
- `src/app/(dashboard)/positions/page.tsx`
- `src/app/(dashboard)/profile/page.tsx`

- [ ] **Step 3: Verify all API routes exist**

Check all API route files:
- `src/app/api/bloggers/route.ts`
- `src/app/api/bloggers/[id]/route.ts`
- `src/app/api/bloggers/stats/route.ts`
- `src/app/api/positions/route.ts`
- `src/app/api/positions/[id]/route.ts`
- `src/app/api/articles/route.ts`
- `src/app/api/articles/[id]/route.ts`
- `src/app/api/articles/compare/route.ts`

- [ ] **Step 4: Commit**

```bash
git add -A
git commit -m "chore: build verification and final polish"
```

---

## Implementation Order Summary

| Order | Task | Depends On |
|-------|------|-----------|
| 1 | Scaffold Next.js project | — |
| 2 | Supabase client + types | 1 |
| 3 | Auth middleware + login page | 2 |
| 4 | Dashboard layout + sidebar | 3 |
| 5 | Home page (stats + feed) | 4 |
| 6 | Bloggers CRUD | 5 |
| 7 | Positions (table + chart) | 5 |
| 8 | Opinions (AI extraction) | 5 |
| 9 | Profile page | 4 |
| 10 | Supabase DB migrations | — (independent, needs Supabase project) |
| 11 | Build verification & polish | 1-10 |
