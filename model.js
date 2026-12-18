const num=v=>typeof v==="number"&&Number.isFinite(v)?v:null;
const val=(v)=>num(v);
const sum=xs=>xs.length&&xs.every(x=>num(x)!==null)?xs.reduce((a,b)=>a+b,0):null;
const div=(a,b)=>num(a)!==null&&num(b)!==null&&b>0?a/b:null;
const gap=(a,b)=>num(a)!==null&&num(b)!==null?a-b:null;
const pct=(a,b)=>div(gap(a,b),b);
const daystr=v=>{
 if(typeof v==='number'&&v>20000&&v<100000) return new Date(Date.UTC(1899,11,30)+v*86400000).toISOString().slice(0,10);
 if(typeof v==='string'&&/^\d{4}-\d\d-\d\d/.test(v))return v.slice(0,10);
 return null;
};
function buildData(sheets,filename){
 const at=(s,r,c)=>sheets[s]?.[r-1]?.[c-1]??null;
 const n=(s,r,c)=>num(at(s,r,c));
 const require=(check,msg)=>{if(!check)throw new Error(msg)};
 const date=daystr(at('Lapor',5,4)),hke=n('Lapor',5,14),totalHke=n('Lapor',4,17);
 require(date&&date.startsWith('2026-')&&hke!==null&&hke>=0&&Number.isInteger(hke)&&totalHke>=hke,'Tanggal atau HKE pada sheet Lapor tidak sesuai.');
 const month=Number(date.slice(5,7));
 require(['I','II','III'].every((d,i)=>at('Lapor',8+i,3)===d&&at('Lapor',17+i,3)===d&&at('Lapor',35+i,3)===d),'Susunan divisi Lapor tidak sesuai.');
 const report=[1,2,3,0].map((d,i)=>{
  const hi=8+i,mt=17+i,yt=35+i;
  const nrow=r=>({area:n('Lapor',r,4),budget:n('Lapor',r,5),forecast:n('Lapor',r,6),actual:n('Lapor',r,7)});
  let row={d,hi:nrow(hi),mtd:{...nrow(mt),fullBudget:n('Lapor',mt,12),fullForecast:n('Lapor',mt,13)},ytd:nrow(yt)};
  for(const k of ['hi','mtd','ytd'])require(Object.values(row[k]).every(v=>num(v)!==null),'Nilai kosong/error pada Lapor baris '+(k==='hi'?hi:k==='mtd'?mt:yt));
  return row;
 });
 const monthly=[];
 for(let y=2022;y<=2026;y++){
  const sheet=String(y); require(sheets[sheet],'Sheet '+sheet+' tidak tersedia.');
  [1,2,3,0].forEach((d,i)=>{
   let r=3+i*(y===2026?14:12);
   require(String(at(sheet,r,2))===String(d||'RPE')&&String(at(sheet,r+(y===2026?2:1),3)).toLowerCase().includes('aktual'),'Struktur sheet '+sheet+' tidak sesuai.');
   for(let m=1;m<=12;m++){
    const c=m+3,k=y===2026?1:0,prod=n(sheet,r+1+k,c);
    const a=y===2026&&m>month?null:(prod===null?null:prod/1000);
    let area=n(sheet,r,c),budget=n(sheet,r+2+k,c),cutter=n(sheet,r+5+2*k,c),hk=n(sheet,r+6+2*k,c),ha=n(sheet,r+7+2*k,c);
    // 2026 row mapping: area r; actual r+2; budget r+3; cutter r+7; total HK r+8; harvested ha r+9.
    monthly.push({y,m,d,area,actual:a,budget:budget===null?null:budget/1000,cutter,hk,ha});
   }
  });
 }
 const fields=[];
 for(let r=7;r<=53;r++){
  let d=n('YPH',r,2),code=at('YPH',r,3),tt=n('YPH',r,4);
  if(![1,2,3].includes(d)||typeof code!=='string'||!tt)continue;
  let rr=sheets['Round Per Field']?.findIndex(x=>x[1]===code&&x[2]===tt)+1;
  require(rr>0,'Blok '+code+' tidak ditemukan pada Round Per Field.');
  let starts=[5,12,19,26,33,40,47,55,63,70,77,84],acts=[10,17,24,31,38,45,53,61,68,75,82,89];
  let series=starts.map((c,i)=>({m:i+1,budget:n('Round Per Field',rr,c),actual:i+1>month?null:n('Round Per Field',rr,acts[i]),parts:Array.from({length:acts[i]-c-1},(_,j)=>n('Round Per Field',rr,c+j+1))}));
  fields.push({d,code,tt,area:n('YPH',r,5),status:String(at('YPH',r,26)||''),last:daystr(at('YPH',r,24)),round:n('YPH',r,25),restan:n('YPH',r,22),yieldM:n('YPH',r,8),yieldY:n('YPH',r,9),series,sourceRow:r});
 }
 require(fields.length>0&&new Set(fields.map(f=>f.code)).size===fields.length,'Daftar blok kosong atau duplikat.');
 const intervals=[1,2,3,0].map((d,i)=>({d,bands:Array.from({length:6},(_,j)=>n('HI-HR',4+i,3+j)),round:n('HI-HR',4+i,9),roundY:n('HI-HR',4+i,10)}));
 const akp=[];
 [1,2,3,0].forEach((d,i)=>{for(let m=1;m<=12;m++){let r=4+i*7,c=m+1;akp.push({d,m,jjg:n('AKP',r,c),ha:n('AKP',r+1,c),sph:n('AKP',r+2,c),pokok:n('AKP',r+3,c),akp:n('AKP',r+4,c)});}});
 return {schema:1,filename,date,month,hke,totalHke,report,monthly,fields,intervals,akp,intervalDate:daystr(at('HI-HR',3,2)),fieldDate:daystr(at('YPH',2,6))};
}
