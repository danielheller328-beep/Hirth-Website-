// Only resize images used by the visible page cards. Leave detail galleries
// and downloadable originals intact. A missing encoder retains the old URL.
const fs=require('node:fs');
const crypto=require('node:crypto');
const {execFileSync}=require('node:child_process');
module.exports=render=>{
  const cards={};
  for(const page of ['/','/for-sale/','/for-lease/','/leased/','/closed/','/team/']){
    for(const [,src] of render(page).matchAll(/<img [^>]*?src="([^"]+)"/g)){
      if(cards[src] || !/^\/?[\w .()-]+(?:\/[\w .()-]+)*\.jpe?g$/i.test(src) || src.includes('..'))continue;
      const file=src.replace(/^\//,'');
      if(!fs.existsSync(file)||fs.statSync(file).size<95000)continue;
      const key=crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex').slice(0,20);
      const target='properties/photos/'+key+'-card.webp';
      if(!fs.existsSync(target)){
        try{
          const buf=execFileSync('convert',['./'+file,'-auto-orient','-resize','768x880>','-strip','-quality','82','webp:-'],{timeout:10000});
          if(buf.length<fs.statSync(file).size*0.85)fs.writeFileSync(target,buf);
        }catch{continue;}
      }
      if(fs.existsSync(target))cards[src]='/'+target;
    }
  }
  return cards;
};
