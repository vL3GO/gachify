import { lazy, Suspense, type CSSProperties } from 'react';
import { Scripts, Outlet } from '@tanstack/react-router';
import { TwilightProvider } from '@salla.sa/twilight-theme-engine';
import {
  createTwilightRootRoute,
  getTwilightContext,
  ThemeHeadContent,
  ThemeStylesheet,
} from '@salla.sa/twilight-theme-engine/tanstack';
import { TanStackRouterDevtools } from '@tanstack/react-router-devtools';
import themeTranslations from 'virtual:twilight/theme-translations';
import devSchema from 'virtual:twilight/schema';
import { StoreIntro, DEFAULT_INTRO_LOGO } from '../components/gachify/StoreIntro';
import { ThemeLayout } from '../components/layout/ThemeLayout';
import { HOME_ROUTE_ID, PRODUCT_ROUTE_ID } from '../lib/routeIds';
import { withVersionSettings } from '../lib/versionSettings';
import appCssUrl from '../styles/app.css?url';
import gachifyCss from '../styles/gachify-skin.css?inline';
import introCss from '../styles/gachify-intro.css?inline';
import homeCriticalCss from '../styles/critical.scss?inline';
import productCriticalCss from '../styles/critical-product.scss?inline';

// Dev-only: reads the theme's local twilight.json (settings + components),
// fills defaults, and lets you edit them live. Imported from the engine's `/dev`
// subpath under an import.meta.env.DEV gate so it is tree-shaken from prod builds.
const DevSettingsWidget = import.meta.env.DEV
  ? lazy(() =>
      import('@salla.sa/twilight-theme-engine/dev').then((m) => ({ default: m.DevSettingsWidget }))
    )
  : null;

const loadRoot=createTwilightRootRoute()({}).options.beforeLoad;
export const Route = createTwilightRootRoute()({
  beforeLoad:(ctx:Parameters<NonNullable<typeof loadRoot>>[0])=>withVersionSettings(()=>loadRoot?.(ctx)),
  shellComponent: RootComponent,
});

// Server-only strings: the client bundle skips them; hydration adopts the inlined <style> by its href.
const CRITICAL_CSS = {
  [HOME_ROUTE_ID]: import.meta.env.SSR ? homeCriticalCss : '',
  [PRODUCT_ROUTE_ID]: import.meta.env.SSR ? productCriticalCss : '',
};

function RootComponent() {
  const ctx = getTwilightContext();
  const settings=ctx.settings?.theme?.settings;
  const background=typeof settings?.gachify_background==='string'&&/^#[0-9a-f]{6}$/i.test(settings.gachify_background)?settings.gachify_background:'#001114';
  const intro=settings?.gachify_intro!==false;
  const logo=typeof settings?.gachify_logo==='string'?settings.gachify_logo:DEFAULT_INTRO_LOGO;
  const fontUrl=ctx.settings?.theme?.font?.url||ctx.settings?.theme?.font?.path;
  const fontStylesheet=fontUrl?.replace('/pingarlt.css/fonts/pingarlt.css','/pingarlt.css');
  return (
    <html lang={ctx.locale} dir={ctx.dir} suppressHydrationWarning>
      <head>
        <meta charSet="UTF-8" />
        <meta httpEquiv="X-UA-Compatible" content="IE=edge" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <style href="gachify-intro" precedence="default">{introCss}</style>
        {fontStylesheet&&fontStylesheet!==fontUrl&&<link rel="stylesheet" href={fontStylesheet}/>}
        {intro&&<link rel="preload" as="image" href={logo} fetchPriority="high"/>}
        {/* Home and product paint from inline critical CSS; `bootClient` adds the full sheet once
            their first screen has painted. Other routes: the full sheet blocks, as before. */}
        <ThemeStylesheet href={appCssUrl} critical={CRITICAL_CSS} />
        <style href="gachify-skin" precedence="gachify">{import.meta.env.SSR ? gachifyCss : ''}</style>
        <ThemeHeadContent />
      </head>
      <body className="gachify-revamp theme-gachify" style={{'--gf-store-background':background} as CSSProperties} suppressHydrationWarning>
        <noscript>
          To get full functionality of this site you need to enable JavaScript.
          <a href="https://www.enable-javascript.com/" rel="noreferrer" target="_blank">
            To enable JavaScript on webpage
          </a>
          .
        </noscript>
        {/* Keep the document splash outside the provider's lazy navigation shell. */}
        {intro&&<StoreIntro logo={logo}/>}
        <TwilightProvider
          translations={themeTranslations}
          layout={ThemeLayout}
          toastMobilePosition="top-center"
        >
          <Outlet />
        </TwilightProvider>
        <TanStackRouterDevtools position="bottom-right" />
        {DevSettingsWidget && (
          <Suspense fallback={null}>
            <DevSettingsWidget schema={devSchema} />
          </Suspense>
        )}
        <Scripts />
      </body>
    </html>
  );
}
