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
