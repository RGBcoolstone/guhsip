import type { NextConfig } from 'next';
const nextConfig: NextConfig = {
 poweredByHeader: false,
 async redirects() { return [
  {source:'/index.html',destination:'/',permanent:false},
  {source:'/login.html',destination:'/login',permanent:false},
  {source:'/feed.html',destination:'/feed',permanent:false},
  {source:'/messages.html',destination:'/messages',permanent:false},
  {source:'/profile.html',destination:'/profile',permanent:false},
  {source:'/search.html',destination:'/search',permanent:false},
  {source:'/notifications.html',destination:'/notifications',permanent:false},
  {source:'/settings.html',destination:'/settings',permanent:false},
  {source:'/onboarding.html',destination:'/onboarding',permanent:false},
  {source:'/reset.html',destination:'/reset',permanent:false},
  {source:'/report.html',destination:'/report',permanent:false},
  {source:'/post.html',destination:'/post',permanent:false},
  {source:'/admin.html',destination:'/admin',permanent:false},
  {source:'/rules.html',destination:'/rules',permanent:false},
  {source:'/privacy.html',destination:'/privacy',permanent:false},
  {source:'/terms.html',destination:'/terms',permanent:false}
 ]; }
};
export default nextConfig;
