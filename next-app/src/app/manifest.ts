import type { MetadataRoute } from "next";

export default function manifest():MetadataRoute.Manifest{
 return {
  name:"GUHSIP",
  short_name:"GUHSIP",
  description:"Your people. Your stories. Your space.",
  start_url:"/feed",
  scope:"/",
  display:"standalone",
  background_color:"#080b1b",
  theme_color:"#080b1b",
  icons:[{src:"/icon.svg",sizes:"any",type:"image/svg+xml",purpose:"any"}],
 };
}
