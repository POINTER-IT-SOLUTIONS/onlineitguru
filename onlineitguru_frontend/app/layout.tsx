
import type { Metadata } from "next";
import { Inter, Outfit } from "next/font/google";
import "./globals.css";
import { cookies } from "next/headers";
import Script from "next/script";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

const outfit = Outfit({
  variable: "--font-inter",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  applicationName: "OnlineITGuru",
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_APP_URL || "https://onlineitguru.com"
  ),
  title: {
    default: "OnlineITGuru — Expert-Led Online IT Training",
    template: "%s",
  },
  description:
    "Learn AI, Data Science, Cloud Computing, DevOps & more with expert-led online training at OnlineITGuru. Enroll today with 100% Job Assistance.",
  keywords: [
    "online IT training",
    "AI courses",
    "data science",
    "cloud computing",
    "DevOps",
    "OnlineITGuru",
    "online courses",
    "IT certification",
  ],
  icons: {
    icon: [
      { url: "/favicon.jpeg", type: "image/jpeg" },
      { url: "/favicon.ico" },
    ],
    shortcut: "/favicon.jpeg",
    apple: "/favicon.jpeg",
  },
  openGraph: {
    title: "OnlineITGuru — Expert-Led Online IT Training",
    description:
      "Learn AI, Data Science, Cloud Computing & more. 500+ courses with 100% Job Assistance.",
    type: "website",
    siteName: "OnlineITGuru",
    images: [
      {
        url: "/og-image.png",
        width: 1200,
        height: 630,
        alt: "OnlineITGuru",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    site: "@onlineitguru",
    title: "OnlineITGuru — Expert-Led Online IT Training",
    description:
      "Learn AI, Data Science, Cloud Computing & more. 500+ courses with 100% Job Assistance.",
    images: ["/og-image.png"],
  },
};

import AppWrapper from "@/components/layout/AppWrapper";

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const cookieStore = await cookies();

  const isBannerDismissed =
    cookieStore.get("dismiss_global_offer")?.value === "true";

  return (
    <html lang="en">
      <head>
        <link rel="icon" href="/favicon.jpeg" type="image/jpeg" />
        <link rel="shortcut icon" href="/favicon.jpeg" type="image/jpeg" />
        <link rel="apple-touch-icon" href="/favicon.jpeg" />
        {/* Google Site Name Schema */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "WebSite",
              "name": "OnlineITGuru",
              "alternateName": ["Online IT Guru", "OnlineITGuru.com"],
              "url": "https://onlineitguru.com"
            })
          }}
        />
      </head>

      <body
        className={`${inter.variable} ${inter.className} font-inter antialiased`}
      >
        {/* Google Tag Manager */}
        <Script id="google-tag-manager" strategy="afterInteractive">
          {`
            (function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':
            new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],
            j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src=
            'https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);
            })(window,document,'script','dataLayer','GTM-MJXT69C4');
          `}
        </Script>

        {/* Google Tag Manager (noscript fallback) */}
        <noscript>
          <iframe
            src="https://www.googletagmanager.com/ns.html?id=GTM-MJXT69C4"
            height="0"
            width="0"
            style={{ display: "none", visibility: "hidden" }}
          />
        </noscript>

        {/* Google tag (gtag.js) */}
        <Script
          src="https://www.googletagmanager.com/gtag/js?id=G-QJQG9NYHKG"
          strategy="afterInteractive"
        />
        <Script id="google-tag-gtag" strategy="afterInteractive">
          {`
            window.dataLayer = window.dataLayer || [];
            function gtag(){dataLayer.push(arguments);}
            gtag('js', new Date());
            gtag('config', 'G-QJQG9NYHKG');
          `}
        </Script>


        {/* Meta Pixel Code */}
        <Script id="meta-pixel" strategy="afterInteractive">
          {`
            !function(f,b,e,v,n,t,s)
            {if(f.fbq)return;n=f.fbq=function(){n.callMethod?
            n.callMethod.apply(n,arguments):n.queue.push(arguments)};
            if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';
            n.queue=[];t=b.createElement(e);t.async=!0;
            t.src=v;s=b.getElementsByTagName(e)[0];
            s.parentNode.insertBefore(t,s)}(window, document,'script',
            'https://connect.facebook.net/en_US/fbevents.js');
            fbq('init', '1750863149444401');
            fbq('track', 'PageView');
          `}
        </Script>
        <noscript>
          <img
            height="1"
            width="1"
            style={{ display: "none" }}
            src="https://www.facebook.com/tr?id=1750863149444401&ev=PageView&noscript=1"
            alt=""
          />
        </noscript>

        <AppWrapper isBannerDismissed={isBannerDismissed}>
          {children}
        </AppWrapper>
      </body>
    </html>
  );
}