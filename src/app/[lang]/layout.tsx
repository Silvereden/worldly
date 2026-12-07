import type { Metadata, Viewport } from "next";
import { Fraunces, Inter } from "next/font/google";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { TabBar } from "@/components/TabBar";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { dir, isLocale, LOCALES } from "@/i18n/config";
import { I18nProvider } from "@/i18n/I18nProvider";
import { messagesFor } from "@/i18n/t";
import "../globals.css";

const inter = Inter({ variable: "--font-inter", subsets: ["latin", "cyrillic"] });
const fraunces = Fraunces({ variable: "--font-fraunces", subsets: ["latin"] });

export const metadata: Metadata = {
  title: { default: "Worldly — Comprendre le monde", template: "%s · Worldly" },
  description: "Comprendre le monde, à votre rythme : découvertes du jour, histoire, pays et dirigeants du monde, jeu en famille.",
  appleWebApp: { capable: true, title: "Worldly", statusBarStyle: "default" },
  icons: { icon: "/icon.svg", apple: "/apple-touch-icon.png" },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f6f3ee" },
    { media: "(prefers-color-scheme: dark)", color: "#14130f" },
  ],
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export function generateStaticParams() {
  return LOCALES.map((lang) => ({ lang }));
}

// Applique le thème avant l'affichage pour éviter un flash de la mauvaise couleur.
const themeScript = `try{var s=JSON.parse(localStorage.getItem('worldly:v1')||'{}').theme||'system';var d=s==='dark'||(s==='system'&&matchMedia('(prefers-color-scheme: dark)').matches);document.documentElement.dataset.theme=d?'dark':'light'}catch(e){}`;

export default async function RootLayout({ children, params }: LayoutProps<"/[lang]">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  return (
    <html lang={lang} dir={dir(lang)} className={`${inter.variable} ${fraunces.variable} h-full antialiased`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="min-h-full">
        <I18nProvider lang={lang} messages={messagesFor(lang)}>
          <Suspense fallback={null}>
            <LanguageSwitcher />
          </Suspense>
          {children}
          <Suspense fallback={<TabBar lang={lang} static />}>
            <TabBar lang={lang} />
          </Suspense>
        </I18nProvider>
      </body>
    </html>
  );
}
