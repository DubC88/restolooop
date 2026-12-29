import "../public/brand/restolooop.css";
import "./globals.css";
import "./onboarding.css";
import { LanguageProvider } from "./language";
import Providers from "./providers";
export const metadata = {
  title: "Restolooop · Passeport",
  description: "Découvrez les restos de Montréal et de Laval.",
  robots: { index: false, follow: false },
  icons: { icon: "/brand/logos/ribbon-green.svg" },
};
export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="fr-CA">
      <body>
        <LanguageProvider>
          <Providers>{children}</Providers>
        </LanguageProvider>
      </body>
    </html>
  );
}
