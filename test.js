// Run with: node test.js
const fs = require('fs'), assert = require('assert');
const src = fs.readFileSync(__dirname+'/index.html','utf8').match(/<script id="logic">([\s\S]*?)<\/script>/)[1];
const L = new Function(src+';return {TEAMS,PICKS,PLAYERS,G,clean,score,outlook,bestPath,leading,finals,eliminated,eachOutcome,liveOdds,parseFeed,standings}')();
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
const o=L.outlook({}); L.PLAYERS.forEach((p,i)=>{const b=L.bestPath({},p);assert.equal(b.margin>=0,o.first[i]>0,p);});
const live={[g1]:{state:'in',scores:{252:14,84:7}},[g2]:{state:'in',scores:{251:7,68:7}},[g4]:{state:'post',scores:{},winner:id('Iowa')}};
assert.deepEqual(L.finals(live),{[g4]:id('Iowa')}); assert.deepEqual(L.leading(live),{[g1]:id('BYU'),[g4]:id('Iowa')});
assert(L.eliminated(L.finals(live)).has(id('Tennessee')));
// Live odds: the result must equal the two possible finals, weighted by win probability.
const near=(a,b)=>assert(Math.abs(a-b)<1e-9,a+' vs '+b);
const od=L.liveOdds({[g1]:{state:'in',prob:{252:.8,84:.2}},[g2]:{state:'post',prob:{251:.9,68:.1}}}); assert.deepEqual(Object.keys(od),[g1]);
const mix=L.outlook({},od), yb=L.outlook({[g1]:'252'}), yi=L.outlook({[g1]:'84'});
L.PLAYERS.forEach((p,i)=>{near(mix.share[i],.8*yb.share[i]+.2*yi.share[i]); near(o.share[i],o.first[i]/2048);});
const sure=L.liveOdds({[g1]:{state:'in',prob:{252:1,84:0}}})[g1]; assert(sure['252']<1&&sure['84']>0);
const ev=sit=>({events:[{id:g1,date:'',status:{type:{state:'in'}},competitions:[{situation:sit,competitors:[{homeAway:'home',score:'21',team:{id:'252'}},{homeAway:'away',score:'14',team:{id:'84'}}]}]}]});
const f1=L.parseFeed(ev({lastPlay:{probability:{homeWinPercentage:.7}}})); near(f1[g1].prob['252'],.7);
near(L.parseFeed(ev(undefined),f1)[g1].prob['252'],.7); assert.equal(L.parseFeed(ev(undefined))[g1].prob,null);
console.log('All checks passed'); console.table(L.PLAYERS.map((p,i)=>({p,max:o.max[i],first:o.first[i]+'/2048'})));
