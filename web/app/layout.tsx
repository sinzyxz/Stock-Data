import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "StockZone — แนวรับ · แนวต้าน",
  description: "สำรวจราคาปิดและโซนแนวรับแนวต้านจากฐานข้อมูล Stock-Data เพื่อการเรียนรู้ส่วนตัว",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="th"><body>{children}</body></html>;
}
