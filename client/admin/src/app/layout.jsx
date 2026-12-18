import './globals.css';
import Providers from './providers';

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000';

export const metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: 'AmarBazar | Online shopping in Bangladesh',
    template: '%s | AmarBazar',
  },
  description: 'AmarBazar is an online marketplace for products, offers, and easy shopping in Bangladesh.',
  applicationName: 'AmarBazar',
  keywords: ['online shopping Bangladesh', 'AmarBazar', 'buy products online'],
  alternates: {
    canonical: '/',
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-image-preview': 'large',
    },
  },
  icons: {
    icon: '/favicon.svg',
  },
  openGraph: {
    siteName: 'AmarBazar',
    type: 'website',
    url: '/',
    locale: 'en_BD',
    title: 'AmarBazar | Online shopping in Bangladesh',
    description: 'Discover products, offers, and easy shopping on AmarBazar.',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'AmarBazar | Online shopping in Bangladesh',
    description: 'Discover products, offers, and easy shopping on AmarBazar.',
  },
};

export const viewport = {
  themeColor: '#f97316',
};

export default function RootLayout({ children }) {
  const structuredData = {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: 'AmarBazar',
    url: siteUrl,
    description: 'Online marketplace for products, offers, and easy shopping in Bangladesh.',
    potentialAction: {
      '@type': 'SearchAction',
      target: `${siteUrl}/?search={search_term_string}`,
      'query-input': 'required name=search_term_string',
    },
  };

  return (
    <html lang="en">
      <body>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData).replace(/</g, '\\u003c') }}
        />
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
