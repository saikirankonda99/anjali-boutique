import type { Metadata, Viewport } from "next";
import "./globals.css";
import { Providers } from "./providers";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { SHOP } from "@/lib/shop";

const description =
  "Sarees, lehengas, kurtas and tailoring from Anjali Boutique. Book stitching online. Cash on delivery.";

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

// Tells Google where the shop is, so it can show up in local searches.
const shopListing = {
  "@context": "https://schema.org",
  "@type": "ClothingStore",
  name: SHOP.name,
  url: "https://anjali-boutique.vercel.app",
  telephone: SHOP.phoneLink,
  email: SHOP.email,
  address: {
    "@type": "PostalAddress",
    streetAddress: SHOP.street,
    addressLocality: SHOP.city,
    addressRegion: SHOP.state,
    postalCode: SHOP.pincode,
    addressCountry: SHOP.country,
  },
  openingHoursSpecification: [
    {
      "@type": "OpeningHoursSpecification",
      dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"],
      opens: "09:00",
      closes: "20:30",
    },
    { "@type": "OpeningHoursSpecification", dayOfWeek: "Sunday", opens: "10:30", closes: "19:00" },
  ],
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
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(shopListing) }} />
        <Providers>
          <Header />
          <main className="min-h-[70vh]">{children}</main>
          <Footer />
        </Providers>
      </body>
    </html>
  );
}
