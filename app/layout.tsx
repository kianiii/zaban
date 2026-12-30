import type { Metadata, Viewport } from "next";
import "@fontsource-variable/vazirmatn";
import { Shell } from "@/components/Shell";
import "./globals.css";


export const metadata: Metadata = {
  title: "پیگیری مطالعه Eteach",
  description: "برنامه از ۸ دی ۱۴۰۵، شروع پوشه درس ۴ به‌همراه مرور پوشه‌های قبلی",
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    title: "Eteach",
    statusBarStyle: "default",
  },
};

export const viewport: Viewport = {
  themeColor: "#f3ead8",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fa" dir="rtl">
      <body className="antialiased">
        <Shell>{children}</Shell>
      </body>
    </html>
  );
}
