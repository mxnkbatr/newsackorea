import Script from 'next/script'

const GTM = 'GTM-5HSG8KVH'

/**
 * Google Tag Manager, which carries Google Analytics. Reader pages only, never the admin; waits until the page has
 * loaded; and only on the real address, so previews and local work do not count as visits.
 */
export const Tags = () => (
  <Script id="gtm" strategy="lazyOnload">{`if(/(^|\\.)newsackorea\\.com$/.test(location.hostname)){
window.dataLayer=window.dataLayer||[];window.gtag=function(){dataLayer.push(arguments)};gtag('js',new Date());
dataLayer.push({'gtm.start':Date.now(),event:'gtm.js'});
var s=document.createElement('script');s.async=true;s.src='https://www.googletagmanager.com/gtm.js?id=${GTM}';document.head.appendChild(s)}`}</Script>
)
