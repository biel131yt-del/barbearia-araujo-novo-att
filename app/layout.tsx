import type { Metadata, Viewport } from "next";
import { Inter, Bebas_Neue } from "next/font/google";
import "./globals.css";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getAdminUser } from "@/lib/auth";
import AppManifest from "@/components/AppManifest";
import ThemeProvider from "@/components/ThemeProvider";
import NotificationConsent from "@/components/NotificationConsent";
import InstallApp from "@/components/InstallApp";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });
const bebasNeue = Bebas_Neue({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-display",
});

export const metadata: Metadata = {
  metadataBase: new URL("https://barbearia-araujo-projeto-novo.vercel.app"),
  title: "Barbearia Felipe Araújo — Agende seu corte",
  description:
    "Agende corte, barba e combo na Barbearia Felipe Araújo. Rápido, pelo celular, com reserva pelo aplicativo.",
  icons: [
    { rel: "icon", type: "image/png", url: "/logo-felipe-araujo.png" },
    { rel: "apple-touch-icon", url: "/logo-felipe-araujo.png" },
  ],
  openGraph: {
    type: "website",
    locale: "pt_BR",
    url: "/",
    siteName: "Barbearia Felipe Araújo",
    title: "Barbearia Felipe Araújo — Agende seu corte",
    description:
      "Escolha o serviço, o dia e a hora. Reserve seu horário diretamente pelo site.",
    images: [
      {
        url: "/logo-felipe-araujo.png",
        width: 361,
        height: 506,
        alt: "Logo da Barbearia Felipe Araújo",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Barbearia Felipe Araújo — Agende seu corte",
    description:
      "Escolha o serviço, o dia e a hora. Reserve seu horário diretamente pelo site.",
    images: ["/logo-felipe-araujo.png"],
  },
  appleWebApp: { capable: true, statusBarStyle: "default" },
};

export const viewport: Viewport = {
  themeColor: "#0A2540",
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = (await headers()).get("x-barbearia-page") || "/";
  const adminArea = pathname.startsWith("/admin");
  const admin = adminArea ? await getAdminUser() : null;
  if (adminArea && pathname !== "/admin/login" && admin?.role !== "admin")
    redirect(`/admin/login?next=${encodeURIComponent(pathname)}`);
  return (
    <html lang="pt-BR" suppressHydrationWarning>
      <head>
        <AppManifest initialAdmin={admin?.role === "admin"} />
      </head>
      <body
        className={`${inter.variable} ${bebasNeue.variable} bg-brand-950 text-slate-100 antialiased`}
      >
        <ThemeProvider />
        {children}
        <NotificationConsent />
        <InstallApp />
      </body>
    </html>
  );
}
