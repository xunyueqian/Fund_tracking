import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "基金博主跟踪分析",
  description: "跟踪基金博主观点与持仓变动",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-CN" suppressHydrationWarning>
      <body className="font-sans antialiased">{children}</body>
    </html>
  );
}
