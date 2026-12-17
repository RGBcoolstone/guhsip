export type Profile={id:string;username:string;avatar_url:string|null;verified:boolean;bio?:string|null};
export type Post={id:string;body:string|null;image_url:string|null;created_at:string;author_id:string;community_id:string;post_type:string;rating:number|null;view_count:number;profiles:Profile|null;surprises:{user_id:string}[];comments:{count:number}[]};
export const COMMUNITIES=[['miva','MIVA'],['reviews','Reviews'],['campus','Campus'],['music','Music'],['sports','Sports'],['gaming','Gaming'],['tech','Tech'],['entertainment','Entertainment'],['relationships','Relationships']];
export const POST_TYPES={gist:'Gist',review:'Review',fun:'Fun',question:'Question'};
export const timeAgo=(s:string)=>{const n=(Date.now()-new Date(s).getTime())/1000;return n<60?'just now':n<3600?Math.floor(n/60)+'m ago':n<86400?Math.floor(n/3600)+'h ago':new Date(s).toLocaleDateString(undefined,{month:'short',day:'numeric'});};
