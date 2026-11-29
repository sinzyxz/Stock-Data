import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "StockZone — แนวรับ · แนวต้าน",
  description: "สำรวจราคาปิดและโซนแนวรับแนวต้านจากข้อมูลตัวอย่างใน Stock-Data",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="th"><body>{children}</body></html>;
}
