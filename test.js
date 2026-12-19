// Run with: node test.js
const fs = require('fs'), assert = require('assert');
const src = fs.readFileSync(__dirname+'/index.html','utf8').match(/<script id="logic">([\s\S]*?)<\/script>/)[1];
const L = new Function(src+';return {TEAMS,PICKS,PLAYERS,G,clean,score,outlook,bestPath,leading,finals,eliminated,eachOutcome,chances,fromMoneyline,parseRatings,normal,FPI,parseFeed,standings,boardPlay,summaryPlay,latestPlay,playText,standingKeys,tiebreakNote,finalists}')();
assert.equal(L.PLAYERS.length,16);
for (const p of L.PLAYERS) assert.deepEqual([...L.PICKS[p]].sort((a,b)=>a-b),[1,2,3,4,5,6,7,8,9,10,11,12],p);
const id = n => L.TEAMS.find(t=>t.name===n).id, [g1,g2,g3,g4,peach,rose,fiesta,cotton,orange,sugar,final] = L.G.map(g=>g.id);
const chalk = {[g1]:id('BYU'),[g2]:id('Texas'),[g3]:id('Miami'),[g4]:id('Tennessee'),[peach]:id('Georgia'),[rose]:id('Texas'),[fiesta]:id('Utah'),[cotton]:id('Notre Dame'),[orange]:id('Texas'),[sugar]:id('Utah'),[final]:id('Texas')};
const pts = (w,p) => L.score(w)[L.PLAYERS.indexOf(p)];
// Peter: BYU 5 + Texas 12x4 + Miami 2 + Tennessee 3 + Georgia 10 + Utah 7x2 + Notre Dame 11 = 93
assert.equal(pts(chalk,'Peter'),93);
// Will: 4 + 9x4 + 6 + 7 + 12 + 11x2 + 10 = 97
assert.equal(pts(chalk,'Will'),97);
assert.deepEqual(L.clean(chalk),chalk);
const ch = L.clean({...chalk,[g2]:id('Boise State')});       // Texas out: its later wins must go too
assert(!ch[rose] && !ch[orange] && !ch[final] && ch[sugar]);
assert.equal(L.outlook({}).n,2048); assert.equal(L.outlook(chalk).n,1);
let k=0; L.eachOutcome({[g1]:id('BYU')},w=>{k++;assert.equal(Object.keys(w).length,11);assert.deepEqual(L.clean(w),w)}); assert.equal(k,1024);
const o=L.outlook({}); L.PLAYERS.forEach((p,i)=>{const b=L.bestPath({},p);assert.equal(b.margin>=0,o.share[i]>0,p);});
const live={[g1]:{state:'in',scores:{252:14,84:7}},[g2]:{state:'in',scores:{251:7,68:7}},[g4]:{state:'post',scores:{},winner:id('Iowa')}};
assert.deepEqual(L.finals(live),{[g4]:id('Iowa')}); assert.deepEqual(L.leading(live),{[g1]:id('BYU'),[g4]:id('Iowa')});
assert(L.eliminated(L.finals(live)).has(id('Tennessee')));
// Odds sources, in order: live play, moneyline, ratings.
const near=(a,b,e=1e-9)=>assert(Math.abs(a-b)<e,a+' vs '+b), game=i=>L.G.find(g=>g.id===i);
near(L.normal(0),.5,1e-6); near(L.normal(1),.841345,1e-5); near(L.normal(-1.96),.0249979,1e-5);
near(L.fromMoneyline('-198','+164'),.6369,1e-3); near(L.fromMoneyline('EVEN','+100'),.5); assert.equal(L.fromMoneyline('OFF','+150'),null); assert.equal(L.fromMoneyline(undefined,undefined),null);
const lv={[g1]:{state:'in',prob:{252:.8,84:.2},line:{252:.4,84:.6}},[g2]:{state:'pre',prob:{251:.1,68:.9},line:{251:.87,68:.13}},[g3]:{state:'in',prob:null,line:{2390:.72,2641:.28}}}, c=L.chances(lv);
near(c(game(g1),'252','84'),.8); near(c(game(g2),'251','68'),.87); near(c(game(g3),'2390','2641'),.72);
near(c(game(g4),'2633','2294'),.612,.005); near(L.chances({})(game(g2),'251','68'),.888,.005);       // ratings plus home field
near(c(game(peach),'61','252')+c(game(peach),'252','61'),1,1e-6); near(c(game(peach),'61','84'),.749,.005); // ratings, neutral site
near(L.chances({[g1]:{state:'in',prob:{252:0,84:1}}})(game(g1),'252','84'),.001);
// Total probability is 1, and the result is the two possible finals weighted by the live odds.
let tot=0; L.eachOutcome({},(w,p)=>tot+=p,c); near(tot,1);
const mix=L.outlook({},c), yb=L.outlook({[g1]:'252'},c), yi=L.outlook({[g1]:'84'},c);
L.PLAYERS.forEach((p,i)=>near(mix.share[i],.8*yb.share[i]+.2*yi.share[i]));
assert.equal(L.parseRatings({items:[]}),null);
const ev=(state,sit,odds)=>({events:[{id:g1,date:'',status:{type:{state}},competitions:[{situation:sit,odds,competitors:[{homeAway:'home',score:'21',team:{id:'252'}},{homeAway:'away',score:'14',team:{id:'84'}}]}]}]});
const f0=L.parseFeed(ev('pre',undefined,[{moneyline:{home:{close:{odds:'-110'}},away:{close:{odds:'-110'}}}}])); near(f0[g1].line['252'],.5);
const f1=L.parseFeed(ev('in',{lastPlay:{id:'5',probability:{homeWinPercentage:.7}}}),f0); near(f1[g1].prob['252'],.7); near(f1[g1].line['252'],.5);
near(L.parseFeed(ev('in'),f1)[g1].prob['252'],.7);
// Live situation
const bd=L.boardPlay({down:1,downDistanceText:'1st & 10 at BYU 36',possession:'84',lastPlay:{id:'467',text:'x',scoreValue:0,probability:{homeWinPercentage:.88}}});
const js={winprobability:[{homeWinPercentage:.9,playId:'460'},{homeWinPercentage:.92,playId:'461'}],drives:{previous:[],current:{plays:[{id:'461',text:'y',end:{down:4,downDistanceText:'4th & 6 at BYU 45',team:{id:'84'}}},{id:'459',text:'Timeout BYU, clock 07:45'}]}}}, sm=L.summaryPlay(js);
assert.equal(bd.down,'1st & 10 at BYU 36'); assert.equal(sm.down,'4th & 6 at BYU 45'); near(sm.from,.9);
assert.equal(L.latestPlay(bd,js),bd); assert.deepEqual(L.latestPlay({...bd,id:'460'},js),sm); assert.deepEqual(L.latestPlay(null,js),sm); assert.equal(L.latestPlay(bd,{}),bd); assert.equal(L.latestPlay(null,{}),null);
const early={...js,winprobability:[...js.winprobability,{homeWinPercentage:.88,playId:'467'}]}, e1=L.latestPlay(bd,early); // probability before description
assert.equal(e1.text,'x'); assert.equal(e1.down,bd.down); near(e1.from,.92); assert.equal(L.latestPlay({...bd,id:'460'},early).text,'');
const to=L.summaryPlay({...js,winprobability:[...js.winprobability,{homeWinPercentage:.93,playId:'459'}]}); assert.equal(to.text,'y'); assert.equal(to.down,sm.down); near(to.from,.9); near(to.hp,.93);
assert.equal(L.boardPlay({down:1,lastPlay:{id:'1'}}),null); assert.equal(L.boardPlay(undefined),null); assert.equal(L.summaryPlay({}),null);
assert.equal(L.summaryPlay({winprobability:[{homeWinPercentage:.5,playId:'9'}]}).down,'');
assert.equal(L.playText('(09:00) Shotgun #28 K.Martin rush middle for 4 yards gain to the BYU45 (#16 I.Glasker)'),'K.Martin rush middle for 4 yards gain to the BYU45');
// Tiebreakers, checked against a separate plain comparison in all 2048 outcomes.
let tied=0, still=0, lvl1=0, lvl2=0; const col=x=>L.TEAMS.findIndex(t=>t.id===x);
L.eachOutcome({},w=>{
  const s=L.score(w), champ=w[final], run=[w[orange],w[sugar]].find(x=>x!==champ), top=Math.max(...s);
  let left=L.PLAYERS.filter((p,i)=>s[i]===top); const was=left.length;
  for(const c of [col(champ),col(run)]){const b=Math.max(...left.map(p=>L.PICKS[p][c])); left=left.filter(p=>L.PICKS[p][c]===b); if(was>1&&c===col(champ)&&left.length===1)lvl1++;}
  const k=L.standingKeys(w,s), m=Math.max(...k), note=L.tiebreakNote(w);
  assert.deepEqual(L.PLAYERS.filter((p,i)=>k[i]===m),left);
  assert.equal(note!=='',was>1); assert.equal(note==='Still tied after both tiebreakers',left.length>1);
  if(was>1)tied++; if(left.length>1)still++;
});
lvl2=tied-still-lvl1;
assert.equal(L.finalists({[g1]:'252'}),null); assert.equal(L.tiebreakNote({}),''); // no tiebreak before there is a champion
assert(L.standings({[g1]:'252'}).filter(x=>x.pts===5).every(x=>x.tied));
console.log('All checks passed'); console.log({tied,lvl1,lvl2,still,higherSeeds:L.tiebreakNote(Object.fromEntries(Object.entries({...chalk,[rose]:id('Wake Forest'),[orange]:id('Georgia'),[final]:id('Georgia')})))}); console.table(L.PLAYERS.map((p,i)=>({p,max:o.max[i],chance:(100*mix.share[i]).toFixed(1)+'%'})));
