"use strict";
const $=id=>document.getElementById(id);
const esc=v=>String(v??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
const fmt=(v,k=2)=>typeof v==='number'&&Number.isFinite(v)?v.toLocaleString('id-ID',{minimumFractionDigits:k,maximumFractionDigits:k}):'—';
const pFmt=v=>num(v)===null?'—':(v>0?'+':'')+fmt(v*100,1)+'%';
const signed=(v,k=2)=>num(v)===null?'—':(v>0?'+':'')+fmt(v,k);
const style=v=>num(v)===null?'muted':v<0?'neg':v>0.02?'opt':'pos';
const label=d=>d===0?'RPE':'Divisi '+d;
const monthNames=['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember'];
const shortMonths=['Jan','Feb','Mar','Apr','Mei','Jun','Jul','Agu','Sep','Okt','Nov','Des'];
const dateLabel=d=>d?Number(d.slice(8,10))+' '+monthNames[Number(d.slice(5,7))-1]+' '+d.slice(0,4):'—';
const palettes=['#a72d3d','#dda25d','#a9a3a5','#326f91','#3e9770','#6b4a87'];
const pages=[['dashboard','▦','Dashboard'],['production','▥','Produksi'],['history','◷','Historis'],['fields','▤','Per Blok'],['harvest','◒','Panen & Rotasi'],['sources','⚙','Data & Sumber']];
let data=null,localSaved=false;
loadRemoteCache();committedSnapshot=draft?committedSnapshot:data;
let page='dashboard',d=0,period='mtd',prodYear=2026,historyEnd=Math.max(1,(data?.month||12)-1),fieldPeriod='month',fieldMonth=data?.month||12,fieldYear='all',fieldSearch='',fieldSort='gap',fieldMode='table',harvestMonth=data?.month||12;
let exportRows=[],chartJobs=[],observers=[];
const selected=(x,y)=>x===y?'selected':'';
const opt=(v,t,s)=>'<option value="'+esc(v)+'" '+selected(v,s)+'>'+esc(t)+'</option>';
const select=(id,title,opts)=>'<label>'+esc(title)+'<select id="'+id+'">'+opts+'</select></label>';
const divSelect=()=>select('division','Unit',[0,1,2,3].map(i=>opt(i,label(i),d)).join(''));
const monthSelect=(id,chosen,max=12)=>select(id,'Bulan',monthNames.slice(0,max).map((m,i)=>opt(i+1,m,chosen)).join(''));
const segments=(id,items,active)=>'<div class="segments" id="'+id+'">'+items.map(([k,l])=>'<button data-value="'+esc(k)+'" class="'+(k===active?'active':'')+'" aria-pressed="'+(k===active)+'">'+esc(l)+'</button>').join('')+'</div>';
const kpi=(lab,value,unit,note='',cls='')=>'<div class="kpi '+cls+'"><div class="k-label">'+esc(lab)+'</div><div class="k-value">'+value+(unit?' <span class="unit">'+esc(unit)+'</span>':'')+'</div><div class="k-note">'+note+'</div></div>';
const kpis=items=>'<div class="kpis">'+items.join('')+'</div>';
const heading=(title,subtitle,filter='')=>'<div class="heading"><div><h1>'+esc(title)+'</h1><div class="sub">'+esc(subtitle)+'</div></div><div class="filters">'+filter+'</div></div>';
const panel=(title,sub,body,right='',extra='')=>'<section class="panel '+extra+'"><div class="panel-head"><div><h2>'+esc(title)+'</h2>'+(sub?'<div class="sub">'+esc(sub)+'</div>':'')+'</div>'+right+'</div>'+body+'</section>';
const legend=series=>'<div class="legend">'+series.map(s=>'<span><i class="swatch" style="background:'+s.color+'"></i>'+esc(s.name)+'</span>').join('')+'</div>';
function chart(id,labels,series,tall=false,unit='ton'){
 chartJobs.push({id,labels,series,unit});
 return legend(series)+'<canvas id="'+id+'" class="chart '+(tall?'tall':'')+'" role="img" aria-label="'+esc(series.map(s=>s.name).join(' vs ')+' '+unit)+'"></canvas>';
}
function drawChart(el,j){
 const box=el.getBoundingClientRect();if(!box.width)return;const ratio=Math.min(window.devicePixelRatio||1,2);let W=box.width,H=box.height;el.width=Math.round(W*ratio);el.height=Math.round(H*ratio);const c=el.getContext('2d');c.scale(ratio,ratio);
 const vals=j.series.flatMap(s=>s.values).filter(v=>num(v)!==null);let mx=Math.max(1,...vals),mn=Math.min(0,...vals);
 const step0=(mx-mn)/4,mag=10**Math.floor(Math.log10(step0)),step=Math.ceil(step0/mag)*mag;
 const yMax=Math.ceil(mx/step)*step,yMin=Math.floor(mn/step)*step;
 const PAD={l:W<440?48:57,r:10,t:19,b:32};const pw=Math.max(0,W-PAD.l-PAD.r),ph=Math.max(0,H-PAD.t-PAD.b),xy=v=>PAD.t+ph*(yMax-v)/(yMax-yMin||1);
 c.font='10px system-ui';c.textAlign='right';c.fillStyle='#81777a';c.strokeStyle='#eee9e6';c.lineWidth=1;
 for(let v=yMin;v<=yMax+step*.01;v+=step){let y=xy(v);c.beginPath();c.moveTo(PAD.l,y);c.lineTo(W-PAD.r,y);c.stroke();c.fillText(fmt(v,step<1?1:0),PAD.l-7,y+3)}
 let group=pw/Math.max(1,j.labels.length),bw=Math.min(42,group*.75/j.series.length);let offset=group/2-j.series.length*bw/2;
 j.labels.forEach((lbl,i)=>{
  let mid=PAD.l+i*group+group/2;
  c.fillStyle='#72696c';c.textAlign='center';c.font='10px system-ui';if(W>460||j.labels.length<=6||i%2===0)c.fillText(lbl,mid,H-11);
  j.series.forEach((s,k)=>{let v=s.values[i];if(num(v)===null)return;let x=PAD.l+i*group+offset+k*bw,y=xy(Math.max(0,v)),h=Math.abs(xy(v)-xy(0));c.fillStyle=s.color;c.fillRect(x+1,y,Math.max(1,bw-2),h);if(j.labels.length<=4&&W>320){c.fillStyle='#51474a';c.font='10px system-ui';c.fillText(fmt(v,0),x+bw/2,Math.max(11,y-5))}});
 });
}
function mountCharts(root=document){observers.forEach(o=>o.disconnect());observers=[];for(let job of chartJobs){let el=root.querySelector('#'+job.id);if(!el)continue;drawChart(el,job);let ob=new ResizeObserver(()=>drawChart(el,job));ob.observe(el);observers.push(ob)}}
const table=(heads,rows)=>'<div class="table-wrap"><table><thead><tr>'+heads.map(h=>'<th scope="col">'+esc(h)+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr class="'+(r.total?'total':'')+'">'+r.cells.map(c=>'<td>'+c+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';
const cGap=(a,b)=>'<span class="'+style(pct(a,b))+'">'+signed(gap(a,b))+'</span>';
const cPct=(a,b)=>'<span class="pill '+style(pct(a,b))+'">'+pFmt(pct(a,b))+'</span>';
const exportBtn='<button class="btn small" id="csv">Unduh CSV</button>';
const note=t=>'<p class="footnote">'+esc(t)+'</p>';
const warning=t=>'<div class="notice">'+t+'</div>';
const source=(name,desc)=>'<div class="source-item"><b>'+esc(name)+'</b><p>'+esc(desc)+'</p></div>';
const chosen=()=>data.report.find(r=>r.d===d);
const divisionRows=()=>d===0?data.report:[chosen()];
const rowNum=(v,k=2)=>fmt(v,k);
const monthData=(y,m,di)=>data.monthly.find(x=>x.y===y&&x.m===m&&x.d===di);
const getMonths=(year,di,end=12)=>data.monthly.filter(x=>x.y===year&&x.d===di&&x.m<=end);
const reportCaption={hi:'Harian',mtd:'MTD',ytd:'YTD'};
function dashboard(){
 let r=chosen(),v=r[period],m=r.mtd;const rGap=gap(v.actual,v.budget),forecastGap=gap(v.actual,v.forecast),percentage=div(v.actual,v.budget),mNeed=Math.max(0,m.fullBudget-m.actual),fNeed=Math.max(0,m.fullForecast-m.actual),perDay=data.hke>0?mNeed/data.hke:null,fPerDay=data.hke>0?fNeed/data.hke:null;
 let subtitle=period==='hi'?dateLabel(data.date):period==='mtd'?monthNames[data.month-1]+' 2026 s.d. '+dateLabel(data.date):'Jan–'+shortMonths[data.month-1]+' 2026 s.d. '+dateLabel(data.date);
 let h=heading('Ringkasan produksi',subtitle,divSelect()+segments('period',[['hi','Harian'],['mtd','MTD'],['ytd','YTD']],period));
 h+=kpis([
  kpi('Aktual '+reportCaption[period],fmt(v.actual),'ton','Produksi aktual', 'accent'),
  kpi(period==='ytd'?'Budget full year':'Budget '+reportCaption[period],fmt(v.budget),'ton','Target '+(period==='hi'?'harian':period==='mtd'?'s.d. tanggal laporan':'setahun')),
  kpi('Forecast '+(period==='ytd'?'full year':reportCaption[period]),fmt(v.forecast),'ton','Target forecast'),
  kpi('GAP Budget','<span class="'+style(pct(v.actual,v.budget))+'">'+signed(rGap)+'</span>','ton','<span class="'+style(pct(v.actual,v.budget))+'">'+pFmt(pct(v.actual,v.budget))+'</span> terhadap budget'),
  kpi('Pencapaian',fmt(percentage===null?null:percentage*100,1),'%','Aktual / budget')
 ]);
 let compare=d===0?data.report.filter(x=>x.d!==0):[r];
 let s=[{name:'Aktual',color:palettes[0],values:compare.map(x=>x[period].actual)},{name:'Budget',color:palettes[1],values:compare.map(x=>x[period].budget)},{name:'Forecast',color:palettes[2],values:compare.map(x=>x[period].forecast)}];
 let worst=compare.slice().sort((a,b)=>gap(a[period].actual,a[period].budget)-gap(b[period].actual,b[period].budget))[0];
 let wv=worst[period],wGap=gap(wv.actual,wv.budget);
 let worstText=wGap<0?'Kekurangan terbesar terhadap budget':'GAP terhadap budget paling rendah';
 let chartBody=chart('overviewChart',compare.map(x=>label(x.d)),s)+
 '<div class="summary-callout"><span class="big '+style(pct(wv.actual,wv.budget))+'">'+signed(wGap)+' t</span><p><strong>'+esc(label(worst.d))+'</strong><br>'+worstText+' pada periode terpilih.</p></div>';
 let progress=(t,full,color)=>{let p=div(m.actual,full);return '<div class="progress-row"><div class="progress-meta"><span>'+t+'</span><b>'+fmt(p===null?null:p*100,1)+'%</b></div><div class="track"><div class="bar" style="width:'+Math.max(0,Math.min(100,(p||0)*100))+'%;background:'+color+'"></div></div><div class="progress-detail"><span>Aktual '+fmt(m.actual)+' t</span><span>Target '+fmt(full)+' t</span></div><div class="progress-detail"><span>Sisa target</span><strong>'+fmt(Math.max(0,full-m.actual))+' ton</strong></div></div>'};
 let target=progress('Budget sebulan',m.fullBudget,palettes[0])+progress('Forecast sebulan',m.fullForecast,palettes[1])+'<div class="need"><div><span>Budget / HKE</span><b>'+fmt(perDay,2)+'</b><span>ton/hari</span></div><div><span>Forecast / HKE</span><b>'+fmt(fPerDay,2)+'</b><span>ton/hari</span></div></div>'+note('Sisa '+data.hke+' HKE dari '+data.totalHke+' HKE bulan ini. Kebutuhan = sisa target / sisa HKE.');
 h+='<div class="row2">'+panel('Perbandingan produksi','Aktual, budget dan forecast (ton)',chartBody)+panel('Target akhir bulan',monthNames[data.month-1]+' 2026',target,'<span class="pill">'+data.hke+' HKE</span>')+'</div>';
 let rows=divisionRows().map(x=>{let z=x[period];return {total:x.d===0,cells:[x.d===0?'<b>RPE</b>':'<button class="linkbtn" data-div="'+x.d+'">'+label(x.d)+'</button>',fmt(z.actual),fmt(z.budget),fmt(z.forecast),cGap(z.actual,z.budget),cPct(z.actual,z.budget),cGap(z.actual,z.forecast),cPct(z.actual,z.forecast),fmt(data.hke>0?Math.max(0,x.mtd.fullBudget-x.mtd.actual)/data.hke:null),fmt(data.hke>0?Math.max(0,x.mtd.fullForecast-x.mtd.actual)/data.hke:null)]}});
 exportRows=[['Unit','Aktual ton','Budget ton','Forecast ton','GAP Budget ton','GAP Budget %','GAP Forecast ton','GAP Forecast %','Target Budget ton/HKE','Target Forecast ton/HKE'],...divisionRows().map(x=>{let z=x[period];return [label(x.d),z.actual,z.budget,z.forecast,gap(z.actual,z.budget),pct(z.actual,z.budget)*100,gap(z.actual,z.forecast),pct(z.actual,z.forecast)*100,data.hke>0?Math.max(0,x.mtd.fullBudget-x.mtd.actual)/data.hke:null,data.hke>0?Math.max(0,x.mtd.fullForecast-x.mtd.actual)/data.hke:null]})];
 h+=panel('Evaluasi per divisi','Klik divisi untuk melihat rinciannya',table(['Unit','Aktual (t)','Budget (t)','Forecast (t)','GAP Bgt (t)','GAP Bgt (%)','GAP Fcst (t)','GAP Fcst (%)','Bgt t/HKE','Fcst t/HKE'],rows)+note('Sumber: Lapor baris 8–11 (harian), 17–20 (MTD), 35–38 (YTD). YTD membandingkan aktual berjalan dengan budget dan forecast setahun penuh.'),exportBtn,'full');
 let trend=getMonths(2026,d);
 h+=panel('Tren produksi bulanan','2026 · Aktual vs budget sebulan penuh (ton)',chart('dashTrend',shortMonths,[{name:'Aktual',color:palettes[0],values:trend.map(x=>x.actual)},{name:'Budget',color:palettes[1],values:trend.map(x=>x.budget)}])+note('Sumber: sheet 2026. Bulan berjalan belum penuh; angka per divisi pada Desember sedikit berbeda dari sheet Lapor.'),'','full');
 return h;
}
function production(){
 let ms=getMonths(prodYear,d),actual=sum(ms.filter(x=>x.m<=(prodYear===2026?data.month:12)).map(x=>x.actual)),budget=sum(ms.map(x=>x.budget)),elapsedBudget=sum(ms.filter(x=>x.m<=(prodYear===2026?data.month:12)).map(x=>x.budget));
 let h=heading('Produksi bulanan','Aktual dan budget per bulan',divSelect()+select('prodYear','Tahun',[2026,2025,2024,2023,2022].map(y=>opt(y,y,prodYear)).join('')));
 h+=kpis([kpi('Aktual kumulatif',fmt(actual),'ton','Sumber sheet '+prodYear,'accent'),kpi('Budget setahun',fmt(budget),'ton','12 bulan'),kpi('GAP vs budget periode','<span class="'+style(pct(actual,elapsedBudget))+'">'+signed(gap(actual,elapsedBudget))+'</span>','ton',pFmt(pct(actual,elapsedBudget))),kpi('Pencapaian setahun',fmt((div(actual,budget)===null?null:div(actual,budget)*100),1),'%','Aktual / budget 12 bulan'),kpi('Luas mature terakhir',fmt(ms.filter(x=>x.m<=(prodYear===2026?data.month:12)).at(-1)?.area),'ha','Luas pada bulan terakhir')]);
 if(prodYear===2026)h+=warning('Bulan '+monthNames[data.month-1]+' masih berjalan hingga '+dateLabel(data.date)+'. Budget bulanan adalah full month, bukan budget MTD. Gunakan Dashboard → MTD untuk perbandingan sesuai HKE.');
 h+=panel('Aktual vs budget','Tonase per bulan (ton)',chart('monthly',shortMonths,[{name:'Aktual',color:palettes[0],values:ms.map(x=>x.actual)},{name:'Budget',color:palettes[1],values:ms.map(x=>x.budget)}],true),'','full');
 let rows=ms.map(x=>({cells:[monthNames[x.m-1]+(prodYear===2026&&x.m===data.month?' *':''),fmt(x.area),fmt(x.actual),fmt(x.budget),cGap(x.actual,x.budget),cPct(x.actual,x.budget),fmt(div(x.actual,x.area)),fmt(x.cutter,0),fmt(x.hk,0),fmt(x.ha)]}));
 exportRows=[['Bulan','Luas mature ha','Aktual ton','Budget ton','GAP ton','GAP %','Ton/Ha','HK cutter','Total HK','Ha panen'],...ms.map(x=>[monthNames[x.m-1],x.area,x.actual,x.budget,gap(x.actual,x.budget),pct(x.actual,x.budget)===null?null:pct(x.actual,x.budget)*100,div(x.actual,x.area),x.cutter,x.hk,x.ha])];
 h+=panel('Detail bulanan',label(d)+' / '+prodYear,table(['Bulan','Luas (ha)','Aktual (t)','Budget (t)','GAP (t)','GAP (%)','Ton/Ha','HK Cutter','Total HK','Ha Panen'],rows)+note('Ton/Ha dihitung aktual ton ÷ luas mature bulanan. Sumber: sheet '+prodYear+'.'),exportBtn,'full');
 return h;
}
function history(){
 let years=[2022,2023,2024,2025,2026],rows0=years.map(y=>{let ms=getMonths(y,d,historyEnd);return {y,a:sum(ms.map(x=>x.actual)),b:sum(ms.map(x=>x.budget))}});
 let current=rows0[4],prior=rows0[3],g=gap(current.a,prior.a),p=pct(current.a,prior.a);
 let h=heading('Historis produksi','Perbandingan periode yang sama antar-tahun',divSelect()+select('historyEnd','Sampai bulan',monthNames.slice(0,data.month).map((m,i)=>opt(i+1,m,historyEnd)).join('')));
 h+=kpis([kpi('Aktual 2026',fmt(current.a),'ton','Jan–'+shortMonths[historyEnd-1],'accent'),kpi('Aktual 2025',fmt(prior.a),'ton','Jan–'+shortMonths[historyEnd-1]),kpi('GAP Historis','<span class="'+style(p)+'">'+signed(g)+'</span>','ton','2026 vs 2025'),kpi('Perubahan historis','<span class="'+style(p)+'">'+pFmt(p)+'</span>','','Dibanding tahun sebelumnya'),kpi('GAP Budget 2026','<span class="'+style(pct(current.a,current.b))+'">'+signed(gap(current.a,current.b))+'</span>','ton',pFmt(pct(current.a,current.b)))]);
 if(historyEnd===data.month)h+=warning('Perbandingan termasuk bulan berjalan 2026 yang belum selesai, sementara bulan yang sama tahun sebelumnya sudah penuh. Pilih bulan sebelumnya untuk periode bulanan lengkap.');
 h+=panel('Produksi historis '+label(d),'Jan–'+shortMonths[historyEnd-1]+' (ton)',chart('historical',years.map(String),[{name:'Aktual',color:palettes[0],values:rows0.map(x=>x.a)},{name:'Budget',color:palettes[1],values:rows0.map(x=>x.b)}],true),'','full');
 let series=[2024,2025,2026].map((y,i)=>({name:String(y),color:[palettes[2],palettes[1],palettes[0]][i],values:getMonths(y,d,historyEnd).map(x=>x.actual)}));
 h+=panel('Tren aktual tahun ke tahun','Tonase bulanan',chart('histMonth',shortMonths.slice(0,historyEnd),series),'','full');
 const heads=['Tahun','Aktual (t)','Budget (t)','GAP Budget (%)','Tahun sebelumnya (t)','GAP Historis (t)','GAP Historis (%)'];
 let rows=rows0.map((x,i)=>{let pre=rows0[i-1]?.a??null;return {total:x.y===2026,cells:[x.y,fmt(x.a),fmt(x.b),cPct(x.a,x.b),fmt(pre),cGap(x.a,pre),cPct(x.a,pre)]}});
 exportRows=[heads,...rows0.map((x,i)=>{let pre=rows0[i-1]?.a??null;return [x.y,x.a,x.b,pct(x.a,x.b)===null?null:pct(x.a,x.b)*100,pre,gap(x.a,pre),pct(x.a,pre)===null?null:pct(x.a,pre)*100]})];
 h+=panel('Evaluasi historis','GAP Historis = (aktual tahun ini − aktual tahun sebelumnya) / aktual tahun sebelumnya',table(heads,rows)+note('Sumber: sheet 2022–2026. Tidak ada pembanding 2021 pada workbook.'),exportBtn,'full');
 return h;
}
function fMetrics(f){
 let list=fieldPeriod==='ytd'?f.series.filter(x=>x.m<=fieldMonth):[f.series[fieldMonth-1]],a=sum(list.map(x=>x.actual)),b=sum(list.map(x=>x.budget));return {a,b,g:gap(a,b),p:pct(a,b)};
}
function filteredFields(){
 let rows=data.fields.filter(f=>(d===0||f.d===d)&&(fieldYear==='all'||String(f.tt)===fieldYear)&&(!fieldSearch||[f.code,f.status].join(' ').toLowerCase().includes(fieldSearch.toLowerCase()))).map(f=>({...f,...fMetrics(f)}));
 rows.sort((a,b)=>fieldSort==='actual'?(b.a??-Infinity)-(a.a??-Infinity):fieldSort==='code'?a.code.localeCompare(b.code):fieldSort==='pct'?(a.p??Infinity)-(b.p??Infinity):(a.g??Infinity)-(b.g??Infinity));return rows;
}
function fields(){
 let rows=filteredFields(),actual=sum(rows.map(x=>x.a)),budget=sum(rows.map(x=>x.b)),below=rows.filter(x=>x.g<0).length,above=rows.filter(x=>x.g>=0&&x.b!==null).length,missing=rows.filter(x=>x.a===null||x.b===null).length;
 let h=heading('Analisa per blok','2026 · Performa produksi berdasarkan field dan tahun tanam',divSelect()+monthSelect('fieldMonth',fieldMonth,data.month)+select('fieldYear','Tahun tanam',opt('all','Semua TT',fieldYear)+[...new Set(data.fields.map(x=>x.tt))].sort().map(y=>opt(String(y),String(y),fieldYear)).join('')));
 h+=kpis([kpi('Blok terpilih',fmt(rows.length,0),'blok','Sesuai filter','accent'),kpi('Aktual',fmt(actual),'ton','Total blok terpilih'),kpi('Budget',fmt(budget),'ton',missing?'Ada data kosong':'Total blok terpilih'),kpi('Di bawah budget',fmt(below,0),'blok','GAP ton negatif'),kpi('Mencapai budget',fmt(above,0),'blok','GAP ton ≥ 0')]);
 h+=warning('Budget blok menggunakan full month. Blok dengan budget atau aktual kosong tidak dianggap nol. Luas 0 pada beberapa blok mengikuti master, bukan bukti tidak ada panen. Klik blok untuk melihat detail.');
 h+='<div class="panel full"><div class="panel-head"><div><h2>Daftar field</h2><div class="count">'+rows.length+' blok · '+missing+' blok dengan nilai pembanding kosong</div></div>'+exportBtn+'</div><div class="filters" style="margin-bottom:12px">'+segments('fieldPeriod',[['month','Bulanan'],['ytd','Kumulatif']],fieldPeriod)+segments('fieldMode',[['table','Tabel'],['grid','Kartu']],fieldMode)+select('fieldSort','Urutkan',opt('gap','GAP ton terendah',fieldSort)+opt('pct','GAP % terendah',fieldSort)+opt('actual','Aktual tertinggi',fieldSort)+opt('code','Kode blok',fieldSort))+'<label>Cari kode / status<input id="fieldSearch" value="'+esc(fieldSearch)+'" placeholder="Contoh: L005"></label></div>'+legend([{name:'Di bawah budget',color:'#b6293c'},{name:'0–2% di atas budget',color:'#19774b'},{name:'Optimum >2%',color:'#1767a2'},{name:'Tidak tersedia',color:'#a9a3a5'}]);
 if(fieldMode==='grid')h+='<div class="field-grid" style="margin-top:14px">'+rows.map(x=>'<button class="field-tile '+style(x.p)+'" data-field="'+esc(x.code)+'"><strong>'+esc(x.code)+'</strong><span>'+label(x.d)+' / TT '+x.tt+'</span><span>Aktual '+fmt(x.a)+' t</span><span style="font-weight:800">GAP '+pFmt(x.p)+'</span></button>').join('')+'</div>';
 else h+='<div style="margin-top:13px">'+table(['Field','Divisi','TT','Ha master','Aktual (t)','Budget (t)','GAP (t)','GAP (%)','Status','Panen terakhir'],rows.map(x=>({cells:['<button class="linkbtn" data-field="'+esc(x.code)+'">'+esc(x.code)+'</button>',label(x.d),x.tt,fmt(x.area),fmt(x.a),fmt(x.b),cGap(x.a,x.b),cPct(x.a,x.b),esc(x.status||'—'),dateLabel(x.last)]})))+'</div>';
 if(!rows.length)h+='<div class="empty">Tidak ditemukan blok sesuai filter.</div>';
 h+=note('Sumber: Round Per Field (ton), YPH (divisi, TT, luas dan status). Bukan data koordinat/areal statement geografis.')+'</div>';
 exportRows=[['Field','Divisi','TT','Ha master','Aktual ton','Budget ton','GAP ton','GAP %','Status','Panen terakhir'],...rows.map(x=>[x.code,label(x.d),x.tt,x.area,x.a,x.b,x.g,x.p===null?null:100*x.p,x.status,x.last])];
 return h;
}
function fieldDetail(code){
 let f=data.fields.find(x=>x.code===code);if(!f)return;let v=fMetrics(f);$('detailTitle').textContent=f.code+' · '+label(f.d);$('detailSubtitle').textContent='TT '+f.tt+' | '+f.status+' | Luas master '+fmt(f.area)+' ha';
 let h=kpis([kpi('Aktual',fmt(v.a),'ton','Periode terpilih','accent'),kpi('Budget',fmt(v.b),'ton','Full month'),kpi('GAP',signed(v.g),'ton',pFmt(v.p))]);
 h+='<div class="rowequal">'+panel('Panen terakhir','Sumber YPH', '<p><b>'+dateLabel(f.last)+'</b></p><p>Round MTD: <b>'+fmt(f.round,1)+'</b></p><p>Restan (nilai sumber): <b>'+fmt(f.restan)+'</b></p>')+panel('Yield sumber','Dari sheet YPH','<p>YPH bulan berjalan: <b>'+fmt(f.yieldM)+' ton/ha</b></p><p>YPH YTD: <b>'+fmt(f.yieldY)+' ton/ha</b></p>')+'</div>';
 h+=table(['Bulan','Budget (t)','Aktual (t)','GAP (t)','GAP (%)'],f.series.map(x=>({cells:[monthNames[x.m-1],fmt(x.budget),fmt(x.actual),cGap(x.actual,x.budget),cPct(x.actual,x.budget)]})));
 let parts=f.series[fieldMonth-1]?.parts||[];
 h+='<div class="panel full" style="margin-top:14px"><h2>'+monthNames[fieldMonth-1]+' · '+(fieldMonth<=6?'Round':'Minggu')+'</h2>'+table([fieldMonth<=6?'Round':'Minggu','Aktual (ton)'],parts.map((x,i)=>({cells:[String(i+1),fmt(x)]})))+note('Angka mengikuti nilai masing-masing kolom sumber; kosong ditampilkan sebagai —.')+'</div>';
 $('detailBody').innerHTML=h;$('detail').showModal();$('detailBody').scrollTop=0;
}
function harvest(){
 let ms=monthData(2026,harvestMonth,d),ak=data.akp.find(x=>x.d===d&&x.m===harvestMonth),ir=data.intervals.find(x=>x.d===d);
 let h=heading('Panen & rotasi','Indikator operasional 2026',divSelect()+monthSelect('harvestMonth',harvestMonth,data.month));
 h+=kpis([kpi('Produksi / HK total',fmt(div(ms.actual===null?null:ms.actual*1000,ms.hk),0),'kg/HK','Aktual PKS / total HK','accent'),kpi('Ha / HK total',fmt(div(ms.ha,ms.hk)),'ha/HK','Ha panen / total HK'),kpi('AKP',fmt(ak.akp,1),'%','Nilai sheet AKP'),kpi('Janjang panen',fmt(ak.jjg,0),'jjg','Sumber AKP'),kpi('Round kalkulasi',fmt(div(ms.ha,ms.area),2),'round','Ha panen / luas mature')]);
 let msAll=getMonths(2026,d,data.month);
 h+='<div class="rowequal">'+panel('Produktivitas panen','Kg / HK total',chart('output',shortMonths.slice(0,data.month),[{name:'Kg/HK',color:palettes[0],values:msAll.map(x=>div(x.actual===null?null:x.actual*1000,x.hk))}],false,'kg/HK'))+panel('AKP bulanan','Angka kerapatan panen (%)',chart('akpchart',shortMonths.slice(0,data.month),[{name:'AKP (%)',color:palettes[1],values:data.akp.filter(x=>x.d===d&&x.m<=data.month).map(x=>x.akp)}],false,'%'))+'</div>';
 let bands=['≤ 9','10–12','13–15','16–20','21–30','> 30'],colors=['#267a5a','#70aa81','#dfa74d','#cc7639','#b94246','#812035'];
 let intervalRows=d===0?data.intervals:data.intervals.filter(x=>x.d===d);
 let intBody=legend(bands.map((b,i)=>({name:b+' hari',color:colors[i]})))+'<div style="margin-top:17px">'+intervalRows.map(x=>'<div class="stacklabel"><span>'+label(x.d)+'</span><span>'+fmt(x.round,2)+' round MTD / '+fmt(x.roundY,2)+' YTD</span></div><div class="stackbar">'+x.bands.map((v,i)=>'<span title="'+bands[i]+': '+fmt(v,1)+'%" style="width:'+Math.max(0,Math.min(100,v||0))+'%;background:'+colors[i]+'">'+(v>=8?fmt(v,0)+'%':'')+'</span>').join('')+'</div>').join('')+'</div>'+table(['Unit',...bands.map(x=>x+' hari'),'Round MTD','Round YTD'],intervalRows.map(x=>({total:x.d===0,cells:[label(x.d),...x.bands.map(v=>fmt(v,1)+'%'),fmt(x.round),fmt(x.roundY)]})))+note('Sumber: HI-HR, New Methode, tanggal '+dateLabel(data.intervalDate)+'. Distribusi terbaru, tidak berubah mengikuti filter bulan.');
 h+=panel('Harvesting interval & round','Distribusi interval panen berdasarkan laporan terakhir',intBody,'','full');
 let monthRows=(d===0?[1,2,3,0]:[d]).map(di=>({di,ms:monthData(2026,harvestMonth,di),ak:data.akp.find(x=>x.d===di&&x.m===harvestMonth)}));
 let heads=['Unit','Produksi (t)','Ha mature','Ha panen','HK total','HK cutter','Kg/HK total','Ha/HK','AKP (%)','Janjang','Round hitung'];
 exportRows=[heads,...monthRows.map(({di,ms,ak})=>[label(di),ms.actual,ms.area,ms.ha,ms.hk,ms.cutter,div(ms.actual*1000,ms.hk),div(ms.ha,ms.hk),ak.akp,ak.jjg,div(ms.ha,ms.area)])];
 h+=panel('Detail prestasi '+monthNames[harvestMonth-1],'Sumber: 2026 dan AKP',table(heads,monthRows.map(({di,ms,ak})=>({total:di===0,cells:[label(di),fmt(ms.actual),fmt(ms.area),fmt(ms.ha),fmt(ms.hk,0),fmt(ms.cutter,0),fmt(div(ms.actual*1000,ms.hk),0),fmt(div(ms.ha,ms.hk)),fmt(ak.akp,1),fmt(ak.jjg,0),fmt(div(ms.ha,ms.area))]})))+note('Round hitung memakai ha panen dan luas mature bulanan; round laporan resmi ditampilkan terpisah dari HI-HR. AKP menggunakan angka sumber.'),exportBtn,'full');
 return h;
}
function sources(){
 let r=data.report.find(x=>x.d===0),m=data.month;let rows=[1,2,3,0].map(di=>{let official=data.report.find(x=>x.d===di).mtd.actual,other=monthData(2026,m,di).actual;return {di,official,other,diff:gap(other,official)}});
 const h=heading('Data & sumber','Database bersama dan pemeriksaan konsistensi')+connectionPanel()+
 '<div class="rowequal">'+panel('Master yang aktif','Terakhir dimuat: '+(draft?'Draft dari Excel':'Versi GitHub'),'<p><b>'+esc(data.filename)+'</b></p><p>Tanggal laporan: <b>'+dateLabel(data.date)+'</b></p><p>Blok: <b>'+data.fields.length+'</b> · Tahun produksi: <b>2022–2026</b></p><div class="toolbar" style="margin-top:15px"><button class="btn primary" id="upload2">Pilih Excel terbaru</button></div>'+note('File harus memakai struktur sheet yang sama dan telah disimpan setelah kalkulasi di Excel. Angka kosong/error tidak diubah menjadi nol.'))+
 panel('Sumber analisis','Aplikasi hanya membawa data operasional yang diperlukan.',source('Lapor','Harian, MTD, full month, YTD, forecast, sisa HKE.')+source('2022–2026','Produksi serta budget bulanan dalam kg dikonversi ke ton; luas dan HK.')+source('Round Per Field / YPH','Per blok, tahun tanam, tonase bulanan, tanggal panen terakhir dan status.')+source('HI-HR / AKP','Interval panen New Methode, round, AKP dan janjang.'))+'</div>'+
 panel('Rekonsiliasi aktual MTD','Perbandingan sheet Lapor dan sheet 2026 (ton)',table(['Unit','Lapor','2026','Selisih 2026 − Lapor'],rows.map(x=>({total:x.di===0,cells:[label(x.di),fmt(x.official),fmt(x.other),'<span class="'+(Math.abs(x.diff)>0.005?'neg':'muted')+'">'+signed(x.diff)+'</span>']})))+note('Ringkasan memakai sheet Lapor, analisis bulanan memakai sheet tahun terkait. Angka sumber tidak ditimpa. Selisih menandakan perlunya konfirmasi data.'),'','full')+
 panel('Ketentuan penggunaan','Definisi & batasan',source('GAP Produksi','Aktual dikurangi budget; GAP % = (aktual − budget) ÷ budget × 100%. Forecast dibandingkan secara terpisah.')+source('GAP Historis','Aktual dikurangi aktual tahun lalu, dengan periode yang dipilih. Desember 2026 masih parsial pada data awal.')+source('Pencapaian dan target HKE','Pencapaian = aktual ÷ budget. Kebutuhan target = maksimum(0, full month target − aktual MTD) ÷ sisa HKE.')+source('Warna evaluasi','Merah jika di bawah budget, hijau jika 0–2% di atas budget, biru jika lebih dari 2% di atas budget. Pembanding nol/kosong tidak memiliki persentase.')+source('Batasan','Sheet lama/hidden dari estate lain tidak dipakai. DATA LENGKAP memiliki header 2025 yang tidak selaras dengan laporan 2026, sehingga tren harian historis tidak digunakan. Data biaya dan peta geografis tidak tersedia pada sumber yang dipakai.')+source('Offline','Data GitHub terakhir tersimpan di perangkat bila penyimpanan diizinkan. Upload Excel menciptakan draft lokal; simpan ke GitHub dengan token tulis ketika online. Versi bersama akan diambil ketika aplikasi online.'),'','full');
 exportRows=[];return h;
}
const pageFuncs={dashboard,production,history,fields,harvest,sources};
function render(){
 chartJobs=[];exportRows=[];document.title='BUKU BAPAK | '+pages.find(p=>p[0]===page)[2];
 $('nav').innerHTML=pages.map(([k,ic,t])=>'<button data-page="'+k+'" class="'+(page===k?'active':'')+'" aria-current="'+(page===k?'page':'false')+'"><span class="symbol" aria-hidden="true">'+ic+'</span>'+t+'</button>').join('');
 $('currentPage').textContent=pages.find(p=>p[0]===page)[2];$('headerDate').textContent=data?'Data s.d. '+dateLabel(data.date)+' | '+data.hke+' HKE tersisa':'Belum ada database di perangkat';
 $('upload').disabled=!data||busy;
 $('content').innerHTML=(data?(draft&&page!=='sources'?'<div class="notice">Draft lokal — belum tersimpan di GitHub. <button id="saveGh" class="btn small primary">Simpan ke GitHub</button></div>':'')+pageFuncs[page]():heading('BUKU BAPAK','Rampa Estate — sambungkan database GitHub untuk mulai')+connectionPanel())+ '<div class="footer">BUKU BAPAK — Rampa Estate · Dashboard by Cahyo Yulianto</div>';
 mountCharts();net();
}
function showToast(s){$('toast').textContent=s;$('toast').hidden=false;clearTimeout(showToast.timer);showToast.timer=setTimeout(()=>$('toast').hidden=true,6500)}
function net(){let online=navigator.onLine;$('netStatus').textContent=statusLabel();$('sideStatus').textContent=statusLabel();$('netDot').classList.toggle('off',!online);$('sideDot').classList.toggle('off',!online);$('upload').disabled=!data||busy;$('syncTop').disabled=busy;}
function changePage(p){page=p;render();window.scrollTo({top:0,behavior:'instant'});}
$('nav').addEventListener('click',e=>{let b=e.target.closest('[data-page]');if(b)changePage(b.dataset.page)});
$('content').addEventListener('change',e=>{let id=e.target.id,v=e.target.value;
 if(id==='division')d=Number(v);
 else if(id==='prodYear')prodYear=Number(v);
 else if(id==='historyEnd')historyEnd=Number(v);
 else if(id==='fieldMonth')fieldMonth=Number(v);
 else if(id==='fieldYear')fieldYear=v;
 else if(id==='fieldSort')fieldSort=v;
 else if(id==='harvestMonth')harvestMonth=Number(v);
 else return;render();
});
$('content').addEventListener('input',e=>{if(e.target.id==='fieldSearch'){fieldSearch=e.target.value;let pos=e.target.selectionStart;render();$('fieldSearch').focus();$('fieldSearch').setSelectionRange(pos,pos)}});
$('content').addEventListener('click',e=>{
 let b=e.target.closest('button');if(!b)return;
 if(b.dataset.div){d=Number(b.dataset.div);render();return}
 if(b.dataset.field){fieldDetail(b.dataset.field);return}
 if(b.dataset.value){let id=b.parentElement.id;if(id==='period')period=b.dataset.value;else if(id==='fieldPeriod')fieldPeriod=b.dataset.value;else if(id==='fieldMode')fieldMode=b.dataset.value;render();return}
 if(b.id==='csv')downloadCSV();
 if(b.id==='upload2')$('fileInput').click();
 if(b.id==='syncNow')pullRemote(true);
 if(b.id==='connectGh')openConnect();
 if(b.id==='saveGh')pushDraft();
 if(b.id==='downloadDraft')downloadDraft();
 if(b.id==='discardDraft')discardDraft();
 if(b.id==='clearOffline')clearOffline();
});
$('upload').onclick=()=>{if(data)$('fileInput').click();else openConnect()};
$('syncTop').onclick=()=>pullRemote(true);
$('ghConnect').onclick=connectToken;
$('ghClose').onclick=()=>{$('ghToken').value='';$('ghDialog').close()};
$('ghDialog').addEventListener('close',()=>{$('ghToken').value='';});
$('print').onclick=()=>window.print();
$('closeDetail').onclick=()=>$('detail').close();
$('detail').addEventListener('click',e=>{if(e.target===$('detail'))$('detail').close()});
window.addEventListener('online',()=>{net();pullRemote(false)});window.addEventListener('offline',net);
setInterval(()=>{if(document.visibilityState==='visible')pullRemote(false)},300000);
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')pullRemote(false)});
function downloadCSV(){if(!exportRows.length)return;let rows=exportRows.map(row=>row.map(v=>'"'+String(v??'').replace(/"/g,'""')+'"').join(';')).join('\r\n');let a=document.createElement('a'),url=URL.createObjectURL(new Blob(['\ufeff'+rows],{type:'text/csv;charset=utf-8;'}));a.href=url;a.download='RPE_'+page+'_'+data.date+'.csv';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000)}
function syncFilters(){fieldMonth=data?.month||12;harvestMonth=data?.month||12;historyEnd=Math.max(1,(data?.month||12)-1);fieldYear='all';fieldSearch='';d=0}
// XLSX reader: source workbook values/cached formula results only; no external libraries.
async function readXlsx(file){
 if(file.size>35*1024*1024)throw Error('Ukuran Excel melebihi 35 MB.');
 const buf=await file.arrayBuffer(),u=new Uint8Array(buf),dv=new DataView(buf),dec=new TextDecoder();
 const U16=i=>dv.getUint16(i,true),U32=i=>dv.getUint32(i,true);
 let end=-1;for(let i=u.length-22;i>=Math.max(0,u.length-65557);i--){if(U32(i)===0x06054b50){end=i;break}}if(end<0)throw Error('File bukan XLSX yang valid.');
 let pos=U32(end+16),files=new Map(),cnt=U16(end+10);
 if(cnt>10000)throw Error('Struktur ZIP terlalu besar.');
 for(let i=0;i<cnt;i++){
  if(pos+46>u.length||U32(pos)!==0x02014b50)throw Error('Direktori XLSX tidak valid.');
  const flags=U16(pos+8),method=U16(pos+10),compressed=U32(pos+20),uncompressed=U32(pos+24),n=U16(pos+28),ex=U16(pos+30),comment=U16(pos+32),off=U32(pos+42),name=dec.decode(u.slice(pos+46,pos+46+n));
  files.set(name,{flags,method,compressed,uncompressed,off});pos+=46+n+ex+comment;
 }
 async function zipText(name){
  let e=files.get(name);if(!e)throw Error('Bagian Excel tidak ditemukan: '+name);
  if(e.flags&1||e.uncompressed>90*1024*1024||e.off+30>u.length||U32(e.off)!==0x04034b50)throw Error('Bagian Excel terenkripsi atau tidak didukung.');
  let start=e.off+30+U16(e.off+26)+U16(e.off+28),b=u.slice(start,start+e.compressed);
  if(e.method===0)return dec.decode(b);
  if(e.method!==8||typeof DecompressionStream==='undefined')throw Error('Gunakan Chrome/Edge terbaru untuk import Excel.');
  let out=await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer();
  if(out.byteLength!==e.uncompressed)throw Error('Isi Excel tidak lengkap.');
  return dec.decode(out);
 }
 const parser=new DOMParser(),xml=t=>{let x=parser.parseFromString(t,'application/xml');if(x.getElementsByTagName('parsererror').length)throw Error('XML dalam workbook tidak valid.');return x};
 const tags=(node,name)=>Array.from(node.getElementsByTagNameNS('*',name));
 const first=(node,name)=>tags(node,name)[0]?.textContent??null;
 let wb=xml(await zipText('xl/workbook.xml')),rel=xml(await zipText('xl/_rels/workbook.xml.rels')),relationships=new Map(tags(rel,'Relationship').map(x=>[x.getAttribute('Id'),x.getAttribute('Target')]));
 let shared=[];if(files.has('xl/sharedStrings.xml'))shared=tags(xml(await zipText('xl/sharedStrings.xml')),'si').map(si=>tags(si,'t').map(t=>t.textContent).join(''));
 let limits={'Lapor':[49,22],'2022':[50,17],'2023':[50,17],'2024':[50,17],'2025':[50,17],'2026':[58,17],'Round Per Field':[58,112],'YPH':[53,26],'AKP':[29,19],'HI-HR':[15,11]};
 let result={};
 const colIndex=s=>{let k=0;for(let c of s)k=k*26+c.charCodeAt(0)-64;return k};
 for(let s of tags(wb,'sheet')){
  const name=s.getAttribute('name').trim();if(!(name in limits))continue;
  let id=s.getAttribute('r:id')||Array.from(s.attributes).find(a=>a.localName==='id')?.value,t=relationships.get(id);if(!t)throw Error('Relasi sheet '+name+' tidak ditemukan.');
  let path=t.startsWith('/')?t.slice(1):'xl/'+t,parts=[];for(let p of path.split('/')){if(p==='..')parts.pop();else if(p!=='.')parts.push(p)}path=parts.join('/');
  const sx=xml(await zipText(path)),[maxr,maxc]=limits[name],arr=Array.from({length:maxr},()=>Array(maxc).fill(null));
  for(let c of tags(sx,'c')){
   let match=(c.getAttribute('r')||'').match(/^([A-Z]+)(\d+)$/);if(!match)continue;
   let r=Number(match[2]),col=colIndex(match[1]);if(r>maxr||col>maxc||r<1||col<1)continue;
   let type=c.getAttribute('t'),v=first(c,'v'),a=null;
   if(type==='s')a=shared[Number(v)]??null;
   else if(type==='inlineStr')a=tags(c,'t').map(t=>t.textContent).join('');
   else if(type==='str'||type==='d')a=v;
   else if(type==='e')a=null;
   else if(v!==null&&v.trim()!=='')a=Number.isFinite(Number(v))?Number(v):null;
   arr[r-1][col-1]=a;
  }
  result[name]=arr;
 }
 return result;
}
$('fileInput').addEventListener('change',async e=>{
 const file=e.target.files[0];e.target.value='';if(!file)return;
 const old=$('upload').textContent;$('upload').disabled=true;$('upload').textContent='Membaca Excel…';
 try{
  let sheets=await readXlsx(file),next=buildData(sheets,file.name);
  // Refuse incomplete operational master data, while leaving individual source blanks visible.
  if(next.monthly.filter(x=>x.y===2026&&x.m===next.month&&x.d===0).some(x=>x.actual===null))throw Error('Aktual bulan berjalan tidak tersedia di sheet 2026.');
  if(next.intervalDate!==next.date||next.fieldDate!==next.date)throw Error('Tanggal sheet YPH atau HI-HR tidak sama dengan Lapor. Perbarui workbook dahulu.');
  if(!remoteSha||!committedSnapshot)throw Error('Ambil database GitHub terlebih dahulu untuk mendapatkan versi dasar.');
  if(next.date<committedSnapshot.date)throw Error('Tanggal laporan lebih lama daripada versi GitHub.');
  if(!validDb(next))throw Error('Data Excel tidak memenuhi struktur database.');
  if(draft&&!confirm('Ganti draft lokal dengan Excel ini? Database GitHub tidak berubah.'))return;
  draft={data:next,baseSha:draft?draft.baseSha:remoteSha};data=next;storeRemote();
  syncFilters();page='sources';render();showToast('Excel dibaca sebagai draft lokal. '+(localSaved?'Simpan ke GitHub untuk membagikan.':'Cache tidak diizinkan browser; jangan tutup aplikasi sebelum simpan.'));
 }catch(err){showToast('Pembaruan ditolak: '+err.message)}finally{$('upload').disabled=false;$('upload').textContent=old}
});
let installEvent;window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installEvent=e;});$('install').onclick=async()=>{if(installEvent){await installEvent.prompt();installEvent=null;}else if(window.matchMedia('(display-mode: standalone)').matches||navigator.standalone){showToast('BUKU BAPAK sudah dibuka sebagai aplikasi.')}else{$('installDialog').showModal()}};$('installClose').onclick=()=>$('installDialog').close();
if('serviceWorker'in navigator&&location.protocol.startsWith('http')&&document.querySelector('link[rel="manifest"]'))navigator.serviceWorker.register('./sw.js').catch(()=>{});
render();if(!cfg.private||sessionToken)pullRemote(false);
