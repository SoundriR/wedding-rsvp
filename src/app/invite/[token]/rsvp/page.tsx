import {redirect} from "next/navigation";
export default async function Legacy({params}:{params:Promise<{token:string}>}){redirect("/invite/"+encodeURIComponent((await params).token))}
