"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { BarChart3, Users, Newspaper, PieChart, UserCircle, LogOut, Home, GitCompare } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";

const navItems = [
  { href: "/", label: "首页", icon: Home },
  { href: "/bloggers", label: "博主管理", icon: Users },
  { href: "/opinions", label: "观点跟踪", icon: Newspaper },
  { href: "/positions", label: "仓位跟踪", icon: PieChart },
  { href: "/positions/compare", label: "仓位对比", icon: GitCompare },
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
    <aside className="flex h-full w-64 flex-col border-r bg-card shrink-0">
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
              pathname === href || (href !== "/" && pathname.startsWith(href))
                ? "bg-accent text-accent-foreground font-medium"
                : "text-muted-foreground"
            )}
          >
            <Icon className="h-4 w-4" />
            {label}
          </Link>
        ))}
      </nav>
      <div className="border-t p-3">
        <Button
          variant="ghost"
          className="w-full justify-start gap-3 text-muted-foreground"
          onClick={handleSignOut}
        >
          <LogOut className="h-4 w-4" />
          退出登录
        </Button>
      </div>
    </aside>
  );
}
