import {redirect} from "next/navigation";
export default function Legacy({params}:{params:{token:string}}){redirect("/invite/"+encodeURIComponent(params.token))}
