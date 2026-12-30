'use strict';
const { makeRng } = require('../lib/rng');
const { clone } = require('../lib/util');
const site = require('../lib/site');
function typeOf(cells){
  const minr=Math.min(...cells.map(x=>x[0])), minc=Math.min(...cells.map(x=>x[1]));
  const s=cells.map(([r,c])=>`${r-minr},${c-minc}`).sort().join('|');
  return ({'0,0|0,1|0,2':'-','0,0|1,0|2,0':'I','0,0|0,1|1,0':'r','0,0|0,1|1,1':'7','0,0|1,0|1,1':'L','0,1|1,0|1,1':'J'})[s] || null;
}
function generate(seed){
  const rng=makeRng(seed); const variants=[[[0,0],[1,3],[2,1]],[[0,0],[0,3],[2,0]]];
  const which=rng.int(2);
  const sol= which===0 ? [[-1,0,0,0],[1,1,2,-1],[1,-1,2,2]] : [[-1,0,1,-1],[0,0,1,1],[-1,2,2,2]];
  const grid=sol.map(row=>row.map(v=>v===-1?1:0));
  return {instance:{rows:3,cols:4,grid},solution:sol};
}
function solve(instance){const raw=site.solver('solveHeteromino')({rows:instance.rows,cols:instance.cols,grid:clone(instance.grid)});const a=Array.isArray(raw)?raw:(raw&&raw.solutions)||[];if(!a.length)throw new Error(raw&&raw.timeout?'site solver timed out':'site solver found no solution');return a[0];}
function verify(instance,solution){
  const R=instance.rows,C=instance.cols;
  if(!Array.isArray(solution)||solution.length!==R)return {ok:false,reason:'wrong row count'};
  const comps=new Map();
  for(let r=0;r<R;r++){
    if(!Array.isArray(solution[r])||solution[r].length!==C)return {ok:false,reason:'wrong column count'};
    for(let c=0;c<C;c++){
      const v=solution[r][c], clue=instance.grid[r][c];
      if(clue===1){if(v!==-1)return {ok:false,reason:`black cell ${r},${c} not -1`};}
      else {if(!Number.isInteger(v)||v<0)return {ok:false,reason:`white cell ${r},${c} has invalid id`};if(!comps.has(v))comps.set(v,[]);comps.get(v).push([r,c]);}
    }
  }
  for(const [id,cells] of comps){if(cells.length!==3)return {ok:false,reason:`piece ${id} is not a tromino`};if(!typeOf(cells))return {ok:false,reason:`piece ${id} has invalid shape`};}
  for(let r=0;r<R;r++)for(let c=0;c<C;c++)if(solution[r][c]>=0){
    for(const [dr,dc] of [[1,0],[0,1]]){const nr=r+dr,nc=c+dc;if(nr<R&&nc<C&&solution[nr][nc]>=0&&solution[nr][nc]!==solution[r][c]){const a=typeOf(comps.get(solution[r][c])),b=typeOf(comps.get(solution[nr][nc]));if(a===b)return {ok:false,reason:'adjacent trominoes have same shape'};}}
  }
  return {ok:true};
}
module.exports={id:'heteromino',name:'Heteromino',group:'logic',siteSolver:'solveHeteromino',source:'logic/js/24_heteromino.js',rules:'Partition every unshaded cell into trominoes shaped as a straight triomino or one of the four L triominoes. Orthogonally adjacent pieces must have different shapes.',rulesZh:'将所有白格分成直线或四种 L 形三连块，相邻三连块形状不能相同。',generate,solve,verify,timeoutMs:8000};
