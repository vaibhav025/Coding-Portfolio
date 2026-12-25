import type { Metadata, Viewport } from "next";
import { site } from "@/content/site";
import "./globals.css";

const host = process.env.NEXT_PUBLIC_SITE_URL || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000");
const title = `${site.name}, ${site.tagline}`;
export const metadata: Metadata = {
  metadataBase: new URL(host), title, description: site.description, alternates: { canonical: "/" },
  authors: [{ name: site.name, url: site.github }],
  openGraph: { type: "website", title, description: site.description, url: "/", siteName: site.name, locale: "en_IN", images: [{ url: "/og.jpg", width: 1200, height: 630, alt: `${site.name}’s portfolio: Byte, a green robot, in front of large white 3D letters` }] },
  twitter: { card: "summary_large_image", title, description: site.description, images: ["/og.jpg"] },
};
export const viewport: Viewport = { themeColor: "#000000", colorScheme: "dark", viewportFit: "cover", width: "device-width", initialScale: 1 };

const ld = { "@context": "https://schema.org", "@type": "Person", name: site.name, url: host, email: `mailto:${site.email}`, jobTitle: "AI/ML and web developer", address: { "@type": "PostalAddress", addressLocality: "Delhi", addressCountry: "IN" }, sameAs: [site.github, site.linkedin] };

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: "(function(h,l){h.add('js');if(!l.hash&&!/[?&](debug|nogl)/.test(l.search)&&!matchMedia('(prefers-reduced-motion: reduce)').matches){h.add('intro');setTimeout(function(){h.remove('intro')},11000)}})(document.documentElement.classList,location)" }} />
        {["inter-tight", "inter"].map((f) => <link key={f} rel="preload" href={`/fonts/${f}.woff2`} as="font" type="font/woff2" crossOrigin="anonymous" />)}
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
