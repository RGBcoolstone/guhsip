"use client";
import {useEffect} from "react";
import Link from "next/link";
export default function ErrorPage({error,reset}:{error:Error&{digest?:string};reset:()=>void}){
 useEffect(()=>{console.error(error);},[error]);
 return <main className="g-notfound"><span>!</span><p className="g-eyebrow">A LITTLE INTERRUPTION</p><h1>Something went <em>off-script.</em></h1><p>We couldn&apos;t finish loading this page. Your account data hasn&apos;t been changed by this screen.</p><button onClick={()=>reset()}>Try again</button><Link href="/feed">Back to GUHSIP</Link></main>;
}
