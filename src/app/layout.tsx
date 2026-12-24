import type { Metadata, Viewport } from 'next';
import { AndroidBackHandler } from '@/components/AndroidBackHandler';
import './globals.css';

export const metadata: Metadata = {
  title: '学情档案 · 1对1家教助教',
  description: '面向大学生家教的状态驱动型学生学情档案与课后智能整理工具',
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: 'cover',
  themeColor: '#F6F7F9',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN">
      <body className="bg-[#F6F7F9] text-[#1F2937] antialiased">
        <AndroidBackHandler />
        <main className="mx-auto min-h-screen w-full max-w-[480px] bg-[#F6F7F9] pt-[env(safe-area-inset-top)]">
          {children}
        </main>
      </body>
    </html>
  );
}
