import { createFileRoute } from '@tanstack/react-router';
import { Home } from '@salla.sa/twilight-theme-engine/routes/home';
import { withHead } from '@salla.sa/twilight-theme-engine/tanstack';
import { EditableHome } from '../components/gachify/EditableHome';


export const Route=createFileRoute('/{-$locale}/')({loader:({params})=>Home.loader({locale:params.locale}),head:withHead(Home),pendingComponent:()=>null,component:GachifyHomeRoute});

function GachifyHomeRoute(){const data=Route.useLoaderData();return <EditableHome components={data.components}/>;}
