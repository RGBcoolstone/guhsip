import type { Metadata } from 'next'; import './globals.css';
export const metadata:Metadata={title:'GUHSIP — What\'s the sip?',description:'Your people. Your stories. Your space.',applicationName:'GUHSIP',manifest:'/manifest.webmanifest',icons:{icon:'/logo.png'}};
export default function RootLayout({children}:{children:React.ReactNode}){return <html lang='en'><body>{children}</body></html>}
