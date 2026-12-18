/* GitHub is the shared, versioned source of truth. No token in files, cache, URL or localStorage. */
const cfg=window.BAPAK_CONFIG;
const remoteKey='buku_bapak_remote_v2:'+cfg.owner+'/'+cfg.repo+'/'+cfg.branch+'/'+cfg.path;
let sessionToken='', remoteSha=null, syncedAt=null, draft=null, busy=false, serverChanged=false, lastSyncError='', lastSyncAttempt=0;
function validDb(x){
 const finite=v=>typeof v==='number'&&Number.isFinite(v),maybe=v=>v===null||finite(v);
 const group=(r,keys)=>r&&keys.every(k=>finite(r[k]));
 const optionalGroup=(r,keys)=>r&&keys.every(k=>maybe(r[k]));
 return !!(x&&x.schema===1&&typeof x.filename==='string'&&/^2026-\d\d-\d\d$/.test(x.date)&&x.month>=1&&x.month<=12&&+x.date.slice(5,7)===x.month&&Number.isInteger(x.hke)&&x.hke>=0&&Number.isInteger(x.totalHke)&&x.totalHke>=x.hke
 &&Array.isArray(x.report)&&x.report.length===4&&[0,1,2,3].every(d=>x.report.filter(r=>r.d===d).length===1)&&x.report.every(r=>group(r.hi,['area','actual','budget','forecast'])&&group(r.mtd,['area','actual','budget','forecast','fullBudget','fullForecast'])&&group(r.ytd,['area','actual','budget','forecast']))
 &&Array.isArray(x.monthly)&&x.monthly.length===240&&new Set(x.monthly.map(r=>[r.y,r.d,r.m].join(':'))).size===240&&x.monthly.every(r=>[2022,2023,2024,2025,2026].includes(r.y)&&[0,1,2,3].includes(r.d)&&Number.isInteger(r.m)&&r.m>=1&&r.m<=12&&optionalGroup(r,['area','actual','budget','cutter','hk','ha']))
 &&Array.isArray(x.fields)&&x.fields.length>0&&new Set(x.fields.map(f=>f.code)).size===x.fields.length&&x.fields.every(f=>[1,2,3].includes(f.d)&&typeof f.code==='string'&&finite(f.tt)&&maybe(f.area)&&maybe(f.yieldM)&&maybe(f.yieldY)&&maybe(f.round)&&maybe(f.restan)&&Array.isArray(f.series)&&f.series.length===12&&f.series.every((a,i)=>a.m===i+1&&optionalGroup(a,['actual','budget'])&&Array.isArray(a.parts)&&a.parts.every(maybe)))
 &&Array.isArray(x.intervals)&&x.intervals.length===4&&[0,1,2,3].every(d=>x.intervals.filter(r=>r.d===d).length===1)&&x.intervals.every(r=>Array.isArray(r.bands)&&r.bands.length===6&&r.bands.every(maybe)&&maybe(r.round)&&maybe(r.roundY))
 &&Array.isArray(x.akp)&&x.akp.length===48&&new Set(x.akp.map(r=>r.d+':'+r.m)).size===48&&x.akp.every(r=>[0,1,2,3].includes(r.d)&&r.m>=1&&r.m<=12&&optionalGroup(r,['jjg','ha','sph','pokok','akp'])));
}
function loadRemoteCache(){
 try{const c=JSON.parse(localStorage.getItem(remoteKey)||'null');if(c&&validDb(c.data)){
  remoteSha=typeof c.sha==='string'?c.sha:null;syncedAt=c.syncedAt??null;data=c.data;committedSnapshot=c.data;localSaved=true;
  if(c.draft&&validDb(c.draft.data)){draft={data:c.draft.data,baseSha:c.draft.baseSha??null};data=draft.data}
 }}catch{}
}
function storeRemote(){
 try{localStorage.setItem(remoteKey,JSON.stringify({data:draft?committedSnapshot:data,sha:remoteSha,syncedAt,draft}));localSaved=true}catch{localSaved=false}
}
function pathUrl(){return 'https://api.github.com/repos/'+encodeURIComponent(cfg.owner)+'/'+encodeURIComponent(cfg.repo)+'/contents/'+cfg.path.split('/').map(encodeURIComponent).join('/')}
function ghHeaders(token){let h={'Accept':'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28'};if(token)h.Authorization='Bearer '+token;return h}
function decode64(s){const b=atob(s.replace(/\s/g,'')),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return new TextDecoder().decode(u)}
function encode64(s){const u=new TextEncoder().encode(s);let result='';for(let i=0;i<u.length;i+=16384)result+=String.fromCharCode(...u.subarray(i,i+16384));return btoa(result)}
function errorMessage(status){return status===401?'Token GitHub salah atau kedaluwarsa.':status===403?'Akses ditolak atau batas permintaan GitHub tercapai.':status===404?'Database tidak ditemukan atau token tidak memiliki akses.':status===409||status===422?'Konflik versi. Ambil versi GitHub sebelum menyimpan kembali.':'GitHub mengembalikan HTTP '+status+'.'}
async function githubRead(token=sessionToken){
 const r=await fetch(pathUrl()+'?ref='+encodeURIComponent(cfg.branch),{headers:ghHeaders(token),cache:'no-store',signal:AbortSignal.timeout(15000)});
 if(!r.ok)throw new Error(errorMessage(r.status));
 const x=await r.json();if(x.type!=='file'||typeof x.content!=='string'||typeof x.sha!=='string')throw Error('Format database GitHub tidak sesuai.');
 const next=JSON.parse(decode64(x.content));if(!validDb(next))throw Error('Isi database GitHub tidak valid.');
 return {data:next,sha:x.sha};
}
let committedSnapshot=null;
async function pullRemote(manual=false){
 if(busy)return;
 if(!navigator.onLine){if(manual)showToast('Offline. Data tersimpan di perangkat tetap dapat digunakan.');net();return}
 if(cfg.private&&!sessionToken){if(manual)openConnect();return}
 if(!manual&&Date.now()-lastSyncAttempt<60000)return;
 lastSyncAttempt=Date.now();busy=true;net();
 const oldDate=data?.date;
 try{const r=await githubRead();
  serverChanged=!!draft&&draft.baseSha!==r.sha;
  remoteSha=r.sha;committedSnapshot=r.data;syncedAt=new Date().toISOString();lastSyncError='';
  if(!draft){data=r.data;if(!oldDate||oldDate!==data.date)syncFilters()}
  storeRemote();render();
  if(manual)showToast(serverChanged?'Versi GitHub berubah. Draft lokal tidak ditimpa.':'Database GitHub berhasil diambil.');
 }catch(e){lastSyncError=e.message;if(manual||!data)showToast('Sinkronisasi gagal: '+e.message);render()}
 finally{busy=false;net()}
}
async function pushDraft(){
 if(!draft){showToast('Tidak ada draft Excel untuk disimpan.');return}
 if(!navigator.onLine){showToast('Offline. Draft tersimpan lokal; sambungkan internet untuk menyimpan ke GitHub.');return}
 if(!sessionToken){openConnect();return}
 if(busy)return;
 if(!confirm('Simpan data laporan '+dateLabel(draft.data.date)+' ke '+cfg.owner+'/'+cfg.repo+'? Semua pengguna akan memperoleh versi ini.'))return;
 busy=true;net();
 try{
  const remote=await githubRead();
  if(!draft.baseSha||remote.sha!==draft.baseSha){
    serverChanged=true;remoteSha=remote.sha;committedSnapshot=remote.data;storeRemote();throw Error('Database GitHub berubah setelah draft dibuat. Unduh draft dahulu, batalkan draft, ambil versi terbaru, lalu upload Excel kembali.');
  }
  if(draft.data.date<remote.data.date)throw Error('Tanggal laporan lebih lama daripada versi GitHub. Simpan ditolak.');
  const body={message:'Update produksi RPE '+draft.data.date,content:encode64(JSON.stringify(draft.data)),sha:draft.baseSha,branch:cfg.branch};
  const headers=ghHeaders(sessionToken);headers['Content-Type']='application/json';
  const res=await fetch(pathUrl(),{method:'PUT',headers,body:JSON.stringify(body),signal:AbortSignal.timeout(20000)});
  if(!res.ok)throw Error(errorMessage(res.status));
  const after=await res.json();
  if(!after?.content?.sha)throw Error('Respons commit belum terverifikasi. Coba ambil database kembali.');
  remoteSha=after.content.sha;data=draft.data;committedSnapshot=data;draft=null;syncedAt=new Date().toISOString();serverChanged=false;lastSyncError='';storeRemote();render();showToast('Database berhasil disimpan ke GitHub. Commit '+String(after.commit?.sha||'').slice(0,7));
 }catch(e){lastSyncError=e.message;showToast('Gagal menyimpan: '+e.message);render()}
 finally{busy=false;net()}
}
function openConnect(){
 $('ghRepo').textContent=cfg.owner+'/'+cfg.repo;
 $('ghToken').value='';$('ghDialog').showModal();
}
function connectToken(){
 const entered=$('ghToken').value.trim();$('ghToken').value='';
 if(!entered){showToast('Masukkan token GitHub yang memiliki izin repository.');return}
 sessionToken=entered;$('ghDialog').close();pullRemote(true);
}
function downloadDraft(){
 if(!draft)return;
 const url=URL.createObjectURL(new Blob([JSON.stringify(draft.data)],{type:'application/json'}));
 const a=document.createElement('a');a.href=url;a.download='draft-database-'+draft.data.date+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
function clearOffline(){
 if(busy){showToast('Tunggu sinkronisasi selesai.');return}
 if(!confirm('Hapus salinan data offline dan draft dari perangkat ini? Database di GitHub tidak dihapus.'))return;
 try{localStorage.removeItem(remoteKey)}catch{}
 data=null;committedSnapshot=null;draft=null;remoteSha=null;syncedAt=null;sessionToken='';serverChanged=false;lastSyncError='';localSaved=false;page='dashboard';render();
}
function discardDraft(){
 if(busy){showToast('Tunggu sinkronisasi selesai.');return}
 if(!draft||!confirm('Batalkan draft Excel? Data yang sudah tersimpan di GitHub tidak berubah.'))return;
 draft=null;data=committedSnapshot;serverChanged=false;storeRemote();if(data)syncFilters();render();showToast('Draft lokal dibatalkan.');if(navigator.onLine)pullRemote(false);
}
function connectionPanel(){
 const repo=esc(cfg.owner+'/'+cfg.repo);
 return '<div class="panel full"><div class="panel-head"><div><h2>Database GitHub</h2><div class="sub">'+repo+' / '+esc(cfg.path)+'</div></div><span class="pill '+(draft?'neg':remoteSha?'pos':'muted')+'">'+(draft?'DRAFT LOKAL':remoteSha?'TERSIMPAN':'BELUM TERSAMBUNG')+'</span></div>'+
 '<div class="toolbar"><button class="btn primary" id="syncNow">↻ Ambil data GitHub</button><button class="btn" id="connectGh">'+(sessionToken?'Ganti token sesi':'Hubungkan akun GitHub')+'</button>'+(draft?'<button class="btn primary" id="saveGh">Simpan draft ke GitHub</button><button class="btn" id="downloadDraft">Unduh draft</button><button class="btn" id="discardDraft">Batalkan draft</button>':'')+'<button class="btn" id="clearOffline">Hapus cache perangkat</button></div>'+
 '<p class="footnote">Sinkron terakhir: '+esc(syncedAt?new Date(syncedAt).toLocaleString('id-ID'):'belum pernah')+' · '+(cfg.private?'Database private (token baca untuk akses, token tulis untuk admin).':'Database public (semua orang bisa membaca).')+'</p>'+
 (draft?'<div class="notice" style="margin-top:12px">Data Excel masih draft lokal, belum menjadi database bersama. '+(serverChanged?'Versi GitHub berubah, simpan ditolak hingga konflik diselesaikan.':'Simpan melalui tombol di atas setelah online.')+'</div>':'')+
 (lastSyncError?'<div class="notice" style="margin-top:12px">'+esc(lastSyncError)+'</div>':'')+'</div>';
}
function statusLabel(){
 if(busy)return 'Sinkronisasi…';
 if(draft)return (navigator.onLine?'Online':'Offline')+' · draft lokal';
 if(!navigator.onLine)return remoteSha?'Offline · cache GitHub':'Offline · belum ada data';
 if(lastSyncError)return 'Online · sinkron gagal';
 return remoteSha?'Online · GitHub':'Online · belum tersambung';
}
