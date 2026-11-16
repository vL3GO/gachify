import { createFileRoute } from '@tanstack/react-router';
import { Home } from '@salla.sa/twilight-theme-engine/routes/home';
import { withHead } from '@salla.sa/twilight-theme-engine/tanstack';
import { GachifyHome } from '../components/gachify/Home';

export const Route=createFileRoute('/{-$locale}/')({loader:({params})=>Home.loader({locale:params.locale}),head:withHead(Home),component:GachifyHome});
