export function PagePending({label='جاري التحميل…'}:{label?:string}){
 return <section className="gf-page-pending" role="status" aria-live="polite">{label}</section>;
}
