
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
function openRole(role){
 hideSections();
 if(role==='murid'){$('studentHome').classList.remove('hidden');updateStats();return}
 if(role==='guru'){$('teacherHome').classList.remove('hidden');return}
 $('parentHome').classList.remove('hidden');
}
function teacherTab(tab){
 const d=$('teacherDetail');
 const data={dashboard:'<h3>Ringkasan Dashboard</h3><p>Total murid: 32 · Ujian selesai: 64</p>',murid:'<h3>Data Murid</h3><p>Dika Pratama · Kelas 6A</p><p>Nadia Putri · Kelas 6B</p><p>Budi Santoso · Kelas 6A</p>',ujian:'<h3>Daftar Ujian</h3><p>Bahasa Indonesia · 25 soal</p><p>Matematika · 25 soal</p>',laporan:'<h3>Laporan Nilai</h3><p>Rata-rata Kelas 6A: 88,3</p><p>Rata-rata Kelas 6B: 86,1</p>'};
 d.innerHTML=data[tab]||'';
}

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

function showParentTab(tab){
 const section=$('parentHome');
 const panels={
  beranda:'<h3>Ringkasan Perkembangan</h3><p>Berikut ringkasan hasil belajar anak.</p>',
  anak:'<h3>Profil Anak</h3><p><b>Budi Pratama</b> · Kelas 6A</p><p>Status: Aktif belajar</p>',
  nilai:'<h3>Ringkasan Nilai</h3><p>Bahasa Indonesia <b>92</b> · Sangat Baik</p><p>Matematika <b>88</b> · Baik Sekali</p>'
 };
 let old=section.querySelector('.parent-tab-detail');
 if(!old){old=document.createElement('div');old.className='panel-card parent-tab-detail';section.insertBefore(old,section.querySelector('.secondary'))}
 old.innerHTML=panels[tab]||panels.beranda;
}
