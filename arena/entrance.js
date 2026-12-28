// Keep bookmarked chapters, specific opponents and practice links independent
// of the first visit. A reload before leaving the opening does not dismiss it.
const seenKey='chess-odyssey:prologue:2';
export function entrance(params,storage){
  const page=params.get('page');
  if(['story','prologue','guide','daily','growth','lobby'].includes(page))return page;
  if(params.has('level'))return 'lobby';
  try{if(storage?.getItem(seenKey)==='1')return 'lobby'}catch{}
  return 'prologue';
}
export function acknowledge(storage){
  try{storage?.setItem(seenKey,'1')}catch{}
}

export const dawn={id:0,art:'dawn',gold:'#ffdb92',light:'#ffd781'};

// Fetch just the first backdrop while the chess and animation modules load.
export function preloadScene(levelOf){
  const params=new URLSearchParams(location.search);
  const preview=params.get('dev')==='awakening';
  let storage;
  if(!preview)try{storage=localStorage}catch{}
  const page=preview?'preview':entrance(params,storage);
  const scene=page==='prologue'||page==='guide'?dawn:levelOf(preview?10:Number(params.get('level')));
  const link=document.createElement('link');
  link.rel='preload';
  link.as='image';
  link.href='art/'+scene.art+'.webp';
  document.head.append(link);
}
