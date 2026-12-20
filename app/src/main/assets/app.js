
const SUPABASE_URL='https://cflewfbktabazxcpeuha.supabase.co';
const SUPABASE_KEY='sb_publishable_hJFq9l--bB9k6CuX2GJ2Ug_mYKeNmKC';
async function sendResultToCloud(record){
 const r=await fetch(SUPABASE_URL+'/rest/v1/tka_results',{method:'POST',headers:{'apikey':SUPABASE_KEY,'Content-Type':'application/json','Prefer':'return=minimal'},body:JSON.stringify(record)});
 if(!r.ok)throw new Error('HTTP '+r.status+' '+(await r.text()).slice(0,160));
}

const bank={
BI:[
{q:"Gagasan utama sebuah paragraf biasanya berisi ...",o:["inti pembahasan paragraf","contoh tambahan","kalimat penutup saja","judul buku"],a:0},
{q:"Kata baku yang tepat adalah ...",o:["apotik","aktivitas","ijin","resiko"],a:1},
{q:"Kalimat yang menggunakan tanda baca tepat adalah ...",o:["Ibu membeli beras, gula, dan minyak.","Ibu membeli beras gula dan minyak","Ibu membeli, beras gula dan minyak.","Ibu membeli beras gula, dan minyak"],a:0},
{q:"Sinonim kata 'cermat' adalah ...",o:["teliti","malas","cepat","ragu"],a:0},
{q:"Tujuan teks prosedur adalah ...",o:["menceritakan tokoh","menjelaskan langkah melakukan sesuatu","menggambarkan tempat","menghibur pembaca"],a:1},
{q:"Kalimat utama pada paragraf deduktif umumnya terletak di ...",o:["awal paragraf","tengah paragraf","akhir paragraf","luar paragraf"],a:0},
{q:"Antonim kata 'hemat' adalah ...",o:["irit","boros","cermat","sederhana"],a:1},
{q:"Informasi yang sesuai isi bacaan disebut ...",o:["fakta tekstual","khayalan","opini pribadi","sindiran"],a:0},
{q:"Penulisan kata depan yang benar adalah ...",o:["dirumah","di sekolah","keatas","disamping"],a:1},
{q:"Ringkasan yang baik harus ...",o:["lebih panjang dari teks","memuat inti informasi","mengubah semua fakta","menambah cerita baru"],a:1}
],
MTK:[
{q:"Hasil dari 3/4 + 1/2 adalah ...",o:["1 1/4","1","3/8","2"],a:0},
{q:"FPB dari 24 dan 36 adalah ...",o:["6","8","12","18"],a:2},
{q:"KPK dari 6 dan 8 adalah ...",o:["12","18","24","48"],a:2},
{q:"Luas persegi panjang dengan panjang 12 cm dan lebar 7 cm adalah ...",o:["19 cm²","38 cm²","84 cm²","96 cm²"],a:2},
{q:"Volume kubus dengan rusuk 5 cm adalah ...",o:["25 cm³","75 cm³","100 cm³","125 cm³"],a:3},
{q:"25% dari 240 adalah ...",o:["40","50","60","80"],a:2},
{q:"Rata-rata dari 6, 8, dan 10 adalah ...",o:["7","8","9","10"],a:1},
{q:"2,5 kilometer sama dengan ... meter.",o:["25","250","2.500","25.000"],a:2},
{q:"Keliling persegi dengan sisi 9 cm adalah ...",o:["18 cm","27 cm","36 cm","81 cm"],a:2},
{q:"Besar sudut siku-siku adalah ...",o:["45°","90°","120°","180°"],a:1}
]};
let subject='',questions=[],answers=[],idx=0,remaining=4500,tick;
const $=id=>document.getElementById(id);
function readHistory(){try{return JSON.parse(localStorage.getItem('tkaHistory')||'[]')}catch(e){return []}}
function saveName(){$('nama').dataset.saved=$('nama').value;localStorage.setItem('tkaName',$('nama').value)}
function init(){ $('nama').value=localStorage.getItem('tkaName')||'';updateStats();$('home').classList.remove('hidden')}
function updateStats(){const h=readHistory();$('totalTry').textContent=h.length;$('bestScore').textContent=h.length?Math.max(...h.map(x=>x.score)):0}
function hideSections(){['home','roleInfo','studentHome','teacherHome','parentHome','history','guide','quiz','result'].forEach(id=>$(id).classList.add('hidden'))}
let authToken='',authRole='',authUser=null;
async function api(path,options={}){const headers={'apikey':SUPABASE_KEY,'Content-Type':'application/json',...(authToken?{Authorization:'Bearer '+authToken}:{}),...(options.headers||{})};const r=await fetch(SUPABASE_URL+path,{...options,headers});const body=await r.text();let data;try{data=body?JSON.parse(body):null}catch{data=body}if(!r.ok)throw Error(data?.message||data?.msg||'HTTP '+r.status);return data}
function openRole(role){hideSections();if(role==='murid'){$('studentHome').classList.remove('hidden');updateStats();return}authRole=role==='guru'?'teacher':'parent';$('roleInfo').classList.remove('hidden');$('roleInfoIcon').textContent=authRole==='teacher'?'👩‍🏫':'👨‍👩‍👧';$('roleInfoTitle').textContent=authRole==='teacher'?'Masuk Guru':'Masuk Orang Tua';$('roleInfoText').textContent='Gunakan akun yang telah didaftarkan oleh admin sekolah.';$('roleNote').innerHTML='<label>Email akun</label><input id="roleEmail" type="email" autocomplete="username" placeholder="Email"><label>Kata sandi</label><input id="rolePassword" type="password" autocomplete="current-password" placeholder="Kata sandi"><button onclick="loginRole()">Masuk</button><p id="roleMsg" class="muted"></p>'}
async function loginRole(){const msg=$('roleMsg');msg.textContent='Memeriksa akun...';try{const data=await api('/auth/v1/token?grant_type=password',{method:'POST',body:JSON.stringify({email:$('roleEmail').value.trim(),password:$('rolePassword').value})});const role=data.user?.app_metadata?.role;if(!['teacher','admin','parent'].includes(role)||(authRole==='teacher'&&!['teacher','admin'].includes(role))||(authRole==='parent'&&role!=='parent'))throw Error('Peran akun tidak sesuai.');authToken=data.access_token;authUser=data.user;hideSections();if(authRole==='teacher'){$('teacherHome').classList.remove('hidden');await loadTeacher()}else{$('parentHome').classList.remove('hidden');await loadParent()}}catch(e){msg.textContent=e.message}}
async function loadTeacher(){const d=$('teacherDetail');d.innerHTML='<p class="muted">Memuat data...</p>';try{const [results,students]=await Promise.all([api('/rest/v1/tka_results?select=*&order=completed_at.desc&limit=500'),api('/rest/v1/tka_students?select=*&order=student_name.asc')]);const avg=results.length?Math.round(results.reduce((a,x)=>a+Number(x.score),0)/results.length):0;$('teacherHome').querySelector('.dash-stats').innerHTML='<div class="dash-stat"><b>'+students.length+'</b><small>Total Murid</small></div><div class="dash-stat"><b>'+results.length+'</b><small>Ujian Selesai</small></div><div class="dash-stat"><b>'+avg+'</b><small>Rata-rata Nilai</small></div>';d.dataset.results=JSON.stringify(results);d.dataset.students=JSON.stringify(students);teacherTab('dashboard')}catch(e){d.innerHTML='<p class="muted">Gagal memuat data: '+escapeHtml(e.message)+'</p>'}}
function teacherTab(tab){const d=$('teacherDetail');let results=[],students=[];try{results=JSON.parse(d.dataset.results||'[]');students=JSON.parse(d.dataset.students||'[]')}catch{}if(tab==='murid'){d.innerHTML='<h3>Data Murid & Pemasangan Orang Tua</h3><label>Nama anak</label><input id="newStudentName" placeholder="Nama lengkap murid"><label>Kelas</label><input id="newStudentClass" placeholder="Contoh: 6A"><label>Email akun orang tua</label><input id="newParentEmail" type="email" placeholder="Email orang tua"><button onclick="addStudent()">Simpan pemasangan</button><div id="studentRows">'+(students.map(x=>'<p>'+escapeHtml(x.student_name)+' · '+escapeHtml(x.class_name)+'<br><small>'+escapeHtml(x.parent_email)+'</small></p>').join('')||'<p>Belum ada murid terdaftar.</p>')+'</div>';return}if(tab==='ujian'){d.innerHTML='<h3>Hasil Ujian Terbaru</h3>'+(results.map(x=>'<p>'+escapeHtml(x.student_name)+' · '+escapeHtml(x.subject)+' · <b>'+x.score+'</b></p>').join('')||'<p>Belum ada hasil latihan.</p>');return}if(tab==='laporan'){d.innerHTML='<h3>Laporan Nilai</h3>'+['Bahasa Indonesia','Matematika'].map(sub=>{const a=results.filter(x=>x.subject===sub);return '<p>'+sub+' · '+a.length+' latihan · rata-rata <b>'+(a.length?Math.round(a.reduce((n,x)=>n+Number(x.score),0)/a.length):0)+'</b></p>'}).join('');return}d.innerHTML='<h3>Ringkasan Dashboard</h3><p>Data murid terdaftar: <b>'+students.length+'</b></p><p>Hasil latihan tersimpan: <b>'+results.length+'</b></p><p>Nilai rata-rata: <b>'+(results.length?Math.round(results.reduce((a,x)=>a+Number(x.score),0)/results.length):0)+'</b></p>'}
async function addStudent(){try{await api('/rest/v1/tka_students',{method:'POST',headers:{Prefer:'return=minimal'},body:JSON.stringify({student_name:$('newStudentName').value.trim(),class_name:$('newStudentClass').value.trim()||'Kelas 6',parent_email:$('newParentEmail').value.trim().toLowerCase()})});alert('Murid berhasil dipasangkan ke akun orang tua.');await loadTeacher();teacherTab('murid')}catch(e){alert('Gagal menyimpan: '+e.message)}}
async function loadParent(){const d=$('parentHome');d.querySelector('.parent-hero p').textContent='Akun: '+(authUser.email||'Orang tua');try{const students=await api('/rest/v1/tka_students?select=*&order=student_name.asc');const ids=students.map(x=>x.id);let results=[];if(ids.length)results=await api('/rest/v1/tka_results?select=*&student_id=in.('+ids.join(',')+')&order=completed_at.desc&limit=500');d.querySelectorAll('.parent-tab-detail').forEach(x=>x.remove());const panel=document.createElement('div');panel.className='panel-card parent-tab-detail';panel.innerHTML='<h3>Anak yang terhubung</h3>'+(students.map(x=>'<p><b>'+escapeHtml(x.student_name)+'</b> · '+escapeHtml(x.class_name)+'</p>').join('')||'<p>Belum ada anak yang dipasangkan. Hubungi admin/guru.</p>')+'<h3>Hasil latihan</h3>'+(results.map(x=>'<p>'+escapeHtml(x.subject)+' · '+escapeHtml(x.student_name)+' · <b>'+x.score+'</b></p>').join('')||'<p>Belum ada hasil latihan.</p>');d.insertBefore(panel,d.querySelector('.secondary'))}catch(e){const p=document.createElement('p');p.className='muted';p.textContent='Gagal memuat data anak: '+e.message;d.appendChild(p)}}
function logoutRole(){authToken='';authUser=null;authRole='';backToRoles()}

function studentNav(tab){
 if(tab==='riwayat'){showHistory();return}
 if(tab==='ujian'){backHome();document.querySelector('.section-head')?.scrollIntoView({behavior:'smooth'});return}
 if(tab==='profil'){alert('Profil peserta: '+($('nama').value||'Belum diisi'));return}
 backHome();
}

function backToRoles(){hideSections();$('home').classList.remove('hidden')}
function backHome(){hideSections();$('studentHome').classList.remove('hidden');updateStats()}
function showHistory(){hideSections();$('history').classList.remove('hidden');const h=readHistory();$('historyList').innerHTML=h.length?h.slice().reverse().map(x=>'<p><b>'+escapeHtml(x.name)+'</b> · '+x.subject+' · Nilai '+x.score+' · '+x.date+'</p>').join(''):'Belum ada latihan yang diselesaikan.'}
function showGuide(){hideSections();$('guide').classList.remove('hidden')}
function escapeHtml(s){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
async function start(s){if(!$('nama').value.trim()){alert('Isi nama peserta terlebih dahulu.');$('nama').focus();return}
saveName();const btns=document.querySelectorAll('.subject-card');btns.forEach(b=>b.disabled=true);
try{
const url='https://raw.githubusercontent.com/hafizdfadli22-ctrl/TKA-SD-Kelas-6/main/app/src/main/assets/questions.json?v='+Date.now();
const response=await fetch(url,{cache:'no-store'});
if(!response.ok)throw new Error('Server soal tidak merespons ('+response.status+').');
const onlineBank=await response.json();
if(!onlineBank[s]||!Array.isArray(onlineBank[s])||onlineBank[s].length<(s==='BI'?30:25))throw new Error('Bank soal online belum lengkap.');
subject=s;questions=[...onlineBank[s]].sort(()=>Math.random()-.5).slice(0,s==='BI'?30:25);
answers=Array(questions.length).fill(-1);idx=0;remaining=4500;
hideSections();$('quiz').classList.remove('hidden');$('subject').textContent=s==='BI'?'Bahasa Indonesia':'Matematika';$('timer').textContent='75:00';render();
clearInterval(tick);tick=setInterval(()=>{remaining--;$('timer').textContent=Math.floor(remaining/60)+':'+String(remaining%60).padStart(2,'0');if(remaining<=0)finish()},1000);
}catch(e){alert('Gagal mengambil soal online. Periksa koneksi internet lalu coba lagi.\\n'+e.message)}
finally{btns.forEach(b=>b.disabled=false)}
}
function render(){let q=questions[idx];$('progress').textContent=`Soal ${idx+1} dari ${questions.length}`;$('question').textContent=q.q;let media=$('questionMedia');if(media){media.innerHTML='';const src=q.imageUrl||q.image||q.img;if(src){const figure=document.createElement('figure');figure.className='question-figure';const img=document.createElement('img');img.src=src;img.alt=q.imageAlt||'Gambar pendukung soal';img.loading='eager';img.onerror=()=>{figure.innerHTML='<p class="muted">Gambar soal tidak dapat dimuat. Periksa koneksi internet.</p>';};figure.appendChild(img);media.appendChild(figure);}}let box=$('options');box.innerHTML='';
q.o.forEach((v,i)=>{let b=document.createElement('button');b.className='option'+(answers[idx]===i?' selected':'');b.textContent=String.fromCharCode(65+i)+'. '+v;b.onclick=()=>{answers[idx]=i;render()};box.appendChild(b)})}
function next(){if(idx<questions.length-1){idx++;render()}else if(confirm('Selesaikan latihan sekarang?'))finish()}
function prev(){if(idx>0){idx--;render()}}
async function finish(){clearInterval(tick);let correct=answers.filter((v,i)=>v===questions[i].a).length;let score=Math.round(correct/questions.length*100);let h=readHistory();const record={student_name:$('nama').value.trim(),subject:subject==='BI'?'Bahasa Indonesia':'Matematika',score:score,correct_answers:correct,total_questions:questions.length};h.push({name:$('nama').value,subject:record.subject,score:score,date:new Date().toLocaleString('id-ID')});localStorage.setItem('tkaHistory',JSON.stringify(h));
hideSections();$('result').classList.remove('hidden');$('score').textContent=`${correct} dari ${questions.length} benar`;$('detail').textContent=`Peserta: ${$('nama').value} · Nilai: ${score} · Mapel: ${record.subject}`;
const sync=document.createElement('p');sync.className='muted';sync.textContent='Mengirim hasil ke pemantauan online...';$('detail').after(sync);
try{await sendResultToCloud(record);sync.textContent='✓ Hasil berhasil tersimpan online dan dapat dipantau guru/orang tua.';sync.style.color='#15803d';}
catch(e){sync.textContent='! Hasil tersimpan di perangkat, tetapi gagal dikirim online. Periksa koneksi dan konfigurasi Supabase. '+e.message;sync.style.color='#b45309';}}
init();

function showParentTab(tab){const panel=$('parentHome').querySelector('.parent-tab-detail');if(panel)panel.scrollIntoView({behavior:'smooth'})}


// Student PIN login and linked cloud identity (incremental update)
let studentSession=null;
function openRole(role){
 if(role==='murid'){
  hideSections();$('studentHome').classList.remove('hidden');
  const w=$('studentHome').querySelector('.welcome');
  w.innerHTML='<div class="eyebrow">LOGIN PESERTA</div><h2>Masuk sebagai Murid</h2><label>Nama lengkap</label><input id="studentLoginName" autocomplete="name" placeholder="Nama sesuai data guru"><label>PIN 6 angka</label><input id="studentLoginPin" type="password" inputmode="numeric" maxlength="6" placeholder="Masukkan PIN dari guru"><button onclick="loginStudent()">Masuk dan mulai belajar</button><p id="studentLoginMsg" class="muted"></p><p class="muted">PIN diberikan oleh guru. Jika lupa, hubungi guru.</p>';
  ['stats','section-head','subjects','menu-card'].forEach(c=>$('studentHome').querySelector('.'+c).classList.add('hidden'));return;
 }
 authRole=role==='guru'?'teacher':'parent';hideSections();$('roleInfo').classList.remove('hidden');
 $('roleInfoIcon').textContent=authRole==='teacher'?'🛡️':'👨‍👩‍👧';
 $('roleInfoTitle').textContent=authRole==='teacher'?'Admin / Guru':'Orang Tua';
 if(authRole==='teacher'){
  $('roleInfoText').textContent='Masuk Admin utama menggunakan kata sandi.';
  $('roleNote').innerHTML='<label>Kata sandi Admin</label><input id="adminPassword" type="password" autocomplete="current-password" placeholder="Masukkan kata sandi Admin"><button onclick="loginAdmin()">Masuk sebagai Admin</button><p id="roleMsg" class="muted"></p>';return;
 }
 $('roleInfoText').textContent='Masuk atau daftar akun Orang Tua.';renderRoleAuth('login');
}
function loginAdmin(){
 const msg=$('roleMsg'),password=$('adminPassword')?.value||'';
 if(password!=='admin123'){msg.textContent='Kata sandi Admin salah.';return}
 authRole='teacher';authToken='';authUser={id:'local-admin',email:null,user_metadata:{full_name:'Admin utama'},app_metadata:{role:'admin'}};
 hideSections();$('teacherHome').classList.remove('hidden');
 $('teacherHome').querySelector('.dash-hero h2').textContent='Halo, Admin utama 👋';
 $('teacherDetail').innerHTML='<p class="muted">Login Admin berhasil. Akses data online belum diaktifkan untuk login tanpa email. Backend Admin yang aman masih perlu disiapkan agar data murid dan nilai dapat diakses tanpa membuka kunci database di APK.</p>';
}

function renderRoleAuth(mode){
 const teacher=authRole==='teacher';
 $('roleNote').innerHTML='<div class="row" style="margin-bottom:12px"><button class="'+(mode==='login'?'':'secondary')+'" onclick="renderRoleAuth(\'login\')">Masuk</button><button class="'+(mode==='register'?'':'secondary')+'" onclick="renderRoleAuth(\'register\')">Daftar akun</button></div><label>Email</label><input id="roleEmail" type="email" autocomplete="email" placeholder="Alamat email">'+(mode==='register'?'<label>Nama lengkap</label><input id="roleFullName" autocomplete="name" placeholder="Nama lengkap">':'')+'<label>Kata sandi</label><input id="rolePassword" type="password" autocomplete="'+(mode==='register'?'new-password':'current-password')+'" placeholder="Minimal 8 karakter">'+(mode==='register'?'<button onclick="registerRole()">Buat akun '+(teacher?'Guru / Admin':'Orang Tua')+'</button>':'<button onclick="loginRole()">Masuk</button>')+'<p id="roleMsg" class="muted"></p>'+(mode==='register'&&teacher?'<p class="muted">Catatan: pendaftaran Guru/Admin terbuka. Setiap akun yang mendaftar memiliki hak akses Guru/Admin.</p>':'');
}
async function registerRole(){
 const email=$('roleEmail').value.trim().toLowerCase(),password=$('rolePassword').value,name=$('roleFullName').value.trim(),msg=$('roleMsg');
 if(!email||!password||password.length<8||(authRole==='teacher'&&!name)){msg.textContent='Lengkapi data. Kata sandi minimal 8 karakter.';return}
 msg.textContent='Membuat akun...';
 try{
  const data=await api('/auth/v1/signup',{method:'POST',body:JSON.stringify({email,password,data:{full_name:name,requested_role:authRole}})});
  if(data?.session){msg.textContent='Akun berhasil dibuat. Membuka dashboard...';await loginRole();return}
  msg.textContent='Pendaftaran berhasil. Periksa email untuk verifikasi, lalu kembali ke menu Masuk.';
 }catch(e){msg.textContent='Gagal mendaftar: '+e.message}
}
async function loginStudent(){
 const msg=$('studentLoginMsg');const name=$('studentLoginName').value.trim();const pin=$('studentLoginPin').value.trim();
 if(!name||!/^\d{6}$/.test(pin)){msg.textContent='Isi nama dan PIN 6 angka yang benar.';return}
 msg.textContent='Memeriksa akun...';
 try{
  const rows=await fetch(SUPABASE_URL+'/rest/v1/rpc/tka_student_login',{method:'POST',headers:{apikey:SUPABASE_KEY,'Content-Type':'application/json'},body:JSON.stringify({p_student_name:name,p_pin:pin})}).then(async r=>{const t=await r.text();if(!r.ok)throw Error(t||'Gagal login');return JSON.parse(t)});
  if(!rows||!rows.length)throw Error('Nama atau PIN salah, atau PIN belum dibuat guru.');
  studentSession=rows[0];$('nama').value=studentSession.student_name;localStorage.setItem('tkaName',studentSession.student_name);
  const w=$('studentHome').querySelector('.welcome');w.innerHTML='<div class="eyebrow">DASHBOARD SISWA</div><h2>Halo, '+escapeHtml(studentSession.student_name)+' 👋</h2><p>Kelas '+escapeHtml(studentSession.class_name||'6')+' · Siap berlatih?</p><button class="secondary" onclick="logoutStudent()">Keluar akun</button>';
  ['stats','section-head','subjects','menu-card'].forEach(c=>$('studentHome').querySelector('.'+c).classList.remove('hidden'));
  updateStats();
 }catch(e){msg.textContent=e.message}
}
function logoutStudent(){studentSession=null;openRole('murid')}
function start(s){
 if(!studentSession){alert('Silakan masuk menggunakan nama dan PIN murid terlebih dahulu.');openRole('murid');return}
 const name=$('nama');if(!name.value.trim())name.value=studentSession.student_name;
 const oldStart=window.__tkaStartLegacy;
 if(oldStart)return;
 window.__tkaStartLegacy=true;
 const btns=document.querySelectorAll('.subject-card');btns.forEach(b=>b.disabled=true);
 (async()=>{try{
  const response=await fetch('https://raw.githubusercontent.com/hafizdfadli22-ctrl/TKA-SD-Kelas-6/main/app/src/main/assets/questions.json?v='+Date.now(),{cache:'no-store'});
  if(!response.ok)throw Error('Server soal tidak merespons ('+response.status+').');
  const onlineBank=await response.json();
  if(!onlineBank[s]||!Array.isArray(onlineBank[s])||onlineBank[s].length<(s==='BI'?30:25))throw Error('Bank soal online belum lengkap.');
  subject=s;questions=[...onlineBank[s]].sort(()=>Math.random()-.5).slice(0,s==='BI'?30:25);
  answers=Array(questions.length).fill(-1);idx=0;remaining=4500;hideSections();$('quiz').classList.remove('hidden');$('subject').textContent=s==='BI'?'Bahasa Indonesia':'Matematika';$('timer').textContent='75:00';render();
  clearInterval(tick);tick=setInterval(()=>{remaining--;$('timer').textContent=Math.floor(remaining/60)+':'+String(remaining%60).padStart(2,'0');if(remaining<=0)finish()},1000);
 }catch(e){alert('Gagal mengambil soal online. '+e.message)}finally{btns.forEach(b=>b.disabled=false);window.__tkaStartLegacy=false}})();
}
async function addStudent(){
 const name=$('newStudentName').value.trim(),pin=$('newStudentPin').value.trim();
 if(!name||!/^\d{6}$/.test(pin)){alert('Nama murid dan PIN 6 angka wajib diisi.');return}
 try{
  const rows=await api('/rest/v1/tka_students',{method:'POST',headers:{Prefer:'return=representation'},body:JSON.stringify({student_name:name,class_name:$('newStudentClass').value.trim()||'Kelas 6',parent_email:$('newParentEmail').value.trim().toLowerCase()})});
  const student=Array.isArray(rows)?rows[0]:rows;
  if(!student?.id)throw Error('Data murid tersimpan tetapi ID tidak diterima.');
  await api('/rest/v1/rpc/tka_set_student_pin',{method:'POST',body:JSON.stringify({p_student_id:student.id,p_pin:pin})});
  alert('Murid berhasil dibuat dan PIN disimpan. Berikan PIN ini kepada murid.');
  await loadTeacher();teacherTab('murid');
 }catch(e){alert('Gagal menyimpan murid/PIN: '+e.message)}
}
function teacherTab(tab){
 const d=$('teacherDetail');let results=[],students=[];
 try{results=JSON.parse(d.dataset.results||'[]');students=JSON.parse(d.dataset.students||'[]')}catch{}
 if(tab==='murid'){
  d.innerHTML='<h3>Tambah Murid & Akun PIN</h3><label>Nama lengkap murid</label><input id="newStudentName" placeholder="Nama lengkap"><label>Kelas</label><input id="newStudentClass" placeholder="Contoh: 6A"><label>PIN murid (6 angka)</label><input id="newStudentPin" type="password" inputmode="numeric" maxlength="6" placeholder="Contoh: 123456"><label>Email akun orang tua</label><input id="newParentEmail" type="email" placeholder="Email orang tua"><button onclick="addStudent()">Simpan murid</button><h3>Daftar Murid</h3>'+(students.map(x=>'<p>'+escapeHtml(x.student_name)+' · '+escapeHtml(x.class_name)+'<br><small>'+escapeHtml(x.parent_email||'Belum ada email orang tua')+'</small></p>').join('')||'<p>Belum ada murid terdaftar.</p>');return
 }
 if(tab==='ujian'){d.innerHTML='<h3>Hasil Ujian Terbaru</h3>'+(results.map(x=>'<p>'+escapeHtml(x.student_name)+' · '+escapeHtml(x.subject)+' · <b>'+x.score+'</b></p>').join('')||'<p>Belum ada hasil latihan.</p>');return}
 if(tab==='laporan'){d.innerHTML='<h3>Laporan Nilai</h3>'+['Bahasa Indonesia','Matematika'].map(sub=>{const a=results.filter(x=>x.subject===sub);return '<p>'+sub+' · '+a.length+' latihan · rata-rata <b>'+(a.length?Math.round(a.reduce((n,x)=>n+Number(x.score),0)/a.length):0)+'</b></p>'}).join('');return}
 d.innerHTML='<h3>Ringkasan Dashboard</h3><p>Data murid terdaftar: <b>'+students.length+'</b></p><p>Hasil latihan tersimpan: <b>'+results.length+'</b></p><p>Nilai rata-rata: <b>'+(results.length?Math.round(results.reduce((a,x)=>a+Number(x.score),0)/results.length):0)+'</b></p>'
}
const __finishLegacy=finish;
async function finish(){
 clearInterval(tick);let correct=answers.filter((v,i)=>v===questions[i].a).length;let score=Math.round(correct/questions.length*100);
 const record={student_id:studentSession?.student_id,student_name:studentSession?.student_name||$('nama').value.trim(),subject:subject==='BI'?'Bahasa Indonesia':'Matematika',score,correct_answers:correct,total_questions:questions.length};
 let h=readHistory();h.push({name:record.student_name,subject:record.subject,score,date:new Date().toLocaleString('id-ID')});localStorage.setItem('tkaHistory',JSON.stringify(h));
 hideSections();$('result').classList.remove('hidden');$('score').textContent=correct+' dari '+questions.length+' benar';$('detail').textContent='Peserta: '+record.student_name+' · Nilai: '+score+' · Mapel: '+record.subject;
 const sync=document.createElement('p');sync.className='muted';sync.textContent='Mengirim hasil ke pemantauan online...';$('detail').after(sync);
 try{await sendResultToCloud(record);sync.textContent='✓ Hasil berhasil tersimpan online dan dapat dipantau guru/orang tua.';sync.style.color='#15803d'}
 catch(e){sync.textContent='! Gagal mengirim hasil online: '+e.message;sync.style.color='#b45309'}
}


// ===== Simplified TKA portal: one teacher dashboard, student PIN, parent username/password =====
let portalData={students:[],results:[]};
async function portalRpc(name,args){
 const response=await fetch(SUPABASE_URL+'/rest/v1/rpc/'+name,{
  method:'POST',
  headers:{apikey:SUPABASE_KEY,'Content-Type':'application/json'},
  body:JSON.stringify(args)
 });
 const raw=await response.text();let data;try{data=raw?JSON.parse(raw):null}catch{data=raw}
 if(!response.ok)throw new Error(data?.message||data?.details||data?.hint||raw||('HTTP '+response.status));
 return data;
}
function showPortalMessage(id,message){const el=$(id);if(el)el.textContent=message}
function init(){
 hideSections();$('home').classList.remove('hidden');
 $('nama').value=localStorage.getItem('tkaName')||'';
 updateStats();
}
function openRole(role){
 hideSections();
 if(role==='murid'){
  $('studentHome').classList.remove('hidden');
  if(studentSession&&studentSession.token){
   renderStudentDashboard();return;
  }
  const w=$('studentHome').querySelector('.welcome');
  w.innerHTML='<div class="eyebrow">MASUK MURID</div><h2>Mulai latihan TKA 👋</h2><label>Nama lengkap murid</label><input id="studentLoginName" placeholder="Nama sesuai yang didaftarkan guru"><label>PIN 6 angka dari guru</label><input id="studentLoginPin" type="password" inputmode="numeric" maxlength="6" placeholder="Masukkan PIN"><button onclick="loginStudent()">Masuk</button><p id="studentLoginMsg" class="muted"></p><p class="muted">Belum punya PIN? Minta kepada guru.</p>';
  ['stats','section-head','subjects','menu-card'].forEach(c=>{$('studentHome').querySelector('.'+c)?.classList.add('hidden')});
  return;
 }
 authRole=role==='guru'?'teacher':'parent';
 $('roleInfo').classList.remove('hidden');
 $('roleInfoIcon').textContent=authRole==='teacher'?'👩‍🏫':'👨‍👩‍👧';
 $('roleInfoTitle').textContent=authRole==='teacher'?'Masuk Guru / Admin':'Masuk Orang Tua';
 $('roleInfoText').textContent=authRole==='teacher'?'Guru dan Admin menggunakan satu akun pemantauan.':'Masuk menggunakan nama pengguna dan kata sandi yang diberikan guru.';
 $('roleNote').innerHTML='<label>Nama pengguna</label><input id="portalUsername" autocomplete="username" placeholder="'+(authRole==='teacher'?'admin':'Nama pengguna dari guru')+'" '+(authRole==='teacher'?'value="admin"':'')+'><label>Kata sandi</label><input id="portalPassword" type="password" autocomplete="current-password" placeholder="Kata sandi"><button onclick="loginPortal()">Masuk</button><p id="roleMsg" class="muted"></p>'+(authRole==='teacher'?'<p class="muted">Akun awal: admin · Kata sandi awal: admin123</p>':'');
}
async function loginPortal(){
 const username=$('portalUsername').value.trim(),password=$('portalPassword').value;
 showPortalMessage('roleMsg','Memeriksa akun...');
 try{
  const session=await portalRpc('tka_portal_login',{p_username:username,p_password:password,p_pin:null});
  authToken=session.token;authUser=session;localStorage.setItem('tkaPortalToken',authToken);localStorage.setItem('tkaPortalRole',session.role);
  if(session.role==='teacher'){authRole='teacher';hideSections();$('teacherHome').classList.remove('hidden');$('teacherHome').querySelector('.dash-hero h2').textContent='Halo, Guru / Admin 👋';await loadTeacher();}
  else if(session.role==='parent'){authRole='parent';hideSections();$('parentHome').classList.remove('hidden');await loadParent();}
  else throw new Error('Akun bukan Guru atau Orang Tua.');
 }catch(e){showPortalMessage('roleMsg','Tidak bisa masuk: '+e.message);}
}
async function loginStudent(){
 const name=$('studentLoginName')?.value.trim()||'',pin=$('studentLoginPin')?.value.trim()||'';
 if(!name||!/^\d{6}$/.test(pin)){showPortalMessage('studentLoginMsg','Masukkan nama dan PIN 6 angka.');return}
 showPortalMessage('studentLoginMsg','Memeriksa nama dan PIN...');
 try{
  const session=await portalRpc('tka_portal_login',{p_username:name,p_password:null,p_pin:pin});
  if(session.role!=='student')throw new Error('Akun ini bukan akun murid.');
  studentSession={...session};authToken=session.token;localStorage.setItem('tkaName',session.display_name);
  $('nama').value=session.display_name;renderStudentDashboard();
 }catch(e){showPortalMessage('studentLoginMsg','Nama atau PIN tidak cocok. '+e.message)}
}
function renderStudentDashboard(){
 hideSections();$('studentHome').classList.remove('hidden');
 const w=$('studentHome').querySelector('.welcome');
 w.innerHTML='<div class="eyebrow">DASHBOARD MURID</div><h2>Halo, '+escapeHtml(studentSession.display_name)+' 👋</h2><p>Silakan pilih mata pelajaran untuk mulai latihan.</p><div class="muted">Kelas 6 SD/MI · Hasil latihan akan otomatis dikirim ke guru dan orang tua.</div><button class="secondary" style="margin-top:12px" onclick="logoutRole()">Keluar</button>';
 ['stats','section-head','subjects','menu-card'].forEach(c=>{$('studentHome').querySelector('.'+c)?.classList.remove('hidden')});
 updateStats();
}
async function loadTeacher(){
 const d=$('teacherDetail');d.innerHTML='<p class="muted">Memuat laporan...</p>';
 try{
  portalData=await portalRpc('tka_portal_dashboard',{p_token:authToken});
  const students=portalData.students||[],results=portalData.results||[];
  const avg=results.length?Math.round(results.reduce((n,x)=>n+Number(x.score),0)/results.length):0;
  $('teacherHome').querySelector('.dash-stats').innerHTML='<div class="dash-stat"><b>'+students.length+'</b><small>Total Murid</small></div><div class="dash-stat"><b>'+results.length+'</b><small>Latihan Selesai</small></div><div class="dash-stat"><b>'+avg+'</b><small>Rata-rata Nilai</small></div>';
  teacherTab('dashboard');
 }catch(e){d.innerHTML='<p class="muted">Belum bisa memuat laporan: '+escapeHtml(e.message)+'</p>'}
}
function teacherTab(tab){
 const d=$('teacherDetail'),students=portalData.students||[],results=portalData.results||[];
 if(tab==='murid'){
  d.innerHTML='<h3>Tambah Murid</h3><label>Nama lengkap murid</label><input id="newStudentName" placeholder="Nama murid"><label>Kelas</label><input id="newStudentClass" placeholder="Contoh: 6A" value="Kelas 6"><label>PIN murid (6 angka)</label><input id="newStudentPin" type="text" inputmode="numeric" maxlength="6" placeholder="Contoh: 123456"><hr><h3>Akun Orang Tua (opsional)</h3><label>Nama pengguna orang tua</label><input id="newParentUsername" placeholder="Contoh: orangtuabudi"><label>Kata sandi orang tua</label><input id="newParentPassword" type="text" placeholder="Minimal 6 karakter"><label>Nama orang tua</label><input id="newParentName" placeholder="Ayah / Ibu"><button onclick="addStudent()">Simpan Murid</button><p class="muted">Berikan nama dan PIN kepada murid. Berikan nama pengguna dan kata sandi kepada orang tua.</p><h3>Daftar Murid ('+students.length+')</h3>'+(students.map(s=>'<p><b>'+escapeHtml(s.student_name)+'</b><span> · '+escapeHtml(s.class_name||'Kelas 6')+'</span></p>').join('')||'<p>Belum ada murid.</p>');
  return;
 }
 if(tab==='ujian'){
  d.innerHTML='<h3>Hasil Latihan Terbaru</h3>'+(results.map(r=>'<p><b>'+escapeHtml(r.student_name)+'</b> · '+escapeHtml(r.subject)+' · Nilai <b>'+r.score+'</b><br><small>'+Number(r.correct_answers||0)+' benar dari '+Number(r.total_questions||0)+' soal · '+new Date(r.completed_at).toLocaleString('id-ID')+'</small></p>').join('')||'<p>Belum ada hasil latihan.</p>');
  return;
 }
 if(tab==='laporan'){
  d.innerHTML='<h3>Laporan Perkembangan</h3>'+students.map(s=>{const rr=results.filter(r=>r.student_id===s.id);const avg=rr.length?Math.round(rr.reduce((n,r)=>n+Number(r.score),0)/rr.length):0;return '<div class="panel-card"><b>'+escapeHtml(s.student_name)+'</b><p>'+escapeHtml(s.class_name||'Kelas 6')+' · '+rr.length+' latihan</p><p>Rata-rata nilai: <b>'+avg+'</b></p></div>'}).join('')+(students.length?'':'<p>Belum ada murid terdaftar.</p>');
  return;
 }
 const avg=results.length?Math.round(results.reduce((n,r)=>n+Number(r.score),0)/results.length):0;
 d.innerHTML='<h3>Ringkasan Pemantauan</h3><p>Total murid: <b>'+students.length+'</b></p><p>Latihan selesai: <b>'+results.length+'</b></p><p>Rata-rata nilai: <b>'+avg+'</b></p><p class="muted">Hasil diperbarui dari data online.</p>';
}
async function addStudent(){
 const name=$('newStudentName').value.trim(),pin=$('newStudentPin').value.trim(),parentUsername=$('newParentUsername').value.trim(),parentPassword=$('newParentPassword').value;
 if(!name||!/^\d{6}$/.test(pin)){alert('Nama murid dan PIN 6 angka wajib diisi.');return}
 if(parentUsername&&parentPassword.length<6){alert('Kata sandi orang tua minimal 6 karakter.');return}
 try{
  await portalRpc('tka_portal_create_student',{p_token:authToken,p_student_name:name,p_class_name:$('newStudentClass').value.trim()||'Kelas 6',p_pin:pin,p_parent_username:parentUsername||null,p_parent_password:parentUsername?parentPassword:null,p_parent_name:$('newParentName').value.trim()||null});
  alert('Murid berhasil didaftarkan.'+(parentUsername?' Akun orang tua: '+parentUsername:''));
  await loadTeacher();teacherTab('murid');
 }catch(e){alert('Gagal menyimpan murid: '+e.message)}
}
async function loadParent(){
 const d=$('parentHome');d.querySelector('.parent-hero p').textContent='Laporan belajar anak';
 try{
  portalData=await portalRpc('tka_portal_dashboard',{p_token:authToken});
  const s=(portalData.students||[])[0],results=portalData.results||[];
  d.querySelectorAll('.parent-tab-detail').forEach(x=>x.remove());
  const panel=document.createElement('div');panel.className='panel-card parent-tab-detail';
  if(!s){panel.innerHTML='<p>Belum ada data anak yang terhubung. Hubungi guru.</p>'}
  else{
   const avg=results.length?Math.round(results.reduce((n,r)=>n+Number(r.score),0)/results.length):0;
   panel.innerHTML='<h3>Perkembangan '+escapeHtml(s.student_name)+'</h3><p>Kelas: <b>'+escapeHtml(s.class_name||'Kelas 6')+'</b></p><p>Latihan selesai: <b>'+results.length+'</b></p><p>Rata-rata nilai: <b>'+avg+'</b></p><h3>Riwayat Hasil Latihan</h3>'+(results.map(r=>'<p>'+escapeHtml(r.subject)+' · Nilai <b>'+r.score+'</b><br><small>'+Number(r.correct_answers||0)+' benar dari '+Number(r.total_questions||0)+' soal · '+new Date(r.completed_at).toLocaleString('id-ID')+'</small></p>').join('')||'<p>Anak belum menyelesaikan latihan.</p>');
  }
  d.insertBefore(panel,d.querySelector('.secondary'));
 }catch(e){const p=document.createElement('p');p.className='muted';p.textContent='Tidak dapat memuat laporan: '+e.message;d.appendChild(p)}
}
async function finish(){
 clearInterval(tick);
 const correct=answers.filter((v,i)=>v===questions[i].a).length,score=Math.round(correct/questions.length*100);
 const subjectName=subject==='BI'?'Bahasa Indonesia':'Matematika';
 const h=readHistory();h.push({name:studentSession.display_name,subject:subjectName,score,date:new Date().toLocaleString('id-ID')});localStorage.setItem('tkaHistory',JSON.stringify(h));
 hideSections();$('result').classList.remove('hidden');$('score').textContent=correct+' dari '+questions.length+' benar';$('detail').textContent='Peserta: '+studentSession.display_name+' · Nilai: '+score+' · Mapel: '+subjectName;
 const sync=document.createElement('p');sync.className='muted';sync.textContent='Menyimpan hasil untuk guru dan orang tua...';$('detail').after(sync);
 try{
  await portalRpc('tka_portal_save_result',{p_token:studentSession.token,p_subject:subjectName,p_score:score,p_correct:correct,p_total:questions.length});
  sync.textContent='✓ Nilai berhasil disimpan. Guru dan orang tua dapat melihat laporan ini.';sync.style.color='#15803d';
 }catch(e){sync.textContent='Gagal menyimpan nilai online: '+e.message;sync.style.color='#b45309'}
}
async function logoutRole(){
 const token=authToken||studentSession?.token;
 if(token){try{await portalRpc('tka_portal_logout',{p_token:token})}catch(e){}}
 authToken='';authUser=null;studentSession=null;authRole='';portalData={students:[],results:[]};
 localStorage.removeItem('tkaPortalToken');localStorage.removeItem('tkaPortalRole');
 backToRoles();
}
function logoutStudent(){logoutRole()}
function backHome(){
 if(studentSession){renderStudentDashboard();return}
 hideSections();$('studentHome').classList.remove('hidden');updateStats();
}
function showParentTab(tab){
 const panel=$('parentHome').querySelector('.parent-tab-detail');if(panel)panel.scrollIntoView({behavior:'smooth'});
}


let portalData={students:[],results:[]},authToken='',authRole='',authUser=null,studentSession=null;
async function portalRpc(name,args){
 const r=await fetch(SUPABASE_URL+'/rest/v1/rpc/'+name,{method:'POST',headers:{apikey:SUPABASE_KEY,'Content-Type':'application/json'},body:JSON.stringify(args)});
 const raw=await r.text();let data;try{data=raw?JSON.parse(raw):null}catch{data=raw}
 if(!r.ok)throw new Error(data?.message||data?.details||raw||('HTTP '+r.status));return data;
}
function hideSections(){['home','roleInfo','studentHome','teacherHome','parentHome','history','guide','quiz','result'].forEach(id=>$(id)?.classList.add('hidden'))}
function init(){hideSections();$('home').classList.remove('hidden');$('loginRole').value='admin';$('loginUsername').value='admin';$('loginPassword').value='';$('loginMsg').textContent='';updateStats()}
function loginRoleChanged(){const r=$('loginRole').value;$('loginUsername').placeholder=r==='admin'?'admin':'Nama pengguna dari Admin'}
async function loginPortal(){
 const role=$('loginRole').value,u=$('loginUsername').value.trim(),p=$('loginPassword').value,msg=$('loginMsg');
 if(!u||!p){msg.textContent='Isi nama pengguna dan kata sandi.';return}
 msg.textContent='Memeriksa akun...';
 try{
  const x=await portalRpc('tka_portal_login',{p_username:u,p_password:p,p_pin:null});
  if((role==='admin'&&x.role!=='teacher')||(role==='student'&&x.role!=='student')||(role==='parent'&&x.role!=='parent'))throw Error('Jenis akun tidak sesuai pilihan.');
  authToken=x.token;authRole=x.role;authUser=x;localStorage.setItem('tkaPortalToken',authToken);
  if(x.role==='teacher'){hideSections();$('teacherHome').classList.remove('hidden');await loadTeacher()}
  else if(x.role==='student'){studentSession=x;$('nama').value=x.display_name;renderStudentDashboard()}
  else{hideSections();$('parentHome').classList.remove('hidden');await loadParent()}
 }catch(e){msg.textContent='Login gagal: '+e.message}
}
function renderStudentDashboard(){
 hideSections();$('studentHome').classList.remove('hidden');
 $('studentHome').querySelector('.welcome').innerHTML='<div class="eyebrow">AREA MURID</div><h2>Halo, '+escapeHtml(studentSession.display_name)+' 👋</h2><p>Pilih mata pelajaran untuk mulai latihan.</p><button class="secondary" onclick="logoutRole()">Keluar</button>';
 ['stats','section-head','subjects','menu-card'].forEach(c=>$('studentHome').querySelector('.'+c)?.classList.remove('hidden'));updateStats();
}
async function loadTeacher(){
 try{portalData=await portalRpc('tka_portal_dashboard',{p_token:authToken});const st=portalData.students||[],rs=portalData.results||[],avg=rs.length?Math.round(rs.reduce((n,r)=>n+Number(r.score),0)/rs.length):0;
 $('teacherHome').querySelector('.dash-stats').innerHTML='<div class="dash-stat"><b>'+st.length+'</b><small>Total Murid</small></div><div class="dash-stat"><b>'+rs.length+'</b><small>Latihan Selesai</small></div><div class="dash-stat"><b>'+avg+'</b><small>Rata-rata Nilai</small></div>';teacherTab('dashboard')
 }catch(e){$('teacherDetail').textContent='Gagal memuat data: '+e.message}
}
function teacherTab(tab){
 const d=$('teacherDetail'),st=portalData.students||[],rs=portalData.results||[];
 if(tab==='akun'){
 d.innerHTML='<h3>Tambah Akun</h3><label>Jenis akun</label><select id="newAccountRole" onchange="accountRoleChanged()"><option value="student">Murid</option><option value="parent">Orang Tua</option></select><div id="studentFields"><label>Nama murid</label><input id="newDisplayName" placeholder="Nama lengkap murid"><label>Kelas</label><input id="newClassName" value="Kelas 6"></div><div id="parentFields" class="hidden"><label>Pilih anak</label><select id="linkedStudent">'+st.map(x=>'<option value="'+x.id+'">'+escapeHtml(x.student_name)+'</option>').join('')+'</select><label>Nama orang tua</label><input id="newParentDisplay" placeholder="Nama Ayah/Ibu"></div><label>Nama pengguna</label><input id="newAccountUsername" placeholder="username"><label>Kata sandi</label><input id="newAccountPassword" type="password" placeholder="Minimal 6 karakter"><button onclick="createAccount()">Simpan Akun</button><p id="createAccountMsg" class="muted"></p><h3>Daftar Murid</h3>'+st.map(x=>'<p>'+escapeHtml(x.student_name)+' · '+escapeHtml(x.class_name||'Kelas 6')+'</p>').join('');
 accountRoleChanged();return}
 if(tab==='ujian'){d.innerHTML='<h3>Hasil Latihan</h3>'+rs.map(x=>'<p>'+escapeHtml(x.student_name)+' · '+escapeHtml(x.subject)+' · Nilai '+x.score+'</p>').join('');return}
 if(tab==='laporan'){d.innerHTML='<h3>Laporan Nilai</h3>'+st.map(x=>{const a=rs.filter(r=>r.student_id===x.id),v=a.length?Math.round(a.reduce((n,r)=>n+Number(r.score),0)/a.length):0;return '<p>'+escapeHtml(x.student_name)+' · '+a.length+' latihan · Rata-rata '+v+'</p>'}).join('');return}
 d.innerHTML='<h3>Dashboard Admin</h3><p>Total murid: <b>'+st.length+'</b></p><p>Latihan selesai: <b>'+rs.length+'</b></p><button onclick="teacherTab(\'akun\')">Tambah Akun Murid / Orang Tua</button>'
}
function accountRoleChanged(){const r=$('newAccountRole')?.value;$('studentFields')?.classList.toggle('hidden',r!=='student');$('parentFields')?.classList.toggle('hidden',r!=='parent')}
async function createAccount(){
 const role=$('newAccountRole').value,u=$('newAccountUsername').value.trim(),p=$('newAccountPassword').value,msg=$('createAccountMsg');
 const name=role==='student'?$('newDisplayName').value.trim():$('newParentDisplay').value.trim();
 if(!u||p.length<6||!name){msg.textContent='Lengkapi nama, username, dan kata sandi minimal 6 karakter.';return}
 if(role==='parent'&&!$('linkedStudent').value){msg.textContent='Daftarkan akun murid dahulu.';return}
 msg.textContent='Menyimpan...';
 try{await portalRpc('tka_portal_create_account',{p_token:authToken,p_role:role,p_username:u,p_password:p,p_display_name:name,p_class_name:role==='student'?($('newClassName').value||'Kelas 6'):null,p_student_id:role==='parent'?$('linkedStudent').value:null});msg.textContent='Akun berhasil dibuat. Berikan username dan kata sandi kepada pemilik akun.';await loadTeacher();teacherTab('akun')}catch(e){msg.textContent='Gagal: '+e.message}
}
async function loadParent(){
 const d=$('parentHome');try{portalData=await portalRpc('tka_portal_dashboard',{p_token:authToken});const st=portalData.students||[],rs=portalData.results||[],x=st[0];const panel=document.createElement('div');panel.className='panel-card parent-tab-detail';const avg=rs.length?Math.round(rs.reduce((n,r)=>n+Number(r.score),0)/rs.length):0;
 panel.innerHTML=x?'<h3>Perkembangan '+escapeHtml(x.student_name)+'</h3><p>Kelas: '+escapeHtml(x.class_name||'Kelas 6')+'</p><p>Latihan selesai: '+rs.length+'</p><p>Rata-rata nilai: '+avg+'</p><h3>Riwayat nilai</h3>'+rs.map(r=>'<p>'+escapeHtml(r.subject)+' · Nilai <b>'+r.score+'</b></p>').join(''):'Akun orang tua belum dihubungkan dengan murid.';
 d.querySelectorAll('.parent-tab-detail').forEach(x=>x.remove());d.insertBefore(panel,d.querySelector('.secondary'));
 }catch(e){const p=document.createElement('p');p.textContent='Gagal memuat laporan: '+e.message;d.appendChild(p)}
}
async function finish(){
 clearInterval(tick);const correct=answers.filter((v,i)=>v===questions[i].a).length,score=Math.round(correct/questions.length*100),sub=subject==='BI'?'Bahasa Indonesia':'Matematika';
 const h=readHistory();h.push({name:studentSession.display_name,subject:sub,score,date:new Date().toLocaleString('id-ID')});localStorage.setItem('tkaHistory',JSON.stringify(h));
 hideSections();$('result').classList.remove('hidden');$('score').textContent=correct+' dari '+questions.length+' benar';$('detail').textContent='Peserta: '+studentSession.display_name+' · Nilai: '+score+' · '+sub;
 const p=document.createElement('p');p.className='muted';p.textContent='Menyimpan hasil online...';$('detail').after(p);
 try{await portalRpc('tka_portal_save_result',{p_token:studentSession.token,p_subject:sub,p_score:score,p_correct:correct,p_total:questions.length});p.textContent='Nilai berhasil disimpan online.'}catch(e){p.textContent='Gagal menyimpan online: '+e.message}
}
async function logoutRole(){const t=authToken||studentSession?.token;if(t){try{await portalRpc('tka_portal_logout',{p_token:t})}catch(e){}}authToken='';authRole='';authUser=null;studentSession=null;localStorage.removeItem('tkaPortalToken');init()}
function backToRoles(){init()}
function backHome(){if(studentSession)renderStudentDashboard();else init()}
function showParentTab(){const p=$('parentHome').querySelector('.parent-tab-detail');if(p)p.scrollIntoView({behavior:'smooth'})}
