
import { Head } from 'next/head';

interface SEOProps {
  title?: string
  description?: string
  image?: string
  locale?: 'en' | 'ar' | 'en-ar'
  type?: 'website' | 'application'
}

export function SEO({
  title = 'CodesNStack | Custom ERP, Web & Mobile Development',
  description = 'Custom ERPs, Web Apps, Mobile Apps & Low-Code Platforms | USA, UK, Germany, UAE, Oman, Pakistan',
  image = '/hero-image.jpg',
  locale = 'en-ar',
  type = 'website'
}: SEOProps) {
  return (
    <Head>
      <title>{title}</title>
      <meta name="description" content={description} />
      <meta name="keywords" content={locale === 'ar' ? 'حلول企业资源计plan, تطبيقات ويب وموبايل, Low-Code, Odoo, Shopify, ERP' : 'Custom ERP, Web Apps, Android iOS Apps, WordPress, Shopify, Odoo, Digital Engineering Partner, USA, UK, Germany, UAE, Oman, Pakistan'} />
      <meta name="author" content="CodesNStack Digital Engineering" />
      <link rel="canonical" href="https://codesnstack.com" />
      <meta name="google-site-verification" content="YOUR_GOOGLE_VERIFICATION_TOKEN" />
      <meta name="bingbot" content="index, follow" />
      <meta name="googlebot" content="index, follow, max-snippet:-1, max-image-preview:large, max-video-preview:-1" />
      <meta name="slurp" content="index, follow" />
      <meta property="og:type" content={type} />
      <meta property="og:title" content={title} />
      <meta property="og:description" content={description} />
      <meta property="og:url" content="https://codesnstack.com" />
      <meta property="og:image" content={image} />
      <meta property="og:site_name" content="CodesNStack" />
      <meta property="og:locale" content={locale} />
      <meta property="og:determiner" content="yes" />
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={title} />
      <meta name="twitter:description" content={description} />
      <meta name="twitter:image" content={image} />
      <meta name="twitter:creator" content="@CodesNStack" />
      <meta name="twitter:domain" content="codesnstack.com" />
      <meta name="viewport" content="width=device-width, initial-scale=1.0, shrink-to-fit=no" />
      <meta name="apple-mobile-web-app-capable" content="yes" />
      <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
      <meta name="apple-mobile-web-app-title" content="CodesNStack" />
      <link rel="apple-touch-icon" href="/favicon.ico" />
      <link rel="manifest" href="/site.webmanifest" />
      <meta name="theme-color" content="#1a1a2e" />
      <meta name="referrer" content="origin-when-cross-origin" />
    </Head>
  )
}