import { createBrowserClient } from '@supabase/ssr';
let client: ReturnType<typeof createBrowserClient> | undefined;
export function createClient() {
 if (!client) { const url=process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://hqrecgbjjeumbvythmgk.supabase.co'; const key=process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'sb_publishable_6KN58aXzTR3uAclVoC7oIQ_OPQuFsPz'; if(!url||!key) throw new Error('Missing public Supabase environment variables.'); client=createBrowserClient(url,key); }
 return client;
}
