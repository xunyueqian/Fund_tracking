"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { User } from "@supabase/supabase-js";

export default function ProfilePage() {
  const [user, setUser] = useState<User | null>(null);
  const [newPassword, setNewPassword] = useState("");
  const [msg, setMsg] = useState("");
  const supabase = createClient();

  useEffect(() => {
    supabase.auth.getUser().then(({ data }: { data: { user: User | null } }) => setUser(data.user));
  }, [supabase]);

  async function handleChangePassword(e: React.FormEvent) {
    e.preventDefault();
    setMsg("");
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    if (error) setMsg(error.message);
    else {
      setMsg("密码修改成功");
      setNewPassword("");
    }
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
          <div>
            <span className="text-muted-foreground">邮箱：</span>
            {user.email}
          </div>
          <div>
            <span className="text-muted-foreground">注册时间：</span>
            {new Date(user.created_at).toLocaleDateString("zh-CN")}
          </div>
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
              <Input
                id="new-password"
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                required
                minLength={6}
                className="max-w-xs"
              />
            </div>
            <Button type="submit">修改</Button>
          </form>
          {msg && (
            <p className="text-sm mt-3 text-muted-foreground">{msg}</p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
