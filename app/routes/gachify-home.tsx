import { createFileRoute } from '@tanstack/react-router';
import { Home } from '@salla.sa/twilight-theme-engine/routes/home';
import { withHead } from '@salla.sa/twilight-theme-engine/tanstack';


export const Route=createFileRoute('/{-$locale}/')({loader:({params})=>Home.loader({locale:params.locale}),head:withHead(Home),component:GachifyHomeRoute});

function GachifyHomeRoute(){const data=Route.useLoaderData();return <Home.Component components={data.components}/>;}
