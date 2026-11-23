/**
 * @vitest-environment node
 */
import { describe, it, expect, vi } from 'vitest';
import type { ComponentType } from 'react';
import { renderToString } from 'react-dom/server';
import type { ThemeStylesheetProps } from '@salla.sa/twilight-theme-engine/tanstack';
import { HOME_ROUTE_ID, PRODUCT_ROUTE_ID } from '../../app/lib/routeIds';

const rendered = vi.hoisted(() => ({ stylesheet: null as ThemeStylesheetProps | null, routeId:'', settings:{} as Record<string,unknown> }));

vi.mock('@tanstack/react-router', () => ({
  Scripts: () => null,
  Outlet: () => null,
}));
vi.mock('@tanstack/react-router-devtools', () => ({ TanStackRouterDevtools: () => null }));
vi.mock('@salla.sa/twilight-theme-engine', () => ({
  TwilightProvider: ({ children }: { children?: unknown }) => <div data-provider="true">{children as React.ReactNode}</div>,
}));
vi.mock('@salla.sa/twilight-theme-engine/tanstack', () => ({
  createTwilightRootRoute: () => (options: object) => ({ options: { beforeLoad: () => undefined, ...options } }),
  getTwilightContext: () => ({ locale: 'ar', dir: 'rtl',routeId:rendered.routeId,settings:{theme:{settings:rendered.settings,font:{url:'https://cdn.salla.network/fonts/pingarlt.css/fonts/pingarlt.css?v=2.0.5'}}} }),
  updateTwilightContext: vi.fn(),
  ThemeStylesheet: (props: ThemeStylesheetProps) => {
    rendered.stylesheet = props;
    return null;
  },
  ThemeHeadContent: () => null,
}));
vi.mock('virtual:twilight/theme-translations', () => ({ default: {} }));
vi.mock('virtual:twilight/schema', () => ({ default: {} }));
vi.mock('../../app/components/layout/ThemeLayout', () => ({ ThemeLayout: () => null }));
vi.mock('../../app/styles/app.css?url', () => ({ default: '/app.css' }));
vi.mock('../../app/styles/gachify-skin.css?url', () => ({ default: '/gachify.css' }));
vi.mock('../../app/styles/critical.scss?inline', () => ({ default: '.home{color:red}' }));
vi.mock('../../app/styles/critical-product.scss?inline', () => ({ default: '.pdp{color:blue}' }));

describe('root head', () => {
  it('renders one original-color intro outside the provider and preloads its logo',async()=>{
    rendered.settings={gachify_logo:'https://example.com/logo.webp'};
    const {Route}=await import('../../app/routes/__root');
    const Shell=(Route as unknown as {options:{shellComponent:ComponentType}}).options.shellComponent;
    const html=renderToString(<Shell/>);
    expect(html.match(/class="gf-store-intro"/g)).toHaveLength(1);
    expect(html.indexOf('class="gf-store-intro"')).toBeLessThan(html.indexOf('data-provider'));
    expect(html).toContain('rel="preload" as="image" href="https://example.com/logo.webp"');
    expect(html).not.toContain('brightness(0)');
    rendered.settings={gachify_intro:false};
    expect(renderToString(<Shell/>)).not.toContain('class="gf-store-intro"');
    rendered.settings={};

  });
  it('renders the theme identity and blocking theme stylesheet before JavaScript runs',async()=>{
    const {Route}=await import('../../app/routes/__root');
    const Shell=(Route as unknown as {options:{shellComponent:ComponentType}}).options.shellComponent;
    const html=renderToString(<Shell/>);
    expect(html).toContain('<body class="gachify-revamp theme-gachify"');
    expect(html).toContain('<link rel="stylesheet" href="/gachify.css"');
    expect(html.indexOf('/gachify.css')).toBeLessThan(html.indexOf('<body'));
    expect(html).toContain('href="https://cdn.salla.network/fonts/pingarlt.css?v=2.0.5"');
  });
  it('paints the home and product pages from their own critical CSS', async () => {
    const { Route } = await import('../../app/routes/__root');
    const Shell = (Route as unknown as { options: { shellComponent: ComponentType } }).options.shellComponent;

    renderToString(<Shell />);

    expect(rendered.stylesheet?.href).toBe('/app.css');
    expect(rendered.stylesheet?.critical).toEqual({
      [HOME_ROUTE_ID]: '.home{color:red}',
      [PRODUCT_ROUTE_ID]: '.pdp{color:blue}',
    });
  });
});
