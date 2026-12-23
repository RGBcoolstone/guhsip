import { createClient } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";

const escapeHtml=(value:unknown)=>String(value??"").replace(/[&<>"]/g,(char)=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[char]||char));

export async function GET(request:NextRequest,{params}:{params:Promise<{id:string}>}){
 const {id}=await params;
 if(!/^[0-9a-f-]{36}$/i.test(id))return NextResponse.redirect(new URL("/feed",request.url));
 const origin=new URL(request.url).origin;
 const destination=new URL("/feed?post="+encodeURIComponent(id),origin).toString();
 let preview:{username?:string;body?:string|null;image_url?:string|null}|null=null;
 const url=process.env.NEXT_PUBLIC_SUPABASE_URL;
 const key=process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
 if(url&&key){
  try{
   const supabase=createClient(url,key,{auth:{autoRefreshToken:false,persistSession:false,detectSessionInUrl:false}});
   const {data}=await supabase.rpc("share_preview",{pid:id});
   preview=(Array.isArray(data)?data[0]:data)||null;
  }catch{/* generic share card is still usable */}
 }
 const title=preview?"@"+preview.username+" on GUHSIP":"GUHSIP: What's the sip?";
 const description=preview?(preview.body||"Shared a sip").slice(0,200):"Gist, reviews and good vibes.";
 const image=preview?.image_url||new URL("/icon.svg",origin).toString();
 const html=`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escapeHtml(title)}</title><meta name="description" content="${escapeHtml(description)}"><meta property="og:type" content="article"><meta property="og:site_name" content="GUHSIP"><meta property="og:title" content="${escapeHtml(title)}"><meta property="og:description" content="${escapeHtml(description)}"><meta property="og:image" content="${escapeHtml(image)}"><meta name="twitter:card" content="${preview?.image_url?"summary_large_image":"summary"}"><meta http-equiv="refresh" content="0;url=${escapeHtml(destination)}"></head><body><p>Opening this sip on <a href="${escapeHtml(destination)}">GUHSIP</a>…</p><script>location.replace(${JSON.stringify(destination)})</script></body></html>`;
 return new NextResponse(html,{headers:{"Content-Type":"text/html; charset=utf-8","Cache-Control":"public, s-maxage=300, stale-while-revalidate=3600"}});
}
