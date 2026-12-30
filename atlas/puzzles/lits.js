'use strict';
const {makeRng}=require('../lib/rng');const {clone}=require('../lib/util');const site=require('../lib/site');
function generate(seed){makeRng(seed);const R=4,C=6;const h=Array.from({length:R-1},()=>Array(C).fill(false)),v=Array.from({length:R},()=>Array(C-1).fill(false));const solution=[[1,0,0,0,0,0],[1,0,0,0,0,0],[1,1,0,0,0,0],[0,0,0,0,0,0]];return {instance:{rows:R,cols:C,hBorders:h,vBorders:v},solution};}
function solve(i){const raw=site.solver('solveLITS')({rows:i.rows,cols:i.cols,hBorders:clone(i.hBorders),vBorders:clone(i.vBorders)});const a=(raw&&raw.solutions)||[];if(!a.length)throw new Error(raw&&raw.timeout?'site solver timed out':'site solver found no solution');return a[0];}
function shape(cells){
  const norm=a=>{const mr=Math.min(...a.map(x=>x[0])),mc=Math.min(...a.map(x=>x[1]));return a.map(([r,c])=>`${r-mr},${c-mc}`).sort().join('|');};
  const base=[[[0,0],[0,1],[0,2],[1,0]],[[0,0],[0,1],[0,2],[0,3]],[[0,0],[0,1],[0,2],[1,1]],[[0,1],[0,2],[1,0],[1,1]]];
  const allowed=new Set();
  for(const b of base)for(let refl=0;refl<2;refl++)for(let k=0;k<4;k++){let a=b.map(([r,c])=>[r,refl?-c:c]);for(let z=0;z<k;z++)a=a.map(([r,c])=>[c,-r]);allowed.add(norm(a));}
  return allowed.has(norm(cells));
}
function regions(i){const R=i.rows,C=i.cols,vis=Array.from({length:R},()=>Array(C).fill(false)),out=[];for(let r=0;r<R;r++)for(let c=0;c<C;c++)if(!vis[r][c]){const q=[[r,c]],cells=[];vis[r][c]=true;for(let h=0;h<q.length;h++){const [x,y]=q[h];cells.push([x,y]);for(const [dr,dc,blocked] of [[1,0,i.hBorders[x]?.[y]],[ -1,0,x>0&&i.hBorders[x-1]?.[y]],[0,1,i.vBorders[x]?.[y]],[0,-1,y>0&&i.vBorders[x]?.[y-1]]]){const nx=x+dr,ny=y+dc;if(nx>=0&&nx<R&&ny>=0&&ny<C&&!blocked&&!vis[nx][ny]){vis[nx][ny]=true;q.push([nx,ny]);}}}out.push(cells);}return out;}
function verify(i,s){const R=i.rows,C=i.cols;if(!Array.isArray(s)||s.length!==R)return {ok:false,reason:'wrong row count'};for(let r=0;r<R;r++){if(!Array.isArray(s[r])||s[r].length!==C)return {ok:false,reason:'wrong column count'};for(let c=0;c<C;c++)if(s[r][c]!==0&&s[r][c]!==1)return {ok:false,reason:'cells must be 0/1'};}
 const regs=regions(i);for(const reg of regs){const cells=reg.filter(([r,c])=>s[r][c]===1);if(cells.length!==4)return {ok:false,reason:'each region must contain four shaded cells'};if(!shape(cells))return {ok:false,reason:'shaded cells are not an LITS tetromino'};}
 for(let r=0;r<R-1;r++)for(let c=0;c<C-1;c++)if(s[r][c]&&s[r+1][c]&&s[r][c+1]&&s[r+1][c+1])return {ok:false,reason:'2x2 shaded block'};
 const all=[];for(let r=0;r<R;r++)for(let c=0;c<C;c++)if(s[r][c])all.push([r,c]);if(!all.length)return {ok:false,reason:'no shaded cells'};const q=[all[0]],seen=new Set([all[0].join(',')]);for(let h=0;h<q.length;h++){const [r,c]=q[h];for(const [dr,dc] of [[1,0],[-1,0],[0,1],[0,-1]]){const nr=r+dr,nc=c+dc,k=`${nr},${nc}`;if(nr>=0&&nr<R&&nc>=0&&nc<C&&s[nr][nc]&&!seen.has(k)){seen.add(k);q.push([nr,nc]);}}}if(seen.size!==all.length)return {ok:false,reason:'shaded cells disconnected'};return {ok:true};}
module.exports={id:'lits',name:'LITS',group:'logic',siteSolver:'solveLITS',source:'logic/js/31_lits.js',rules:'Shade exactly one L, I, T, or S tetromino in each region. Shaded cells are connected, and no 2×2 block is fully shaded.',rulesZh:'每个区域恰好涂出一个 L、I、T 或 S 四连块，所有黑格连通且不能出现完整 2×2 黑块。',generate,solve,verify,timeoutMs:8000};
