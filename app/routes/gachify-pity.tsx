import { createFileRoute } from '@tanstack/react-router';
import { GachifyPity, pityHead } from '../components/gachify/Pity';
export const Route=createFileRoute('/{-$locale}/pity')({component:GachifyPity,head:pityHead});
