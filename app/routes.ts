import type { VirtualRouteNode } from '@tanstack/virtual-file-routes';
import { route } from '@tanstack/virtual-file-routes';

// Add or replace routes here, e.g. `route('/faq', 'faq.tsx')` from '@tanstack/virtual-file-routes'.
export const routes: VirtualRouteNode[] = [route('/', 'gachify-home.tsx'),route('/pity','gachify-pity.tsx'),route('/pity/page-617677612','gachify-pity-legacy.tsx')];
