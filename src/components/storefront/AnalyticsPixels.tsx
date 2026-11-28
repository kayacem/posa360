'use client'

import { useEffect } from 'react'

export function AnalyticsPixels({ ga4Id, metaPixelId }: { ga4Id?: string | null; metaPixelId?: string | null }) {
  useEffect(() => {
    if (ga4Id && !document.getElementById('ga4')) {
      const s = document.createElement('script')
      s.id = 'ga4'
      s.async = true
      s.src = `https://www.googletagmanager.com/gtag/js?id=${ga4Id}`
      document.head.appendChild(s)
      const inline = document.createElement('script')
      inline.id = 'ga4-inline'
      inline.innerHTML = `window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','${ga4Id}');`
      document.head.appendChild(inline)
    }
    if (metaPixelId && !document.getElementById('meta-pixel')) {
      const inline = document.createElement('script')
      inline.id = 'meta-pixel'
      inline.innerHTML = `!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');fbq('init','${metaPixelId}');fbq('track','PageView');`
      document.head.appendChild(inline)
    }
  }, [ga4Id, metaPixelId])
  return null
}
