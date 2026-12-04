import type { Metadata, Viewport } from "next";
import "./globals.css";
import { Providers } from "./providers";
import Header from "@/components/Header";
import Footer from "@/components/Footer";

const description =
  "Sarees, lehengas and kurtas from Anjali Boutique, a family tailoring shop of 27 years. Cash on delivery.";

export const metadata: Metadata = {
  metadataBase: new URL("https://anjali-boutique.vercel.app"),
  title: {
    default: "Anjali Boutique | Sarees, lehengas and kurtas",
    template: "%s | Anjali Boutique",
  },
  description,
  openGraph: {
    title: "Anjali Boutique",
    description,
    url: "/",
    siteName: "Anjali Boutique",
    locale: "en_IN",
    type: "website",
  },
};

export const viewport: Viewport = {
  themeColor: "#7a1f2b",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="font-sans antialiased">
        <Providers>
          <Header />
          <main className="min-h-[70vh]">{children}</main>
          <Footer />
        </Providers>
      </body>
    </html>
  );
}
