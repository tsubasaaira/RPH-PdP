const DBKEY="rphsmart_laptop_v1";
const GEMINI_KEY_STORAGE="rphsmart_gemini_key_v1";
let state=loadState();
let cloudUser=null, cloudReady=false;
let currentPage="dashboard", generated=null, selectedTemplateId="";
const $=s=>document.querySelector(s);
const firebaseConfig = {
  apiKey: "AIzaSyA7PS-Z4YP8TLqBOsgVGdaqtrSb-XzGKb4",
  authDomain: "rph-smart-praktikum.firebaseapp.com",
  projectId: "rph-smart-praktikum",
  storageBucket: "rph-smart-praktikum.firebasestorage.app",
  messagingSenderId: "687990825799",
  appId: "1:687990825799:web:56b2247fb00276f988a262"
};
function blank(){return {templates:[],docs:[],rph:[],cocoRph:[],pbd:{classes:[]},events:[],journals:[],settings:{apiKey:"",model:"gemini-2.0-flash"}}}
function loadState(){
  try{
    const saved={...blank(),...JSON.parse(localStorage.getItem(DBKEY)||"{}")};
    saved.settings={...blank().settings,...(saved.settings||{}),apiKey:localStorage.getItem(GEMINI_KEY_STORAGE)||""};
    return saved;
  }catch{
    const fresh=blank();fresh.settings.apiKey=localStorage.getItem(GEMINI_KEY_STORAGE)||"";return fresh;
  }
}
function save(){
  localStorage.setItem(DBKEY,JSON.stringify(state));
  const key=state.settings?.apiKey||"";
  if(key)localStorage.setItem(GEMINI_KEY_STORAGE,key);else localStorage.removeItem(GEMINI_KEY_STORAGE);
  if(cloudUser&&cloudReady){
    const safe=JSON.parse(JSON.stringify(state));
    if(safe.settings)safe.settings.apiKey="";
    window.firebase.firestore().collection("users").doc(cloudUser.uid).collection("data").doc("modules")
      .set({workspace:safe,updatedAt:window.firebase.firestore.FieldValue.serverTimestamp()})
      .then(()=>toast("Disimpan dalam Firebase."))
      .catch(err=>{console.error(err);toast("Sync Firebase gagal. Salinan laptop masih disimpan.")});
  }else toast("Disimpan dalam laptop.");
}
function toast(t){let x=$("#toast");x.textContent=t;x.classList.add("show");setTimeout(()=>x.classList.remove("show"),2500)}
function esc(s=""){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function id(){return crypto.randomUUID?crypto.randomUUID():String(Date.now()+Math.random())}
function page(p){currentPage=p;document.querySelectorAll(".nav").forEach(b=>b.classList.toggle("active",b.dataset.page===p));render()}

$("#nav").addEventListener("click", e => {
  const b = e.target.closest("[data-page]");
  if (!b) return;
  page(b.dataset.page);
});

$("#backupQuick").onclick=backup;
function render(){let titles={dashboard:"Dashboard",generator:"RPH Generator",templates:"Template & Dokumen",saved:"RPH Tersimpan",pbd:"PBD Rekod Perkembangan Murid",calendar:"Kalendar Praktikum",journal:"Refleksi & Jurnal",settings:"Tetapan & Backup",cocurricular:"RPH Kokurikulum"};$("#pageTitle").textContent=titles[currentPage];({dashboard:dashboard,generator:generator,templates:templates,saved:saved,pbd:pbd,calendar:calendar,journal:journal,settings:settings,cocurricular:cocurricular}[currentPage])()}
function dashboard(){let c=state.pbd.classes.length;$("#content").innerHTML=`<div class="grid stats"><div class="card stat"><small>RPH tersimpan</small><strong>${state.rph.length}</strong></div><div class="card stat"><small>Template sendiri</small><strong>${state.templates.length}</strong></div><div class="card stat"><small>Dokumen rujukan</small><strong>${state.docs.length}</strong></div><div class="card stat"><small>Kelas PBD</small><strong>${c}</strong></div></div><div class="two"><div class="card"><h2>Mulakan RPH baharu</h2><p class="muted">Pilih template sendiri, masukkan maklumat PdP dan jana kandungan dengan Gemini AI.</p><button class="btn" onclick="page('generator')">Bina RPH sekarang</button></div><div class="card"><h2>Aliran kerja</h2><p>① Upload template → ② AI analisis format → ③ Masukkan maklumat PdP → ④ AI jana → ⑤ Edit dan eksport.</p><span class="tag">Data setempat</span><span class="tag">Template dinamik</span><span class="tag">Gemini AI</span></div></div><div class="card"><h2>RPH terkini</h2>${state.rph.slice(-5).reverse().map(r=>`<div class="list-item"><div><b>${esc(r.title)}</b><small>${esc(r.subject)} • ${esc(r.year)} • ${esc(r.date)}</small></div><button class="btn secondary" onclick="openRph('${r.id}')">Buka</button></div>`).join("")||'<div class="empty">Belum ada RPH disimpan.</div>'}</div>`}
function templates(){ $("#content").innerHTML=`<div class="two"><div class="card"><h2>Upload template RPH sendiri</h2><p class="muted">Setiap pengguna boleh menggunakan format berbeza. Upload DOCX atau PDF. AI akan menganalisis susunan, tajuk, jadual dan ruangan.</p><div class="upload"><p>📄 Pilih template (.docx / .pdf / .txt)</p><input id="templateFile" type="file" accept=".docx,.pdf,.txt"></div><div class="field" style="margin-top:12px"><label>Nama template</label><input id="templateName" placeholder="Contoh: Template RPH Praktikum Saya"></div><div class="actions"><button class="btn" onclick="analyseTemplate()">Analisis template dengan AI</button></div><p class="hint">DOCX: teks diekstrak untuk analisis. PDF: teks PDF diekstrak jika PDF mempunyai teks terpilih; PDF imbasan mungkin memerlukan OCR luar. Fail asal disimpan setempat.</p></div><div class="card"><h2>Upload bahan rujukan</h2><p class="muted">DSKP, RPT, modul pedagogi, BBM, PAK21 dan dokumen lain.</p><div class="upload"><input id="docFile" type="file" accept=".docx,.pdf,.txt"></div><div class="form-grid" style="margin-top:12px"><div class="field"><label>Kategori</label><select id="docCategory"><option>DSKP</option><option>RPT</option><option>Bahan pedagogi</option><option>BBM</option><option>Lain-lain</option></select></div><div class="field"><label>Subjek</label><select id="docSubject"><option>Bahasa Melayu</option><option>Pendidikan Seni Visual</option><option>Umum</option></select></div></div><button class="btn secondary" style="margin-top:12px" onclick="addDoc()">Simpan dokumen rujukan</button></div></div><div class="card"><h2>Template saya</h2>${state.templates.map(t=>`<div class="list-item"><div><b>${esc(t.name)}</b><small>${esc(t.fileName)} • ${esc(t.analysis?.summary||"Belum dianalisis")}</small><span class="tag">${esc(t.analysis?.columns||"Struktur belum dikenal pasti")}</span></div><div class="row"><button class="btn secondary" onclick="selectTemplate('${t.id}')">Pilih</button><button class="btn danger" onclick="deleteTemplate('${t.id}')">Padam</button></div></div>`).join("")||'<div class="empty">Belum ada template. Upload template pertama awak di atas.</div>'}</div><div class="card"><h2>Dokumen rujukan</h2>${state.docs.map(d=>`<div class="list-item"><div><b>${esc(d.name)}</b><small>${esc(d.category)} • ${esc(d.subject)}</small></div><button class="btn danger" onclick="deleteDoc('${d.id}')">Padam</button></div>`).join("")||'<div class="empty">Belum ada dokumen rujukan.</div>'}</div>`}
async function readFile(file){let ext=file.name.split(".").pop().toLowerCase();if(ext==="txt")return await file.text();if(ext==="docx"){if(!window.mammoth)throw Error("Pustaka DOCX belum dimuat turun. Pastikan internet aktif.");let a=await file.arrayBuffer();let x=await mammoth.extractRawText({arrayBuffer:a});return x.value}if(ext==="pdf"){let lib=await import("https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.4.168/pdf.min.mjs");lib.GlobalWorkerOptions.workerSrc="https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.4.168/pdf.worker.min.mjs";let pdf=await lib.getDocument({data:await file.arrayBuffer()}).promise;let out=[];for(let i=1;i<=pdf.numPages;i++){let pg=await pdf.getPage(i);let tx=await pg.getTextContent();out.push(tx.items.map(x=>x.str).join(" "))}return out.join("\n")}throw Error("Format belum disokong. Gunakan DOCX, PDF atau TXT.")}
async function analyseTemplate(){try{let f=$("#templateFile").files[0];if(!f)throw Error("Pilih fail template dahulu.");let text=await readFile(f);if(!text.trim())throw Error("Tiada teks dapat dibaca. PDF mungkin imej imbasan. Cuba DOCX atau PDF yang mempunyai teks.");let t={id:id(),name:$("#templateName").value.trim()||f.name,fileName:f.name,text:text.slice(0,30000),analysis:null,created:new Date().toISOString()};state.templates.push(t);save();toast("Template disimpan. Menjalankan analisis AI…");await analyseSavedTemplate(t.id);templates()}catch(e){toast(e.message)}}
async function analyseSavedTemplate(tid){let t=state.templates.find(x=>x.id===tid);if(!t)return;let prompt=`Analisis template RPH berikut. Jangan reka format baharu. Kenal pasti tajuk dokumen, susunan bahagian, medan yang perlu diisi, tajuk jadual, bilangan lajur, struktur langkah PdP, ruangan catatan dan refleksi. Pulangkan JSON sahaja dengan schema {"summary":"...","sections":[{"name":"...","fields":["..."]}],"columns":["..."],"notesFields":["..."],"reflectionFields":["..."],"layoutInstructions":"..."}.\nTEMPLATE:\n${t.text}`;let result=await gemini(prompt);t.analysis=JSON.parse(stripJson(result));save();toast("Analisis template selesai.")}
function selectTemplate(tid){selectedTemplateId=tid;page("generator");}
function deleteTemplate(tid){if(confirm("Padam template ini?")){state.templates=state.templates.filter(t=>t.id!==tid);save();templates()}}
async function addDoc(){try{let f=$("#docFile").files[0];if(!f)throw Error("Pilih dokumen dahulu.");let text=await readFile(f);state.docs.push({id:id(),name:f.name,category:$("#docCategory").value,subject:$("#docSubject").value,text:text.slice(0,25000)});save();templates()}catch(e){toast(e.message)}}
function deleteDoc(did){state.docs=state.docs.filter(d=>d.id!==did);save();templates()}
function generator(){let ts=state.templates;let chosen=selectedTemplateId||ts[0]?.id||"";$("#content").innerHTML=`<div class="card"><div class="section-head"><h2>① Pilih format RPH</h2><button class="btn secondary" onclick="page('templates')">+ Upload template</button></div><div class="field"><label>Template untuk RPH ini</label><select id="genTemplate">${ts.map(t=>`<option value="${t.id}" ${t.id===chosen?"selected":""}>${esc(t.name)}</option>`).join("")}</select></div>${!ts.length?'<p class="hint">Belum ada template. Awak boleh jana draf sementara, tetapi untuk ikut format sendiri, upload template dahulu.</p>':''}</div><div class="card"><h2>② Maklumat pengajaran</h2><div class="form-grid"><div class="field"><label>Tarikh</label><input id="gDate" type="date" value="${new Date().toISOString().slice(0,10)}"></div><div class="field"><label>Mata pelajaran</label><select id="gSubject"><option>Bahasa Melayu</option><option>Pendidikan Seni Visual</option></select></div><div class="field"><label>Tahun / Kelas</label><select id="gYear">${[1,2,3,4,5,6].map(n=>`<option>Tahun ${n}</option>`).join("")}</select></div><div class="field"><label>Masa / Tempoh</label><input id="gDuration" placeholder="Contoh: 60 minit"></div><div class="field full"><label>Tajuk / Tema</label><input id="gTitle" placeholder="Tajuk pengajaran"></div><div class="field"><label>Standard Kandungan (SK)</label><textarea id="gSK" placeholder="Masukkan kod dan pernyataan SK"></textarea></div><div class="field"><label>Standard Pembelajaran (SP)</label><textarea id="gSP" placeholder="Masukkan kod dan pernyataan SP"></textarea></div><div class="field full"><label>Objektif pembelajaran (jika sudah ditetapkan)</label><textarea id="gObjectives" placeholder="Nyatakan objektif atau biarkan AI cadangkan"></textarea></div><div class="field full"><label>Aktiviti PdP yang awak mahu jalankan</label><textarea id="gActivities" placeholder="Ceritakan set induksi, aktiviti langkah demi langkah, aktiviti murid dan penutup. AI akan mengembangkan dan menyusun aktiviti ini." style="min-height:130px"></textarea></div><div class="field full"><label>Catatan / komponen khusus (pilihan)</label><textarea id="gNotes" placeholder="Contoh: mahu guna kad gambar, gallery walk, pembelajaran koperatif. AI boleh cadangkan BBM, KP, KB, teknik, nilai, PAK21, PBD dan KBAT berdasarkan aktiviti."></textarea></div></div><div class="card" style="background:#f7fbfc;border:1px solid #dceaf0;margin-top:16px"><h3>✦ AI Idea Assistant — Bantu saya cari idea aktiviti</h3><p class="muted small">Isi bahagian yang awak belum ada idea. AI akan gunakan tajuk, objektif, aktiviti sedia ada dan tahap murid untuk mencadangkan aktiviti yang saling berkaitan.</p><div class="field"><label>Bahagian yang perlukan idea</label><input id="missingSteps" value="Langkah 2, Penutup" placeholder="Contoh: Langkah 2, Langkah 4, Penutup"></div><div class="field" style="margin-top:10px"><label>Keperluan atau kekangan (pilihan)</label><input id="ideaConstraints" placeholder="Contoh: aktiviti tanpa internet, bahan mudah didapati, 10 minit"></div><div class="actions"><button class="btn secondary" id="ideaBtn" onclick="suggestActivities()">✦ Cadangkan idea untuk bahagian kosong</button><button class="btn" id="fullPlanBtn" onclick="generateFullActivities()">✦ Jana semua aktiviti berdasarkan SK, SP & objektif</button></div><div id="ideaResults"></div></div><div class="actions"><button class="btn" id="generateBtn" onclick="generateRPH()">✦ Generate RPH dengan Gemini</button><button class="btn secondary" onclick="manualDraft()">Bina draf manual</button></div></div><div id="generatedArea"></div>`}
function stripJson(s){return s.replace(/^```(?:json)?/i,"").replace(/```$/,"").trim()}
async function gemini(prompt){
  const apiKey=state.settings?.apiKey||localStorage.getItem(GEMINI_KEY_STORAGE)||"";
  const model=state.settings?.model||"gemini-2.0-flash";
  const res=await fetch("/api/ai",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({prompt,responseMimeType:"application/json",apiKey,model})});
  const data=await res.json().catch(()=>({error:"Respons server tidak sah."}));
  if(!res.ok)throw Error(data.error||`Gemini API error ${res.status}`);
  return data.text||data.candidates?.[0]?.content?.parts?.map(p=>p.text||"").join("")||"";
}
async function suggestActivities(){
  const btn=$("#ideaBtn");const target=$("#ideaResults");
  const missing=$("#missingSteps").value.trim();
  if(!missing){toast("Nyatakan bahagian yang memerlukan idea.");return}
  const input={subject:$("#gSubject").value,year:$("#gYear").value,duration:$("#gDuration").value,title:$("#gTitle").value,SK:$("#gSK").value,SP:$("#gSP").value,objectives:$("#gObjectives").value,existingActivities:$("#gActivities").value,teacherNotes:$("#gNotes").value,missingParts:missing,constraints:$("#ideaConstraints").value};
  if(!input.title){toast("Isi tajuk pengajaran dahulu.");return}
  btn.disabled=true;btn.textContent="AI sedang mencari idea…";target.innerHTML='<p class="hint">Sedang menilai kesinambungan aktiviti dan objektif pembelajaran…</p>';
  try{
    const prompt=`Anda ialah pembantu pedagogi sekolah rendah Malaysia. Guru sudah mempunyai beberapa idea aktiviti tetapi buntu untuk bahagian tertentu. Cadangkan aktiviti yang praktikal, menarik, sesuai umur, selamat, inklusif dan selari dengan objektif serta SP. Jangan ubah atau ulang aktiviti sedia ada. Pastikan setiap cadangan menyambung aliran pembelajaran: daripada aktiviti terdahulu kepada bahagian yang kosong dan seterusnya. Untuk setiap bahagian kosong, berikan DUA pilihan aktiviti yang berbeza. Setiap pilihan mesti ada nama, tempoh cadangan, langkah guru, tindakan murid, bahan/BBM, cara semak pembelajaran/PBD, dan sebab aktiviti sesuai. Jika maklumat SK/SP tidak lengkap, jangan reka kod kurikulum. Pulangkan JSON sahaja dengan schema {"suggestions":[{"part":"Langkah 2","options":[{"name":"...","duration":"...","teacher":"...","students":"...","materials":"...","assessment":"...","why":"..."}]}]}.\nMAKLUMAT KELAS DAN PENGAJARAN:\n${JSON.stringify(input)}`;
    const raw=await gemini(prompt);const data=JSON.parse(stripJson(raw));window.ideaSuggestions=data.suggestions||[];
    target.innerHTML=window.ideaSuggestions.map((group,gi)=>`<div class="card" style="margin-top:12px;background:#fff"><h3>${esc(group.part)}</h3>${(group.options||[]).map((o,oi)=>`<div class="template-card" style="margin:9px 0"><div class="row between"><b>${esc(o.name)}</b><span class="tag">${esc(o.duration)}</span></div><p class="small"><b>Guru:</b> ${esc(o.teacher)}</p><p class="small"><b>Murid:</b> ${esc(o.students)}</p><p class="small"><b>BBM:</b> ${esc(o.materials)}</p><p class="small"><b>PBD:</b> ${esc(o.assessment)}</p><p class="hint">${esc(o.why)}</p><button class="btn secondary" onclick="useIdea(${gi},${oi})">Gunakan cadangan ini</button></div>`).join("")}</div>`).join("")||'<div class="empty">AI belum memberikan cadangan. Cuba ubah arahan.</div>';
  }catch(e){target.innerHTML="";toast(e.message)}
  finally{btn.disabled=false;btn.textContent="✦ Cadangkan idea aktiviti"}
}
async function generateFullActivities(){
  const btn=$("#fullPlanBtn"),target=$("#ideaResults");
  const input={subject:$("#gSubject").value,year:$("#gYear").value,duration:$("#gDuration").value,title:$("#gTitle").value,SK:$("#gSK").value,SP:$("#gSP").value,objectives:$("#gObjectives").value,teacherIdeas:$("#gActivities").value,notes:$("#gNotes").value,constraints:$("#ideaConstraints").value};
  if(!input.title||!input.SK||!input.SP||!input.objectives){toast("Untuk jana semua aktiviti, isi Tajuk, SK, SP dan Objektif dahulu.");return}
  btn.disabled=true;btn.textContent="AI sedang merancang keseluruhan PdP…";target.innerHTML='<p class="hint">AI sedang memadankan aktiviti dengan Standard Kandungan, Standard Pembelajaran dan objektif.</p>';
  try{
    const prompt=`Anda ialah pakar perancangan PdP sekolah rendah Malaysia. Rancang satu urutan aktiviti pengajaran dan pembelajaran yang lengkap, menarik, praktikal, inklusif, selamat dan sesuai dengan umur murid. WAJIB berpandukan SK, SP dan objektif yang diberikan. Setiap aktiviti mesti menyumbang secara jelas kepada sekurang-kurangnya satu objektif dan memberi peluang murid menunjukkan penguasaan SP. Jangan mereka atau mengubah kod/pernyataan SK/SP. Jika idea guru telah diberi, kekalkan niat dan masukkan idea itu pada bahagian yang sesuai; perbaikkan hanya untuk kesinambungan. Jika idea guru tiada, cadangkan keseluruhan aktiviti. Pastikan ada Set Induksi, Langkah 1, Langkah 2, Langkah 3 (tambah langkah jika sesuai) dan Penutup. Agihkan masa supaya jumlahnya munasabah dengan tempoh pengajaran. Untuk setiap langkah, nyatakan isi pelajaran, aktiviti guru, aktiviti murid, BBM, kaedah pentaksiran/evidens PBD dan catatan yang relevan (KP, KB, teknik, nilai, PAK21, KBAT jika sesuai). Elakkan aktiviti berulang dan pastikan aktiviti berkembang daripada pengenalan, penerokaan/penerangan, latihan/aplikasi hingga rumusan. Pulangkan JSON sahaja schema {"activities":[{"part":"Set Induksi","duration":"...","content":"...","teacher":"...","students":"...","materials":"...","assessment":"...","notes":"...","objectiveLink":"..."}],"totalDuration":"...","alignmentSummary":"...","teacherReview":"..."}.\nINPUT:\n${JSON.stringify(input)}`;
    const raw=await gemini(prompt);const data=JSON.parse(stripJson(raw));window.fullActivityPlan=data;
    target.innerHTML=`<div class="card" style="margin-top:12px"><div class="row between"><h3>Cadangan keseluruhan aktiviti PdP</h3><span class="tag">${esc(data.totalDuration||input.duration||"Tempoh dicadangkan")}</span></div><p class="small"><b>Penjajaran SK, SP dan objektif:</b> ${esc(data.alignmentSummary||"Sila semak kesesuaian penjajaran.")}</p>${(data.activities||[]).map((a,i)=>`<div class="template-card" style="margin:10px 0"><div class="row between"><b>${esc(a.part)}</b><span class="tag">${esc(a.duration)}</span></div><p class="small"><b>Isi pelajaran:</b> ${esc(a.content)}</p><p class="small"><b>Aktiviti guru:</b> ${esc(a.teacher)}</p><p class="small"><b>Aktiviti murid:</b> ${esc(a.students)}</p><p class="small"><b>BBM:</b> ${esc(a.materials)}</p><p class="small"><b>PBD / evidens:</b> ${esc(a.assessment)}</p><p class="small"><b>Catatan:</b> ${esc(a.notes)}</p><p class="hint"><b>Kaitan objektif:</b> ${esc(a.objectiveLink)}</p></div>`).join("")}<p class="hint">${esc(data.teacherReview||"Semak dan sesuaikan aktiviti sebelum digunakan.")}</p><button class="btn" onclick="useFullActivityPlan()">Gunakan keseluruhan cadangan dalam aktiviti PdP</button></div>`;
  }catch(e){target.innerHTML="";toast(e.message)}
  finally{btn.disabled=false;btn.textContent="✦ Jana semua aktiviti berdasarkan SK, SP & objektif"}
}
window.fullActivityPlan=null;
function useFullActivityPlan(){
  const plan=window.fullActivityPlan;if(!plan?.activities)return;
  const text=plan.activities.map(a=>`${a.part} (${a.duration})\nIsi pelajaran: ${a.content}\nAktiviti guru: ${a.teacher}\nAktiviti murid: ${a.students}\nBBM: ${a.materials}\nPBD/Evidens: ${a.assessment}\nCatatan: ${a.notes}`).join("\n\n");
  $("#gActivities").value=text;
  toast("Keseluruhan aktiviti dimasukkan. Semak dan edit sebelum jana RPH.");
}
window.ideaSuggestions=[];
function useIdea(gi,oi){
  const o=window.ideaSuggestions?.[gi]?.options?.[oi];if(!o)return;
  const part=window.ideaSuggestions[gi].part;
  const text=`${part}: ${o.name} (${o.duration}). Tindakan guru: ${o.teacher} Tindakan murid: ${o.students} BBM: ${o.materials} Pentaksiran: ${o.assessment}`;
  const area=$("#gActivities");const current=area.value.trim();
  area.value=current?current+"\\n\\n"+text:text;
  toast("Cadangan dimasukkan ke dalam aktiviti PdP. Awak boleh edit sebelum jana RPH.");
}
async function generateRPH(){let b=$("#generateBtn");b.disabled=true;b.textContent="Sedang menjana…";try{let t=state.templates.find(x=>x.id===$("#genTemplate").value);let subject=$("#gSubject").value;let docs=state.docs.filter(d=>d.subject==="Umum"||d.subject===subject).slice(0,8);let input={date:$("#gDate").value,subject,year:$("#gYear").value,duration:$("#gDuration").value,title:$("#gTitle").value,SK:$("#gSK").value,SP:$("#gSP").value,objectives:$("#gObjectives").value,activities:$("#gActivities").value,notes:$("#gNotes").value};if(!input.title||!input.activities)throw Error("Isi sekurang-kurangnya tajuk dan aktiviti PdP.");let templateContext=t?`TEMPLATE DIPILIH: ${t.name}\nTEKS TEMPLATE:\n${t.text}\nANALISIS TEMPLATE:\n${JSON.stringify(t.analysis||{})}`:"Tiada template diberikan. Gunakan struktur RPH yang jelas.";let ref=docs.map(d=>`DOKUMEN ${d.category} ${d.name}:\n${d.text}`).join("\n\n").slice(0,30000);let prompt=`Anda pembantu perancangan pengajaran sekolah rendah Malaysia. Hasilkan kandungan RPH berdasarkan input guru. PENTING: Ikut susunan dan medan template yang diberikan. Jangan tukar nama bahagian, jangan tambah format sendiri jika template menentukan format. Jika template mempunyai jadual PdP, kekalkan bilangan dan nama lajur. Isi catatan berdasarkan aktiviti sebenar; cadangkan BBM, KP, KB, teknik, nilai, PAK21, PBD, KBAT hanya jika relevan. Jangan reka kod SK/SP; jika tidak diberikan, tandakan perlu disemak guru. Bahan rujukan ialah panduan, bukan alasan mencipta fakta. Pulangkan JSON sahaja schema {"title":"...","sections":[{"heading":"...","content":"..."}],"lessonTable":{"headers":["Langkah/Masa","Isi Pelajaran","Aktiviti PdP","Catatan"],"rows":[["...","...","...","..."]]},"reflection":"...","teacherNotes":"..."}.\n${templateContext}\nMAKLUMAT PdP:\n${JSON.stringify(input)}\nDOKUMEN RUJUKAN:\n${ref}`;let out=await gemini(prompt);generated=JSON.parse(stripJson(out));generated.meta=input;generated.templateId=t?.id||"";showGenerated()}catch(e){toast(e.message)}finally{b.disabled=false;b.textContent="✦ Generate RPH dengan Gemini"}}
function manualDraft(){generated={title:$("#gTitle").value||"Rancangan Pengajaran Harian",sections:[{heading:"Maklumat PdP",content:`${$("#gSubject").value} • ${$("#gYear").value} • ${$("#gDate").value}`},{heading:"Standard Kandungan",content:$("#gSK").value},{heading:"Standard Pembelajaran",content:$("#gSP").value},{heading:"Objektif",content:$("#gObjectives").value}],lessonTable:{headers:["Langkah/Masa","Isi Pelajaran","Aktiviti PdP","Catatan"],rows:[["Set Induksi","","",""],["Langkah 1","","",""],["Langkah 2","","",""],["Penutup","","",""]]},reflection:"",meta:{date:$("#gDate").value,subject:$("#gSubject").value,year:$("#gYear").value,title:$("#gTitle").value},templateId:$("#genTemplate").value};showGenerated()}
function showGenerated(){let s=generated.sections.map((x,i)=>`<div class="field"><label>${esc(x.heading)}</label><textarea data-section="${i}">${esc(x.content)}</textarea></div>`).join("");let headers=generated.lessonTable?.headers||[];let rows=generated.lessonTable?.rows||[];$("#generatedArea").innerHTML=`<div class="card"><div class="section-head"><h2>③ Pratonton dan edit RPH</h2><span class="tag">Semak sebelum simpan</span></div><div class="field"><label>Tajuk RPH</label><input id="editTitle" value="${esc(generated.title)}"></div><div class="form-grid" style="margin-top:12px">${s}</div><h3 style="margin-top:20px">Jadual Langkah PdP</h3><div class="table-wrap"><table><thead><tr>${headers.map(h=>`<th>${esc(h)}</th>`).join("")}</tr></thead><tbody>${rows.map((r,i)=>`<tr>${headers.map((h,j)=>`<td><textarea data-row="${i}" data-col="${j}" style="min-width:130px;min-height:70px">${esc(r[j]||"")}</textarea></td>`).join("")}</tr>`).join("")}</tbody></table></div><div class="field" style="margin-top:13px"><label>Refleksi</label><textarea id="editReflection">${esc(generated.reflection||"")}</textarea></div><div class="actions"><button class="btn" onclick="saveGenerated()">Simpan RPH</button><button class="btn secondary" onclick="exportWord()">Export Word</button><button class="btn secondary" onclick="exportPDF()">Export PDF</button></div><p class="hint">Nota: Paparan dan eksport Word membina semula kandungan berdasarkan analisis teks template. Susun atur kompleks, logo, imej dan gaya asal DOCX/PDF mungkin perlu pelarasan manual.</p></div>`}
function collectGenerated(){generated.title=$("#editTitle").value;generated.sections=generated.sections.map((s,i)=>({...s,content:document.querySelector(`[data-section="${i}"]`).value}));generated.lessonTable.rows=generated.lessonTable.rows.map((r,i)=>generated.lessonTable.headers.map((h,j)=>document.querySelector(`[data-row="${i}"][data-col="${j}"]`).value));generated.reflection=$("#editReflection").value;return generated}
function saveGenerated(){let g=collectGenerated();let r={id:id(),title:g.title,subject:g.meta.subject,year:g.meta.year,date:g.meta.date,data:g,created:new Date().toISOString()};state.rph.push(r);save();toast("RPH disimpan.");}
function openRph(rid){let r=state.rph.find(x=>x.id===rid);if(!r)return;generated=r.data;page("generator");setTimeout(showGenerated,0)}
function saved(){ $("#content").innerHTML=`<div class="card"><h2>RPH tersimpan</h2>${state.rph.map(r=>`<div class="list-item"><div><b>${esc(r.title)}</b><small>${esc(r.subject)} • ${esc(r.year)} • ${esc(r.date)}</small></div><div class="row"><button class="btn secondary" onclick="openRph('${r.id}')">Edit / Buka</button><button class="btn danger" onclick="deleteRph('${r.id}')">Padam</button></div></div>`).join("")||'<div class="empty">Belum ada RPH.</div>'}</div>`}
function deleteRph(rid){if(confirm("Padam RPH ini?")){state.rph=state.rph.filter(x=>x.id!==rid);save();saved()}}
function exportWord(){let g=collectGenerated();let body=`<h2>${esc(g.title)}</h2>${g.sections.map(s=>`<h3>${esc(s.heading)}</h3><p>${esc(s.content).replace(/\n/g,"<br>")}</p>`).join("")}<table border="1" cellspacing="0" cellpadding="6" style="border-collapse:collapse;width:100%"><tr>${g.lessonTable.headers.map(h=>`<th>${esc(h)}</th>`).join("")}</tr>${g.lessonTable.rows.map(r=>`<tr>${r.map(c=>`<td>${esc(c).replace(/\n/g,"<br>")}</td>`).join("")}</tr>`).join("")}</table><h3>Refleksi</h3><p>${esc(g.reflection)}</p>`;downloadBlob(new Blob([`<html><meta charset="utf-8"><body>${body}</body></html>`],{type:"application/msword"}),`${safe(g.title)}.doc`)}
function exportPDF(){collectGenerated();window.print()}
function safe(s){return (s||"RPH").replace(/[\\/:*?"<>|]/g,"-").slice(0,70)}
function downloadBlob(blob,name){let a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)}
function pbd(){let classes=state.pbd.classes;$("#content").innerHTML=`<div class="card"><h2>Bina rekod kelas</h2><div class="form-grid"><div class="field"><label>Nama kelas</label><input id="className" placeholder="Contoh: 3 Bestari"></div><div class="field"><label>Subjek</label><select id="classSubject"><option>Bahasa Melayu</option><option>Pendidikan Seni Visual</option></select></div><div class="field full"><label>Senarai nama murid (satu nama setiap baris)</label><textarea id="studentNames" placeholder="Aina&#10;Amir&#10;Siti"></textarea></div></div><button class="btn" onclick="createClass()">Simpan kelas</button></div><div class="card"><h2>Rekod perkembangan murid</h2>${classes.map(c=>`<div class="list-item"><div><b>${esc(c.name)}</b><small>${esc(c.subject)} • ${c.students.length} murid • ${c.sps.length} SP</small></div><div class="row"><button class="btn secondary" onclick="editClass('${c.id}')">Buka rekod</button><button class="btn danger" onclick="removeClass('${c.id}')">Padam</button></div></div>`).join("")||'<div class="empty">Belum ada kelas.</div>'}</div><div id="pbdTable"></div>`}
function createClass(){let names=$("#studentNames").value.split(/\n/).map(x=>x.trim()).filter(Boolean);if(!$("#className").value.trim()||!names.length){toast("Isi nama kelas dan senarai murid.");return}let c={id:id(),name:$("#className").value,subject:$("#classSubject").value,students:names.map(n=>({id:id(),name:n,tp:{}})),sps:[]};state.pbd.classes.push(c);save();pbd()}
function editClass(cid){let c=state.pbd.classes.find(x=>x.id===cid);let host=$("#pbdTable");host.innerHTML=`<div class="card"><h2>${esc(c.name)} — ${esc(c.subject)}</h2><div class="field"><label>Kod Standard Pembelajaran (asingkan dengan koma)</label><input id="spCodes" placeholder="1.1.1, 1.1.2, 1.1.3" value="${c.sps.map(esc).join(", ")}"></div><button class="btn secondary" onclick="saveSP('${cid}')">Simpan senarai SP</button><div class="table-wrap" style="margin-top:14px"><table><thead><tr><th>Bil.</th><th>Nama murid</th>${c.sps.map(sp=>`<th>${esc(sp)}</th>`).join("")}</tr></thead><tbody>${c.students.map((st,i)=>`<tr><td>${i+1}</td><td>${esc(st.name)}</td>${c.sps.map(sp=>`<td><select onchange="setTP('${cid}','${st.id}','${sp}',this.value)"><option value="">—</option>${[1,2,3,4,5,6].map(n=>`<option value="${n}" ${st.tp[sp]==n?"selected":""}>TP${n}</option>`).join("")}</select></td>`).join("")}</tr>`).join("")}</tbody></table></div><div class="actions"><button class="btn secondary" onclick="exportPBD('${cid}')">Export CSV</button></div></div>`}
function saveSP(cid){let c=state.pbd.classes.find(x=>x.id===cid);c.sps=$("#spCodes").value.split(",").map(x=>x.trim()).filter(Boolean);c.students.forEach(s=>c.sps.forEach(sp=>{if(!(sp in s.tp))s.tp[sp]=""}));save();editClass(cid)}
function setTP(cid,sid,sp,v){let c=state.pbd.classes.find(x=>x.id===cid),s=c.students.find(x=>x.id===sid);s.tp[sp]=v;save()}
function removeClass(cid){if(confirm("Padam kelas?")){state.pbd.classes=state.pbd.classes.filter(x=>x.id!==cid);save();pbd()}}
function exportPBD(cid){let c=state.pbd.classes.find(x=>x.id===cid);let rows=[["Bil","Nama",...c.sps],...c.students.map((s,i)=>[i+1,s.name,...c.sps.map(sp=>s.tp[sp]?"TP"+s.tp[sp]:"")])];let csv=rows.map(r=>r.map(x=>`"${String(x).replace(/"/g,'""')}"`).join(",")).join("\r\n");downloadBlob(new Blob(["\ufeff"+csv],{type:"text/csv;charset=utf-8"}),safe(c.name)+"-PBD.csv")}

function cocurricular(){
  const records=state.cocoRph||[];
  $("#content").innerHTML=`<div class="card">
    <div class="section-head"><div><h2>Bina RPH Kokurikulum</h2><p class="muted">Modul khusus untuk menyediakan rancangan aktiviti kokurikulum sahaja.</p></div><span class="tag">KOKURIKULUM</span></div>
    <div class="form-grid">
      <div class="field"><label>Tarikh</label><input type="date" id="coDate" value="${new Date().toISOString().slice(0,10)}"></div>
      <div class="field"><label>Jenis aktiviti</label><select id="coType"><option>Kelab dan Persatuan</option><option>Unit Beruniform</option><option>Sukan dan Permainan</option></select></div>
      <div class="field"><label>Nama kelab / unit</label><input id="coUnit" placeholder="Contoh: Kelab Bahasa Melayu"></div>
      <div class="field"><label>Tahun / kumpulan</label><input id="coGroup" placeholder="Contoh: Tahun 4–6"></div>
      <div class="field"><label>Masa / tempoh</label><input id="coDuration" placeholder="Contoh: 2.00–3.00 petang (60 minit)"></div>
      <div class="field"><label>Bilangan peserta</label><input id="coCount" placeholder="Contoh: 25 orang"></div>
      <div class="field full"><label>Tajuk / aktiviti utama</label><input id="coTitle" placeholder="Contoh: Asas ikatan dan simpulan"></div>
      <div class="field"><label>Objektif aktiviti</label><textarea id="coObjectives" placeholder="Apa yang peserta boleh lakukan selepas aktiviti?"></textarea></div>
      <div class="field"><label>Pengetahuan / kemahiran sedia ada</label><textarea id="coPrior" placeholder="Nyatakan pengalaman atau kemahiran peserta."></textarea></div>
      <div class="field full"><label>Idea aktiviti / arahan khas guru (pilihan)</label><textarea id="coIdeas" placeholder="Masukkan idea sendiri atau biarkan AI cadangkan keseluruhan aktiviti."></textarea></div>
      <div class="field"><label>BBM / peralatan</label><textarea id="coMaterials" placeholder="Alatan dan bahan yang tersedia."></textarea></div>
      <div class="field"><label>Nilai / aspek keselamatan</label><textarea id="coSafety" placeholder="Contoh: kerjasama, disiplin, keselamatan alatan."></textarea></div>
    </div>
    <div class="actions"><button class="btn" id="coGenerate" onclick="generateCocoRph()">✨ Jana RPH Kokurikulum dengan Gemini AI</button></div>
    <p class="hint">AI akan mencadangkan set induksi, langkah aktiviti, pengukuhan dan penutup berdasarkan jenis unit, tajuk, objektif, tempoh serta idea guru.</p>
    <div id="coPreview"></div>
  </div>
  <div class="card"><h2>RPH Kokurikulum tersimpan</h2>${records.slice().sort((a,b)=>(b.date||"").localeCompare(a.date||"")).map(r=>`<div class="list-item"><div><b>${esc(r.title)}</b><small>${esc(r.unit)} • ${esc(r.type)} • ${esc(r.date)}</small></div><div class="row"><button class="btn secondary" onclick="viewCocoRph('${r.id}')">Lihat</button><button class="btn danger" onclick="deleteCocoRph('${r.id}')">Padam</button></div></div>`).join("")||'<div class="empty">Belum ada RPH kokurikulum disimpan.</div>'}</div>`;
}
async function generateCocoRph(){
  const btn=$("#coGenerate"), host=$("#coPreview");
  const d={date:$("#coDate").value,type:$("#coType").value,unit:$("#coUnit").value,group:$("#coGroup").value,duration:$("#coDuration").value,count:$("#coCount").value,title:$("#coTitle").value,objectives:$("#coObjectives").value,prior:$("#coPrior").value,ideas:$("#coIdeas").value,materials:$("#coMaterials").value,safety:$("#coSafety").value};
  if(!d.unit.trim()||!d.title.trim()||!d.duration.trim()){toast("Isi nama unit, tajuk aktiviti dan tempoh.");return}
  btn.disabled=true;btn.textContent="Gemini sedang merancang aktiviti…";host.innerHTML='<p class="hint">Sedang menjana rancangan aktiviti kokurikulum…</p>';
  try{
    const prompt=`Anda ialah guru penasihat kokurikulum sekolah rendah di Malaysia. Bina satu Rancangan Pengajaran Aktiviti Kokurikulum yang praktikal, menarik, selamat dan sesuai dengan umur peserta. Gunakan maklumat yang diberi. Jika idea guru kosong, cadangkan keseluruhan aktiviti berdasarkan objektif. Jangan reka maklumat yang tiada. Hasilkan JSON sahaja dengan struktur {"title":"...","objectives":["..."],"materials":["..."],"steps":[{"phase":"Set induksi","duration":"...","teacher":"...","participants":"...","notes":"..."},{"phase":"Langkah 1","duration":"...","teacher":"...","participants":"...","notes":"..."},{"phase":"Langkah 2","duration":"...","teacher":"...","participants":"...","notes":"..."},{"phase":"Pengukuhan","duration":"...","teacher":"...","participants":"...","notes":"..."},{"phase":"Penutup","duration":"...","teacher":"...","participants":"...","notes":"..."}],"values":["..."],"safety":["..."],"assessment":"...","reflection":"..."}.\nPastikan jumlah tempoh langkah munasabah dengan tempoh keseluruhan. Data: ${JSON.stringify(d)}`;
    const raw=await gemini(prompt);const result=JSON.parse(stripJson(raw));
    generatedCoco={id:id(),...d,result,created:new Date().toISOString()};
    renderCocoPreview(generatedCoco);
  }catch(e){host.innerHTML=`<p class="auth-error">${esc(e.message||"Gagal menjana RPH.")}</p>`;toast("AI tidak berjaya menjana RPH.")}
  finally{btn.disabled=false;btn.textContent="✨ Jana semula RPH Kokurikulum"}
}
let generatedCoco=null;
function renderCocoPreview(r){
  const x=r.result||{};
  $("#coPreview").innerHTML=`<div class="preview" style="margin-top:16px"><h2>RANCANGAN AKTIVITI KOKURIKULUM</h2><p><b>Tarikh:</b> ${esc(r.date)} &nbsp; <b>Jenis:</b> ${esc(r.type)}</p><p><b>Unit:</b> ${esc(r.unit)} &nbsp; <b>Kumpulan:</b> ${esc(r.group)}</p><p><b>Tajuk:</b> ${esc(r.title)} &nbsp; <b>Tempoh:</b> ${esc(r.duration)}</p><h3>Objektif</h3><ul>${(x.objectives||[]).map(v=>`<li>${esc(v)}</li>`).join("")}</ul><h3>BBM / Peralatan</h3><p>${(x.materials||[]).map(esc).join(", ")}</p><h3>Langkah aktiviti</h3><table><thead><tr><th>Fasa</th><th>Masa</th><th>Aktiviti guru</th><th>Aktiviti peserta</th><th>Catatan</th></tr></thead><tbody>${(x.steps||[]).map(s=>`<tr><td>${esc(s.phase)}</td><td>${esc(s.duration)}</td><td>${esc(s.teacher)}</td><td>${esc(s.participants)}</td><td>${esc(s.notes)}</td></tr>`).join("")}</tbody></table><h3>Nilai</h3><p>${(x.values||[]).map(esc).join(", ")}</p><h3>Keselamatan</h3><ul>${(x.safety||[]).map(v=>`<li>${esc(v)}</li>`).join("")}</ul><h3>Pentaksiran</h3><p>${esc(x.assessment||"")}</p><h3>Refleksi</h3><p>${esc(x.reflection||"")}</p></div><div class="actions" style="margin-top:12px"><button class="btn" onclick="saveCocoRph()">Simpan RPH Kokurikulum</button><button class="btn secondary" onclick="printCocoRph()">Cetak / Simpan PDF</button></div>`;
}
function saveCocoRph(){if(!generatedCoco)return;state.cocoRph=state.cocoRph||[];state.cocoRph.push(generatedCoco);save();toast("RPH Kokurikulum disimpan.");cocurricular()}
function viewCocoRph(rid){const r=(state.cocoRph||[]).find(x=>x.id===rid);if(r){generatedCoco=r;renderCocoPreview(r);}}
function deleteCocoRph(rid){if(confirm("Padam RPH kokurikulum ini?")){state.cocoRph=(state.cocoRph||[]).filter(x=>x.id!==rid);save();cocurricular()}}
function printCocoRph(){const w=window.open("","_blank");if(!w)return;w.document.write(`<html><head><title>RPH Kokurikulum</title><style>body{font:12px Arial;padding:25px}table{width:100%;border-collapse:collapse}td,th{border:1px solid #aaa;padding:7px;vertical-align:top}</style></head><body>${$("#coPreview .preview").innerHTML}</body></html>`);w.document.close();w.print()}

function calendar(){let ev=state.events;$("#content").innerHTML=`<div class="card"><h2>Tambah aktiviti praktikum</h2><div class="form-grid"><div class="field"><label>Tarikh</label><input type="date" id="evDate"></div><div class="field"><label>Aktiviti</label><input id="evTitle" placeholder="Contoh: Pencerapan pensyarah"></div><div class="field full"><label>Catatan</label><textarea id="evNote"></textarea></div></div><button class="btn" onclick="addEvent()">Simpan aktiviti</button></div><div class="card"><h2>Senarai kalendar</h2>${ev.sort((a,b)=>a.date.localeCompare(b.date)).map(e=>`<div class="list-item"><div><b>${esc(e.title)}</b><small>${esc(e.date)} • ${esc(e.note)}</small></div><button class="btn danger" onclick="delEvent('${e.id}')">Padam</button></div>`).join("")||'<div class="empty">Belum ada aktiviti.</div>'}</div>`}
function addEvent(){if(!$("#evDate").value||!$("#evTitle").value.trim())return toast("Isi tarikh dan aktiviti.");state.events.push({id:id(),date:$("#evDate").value,title:$("#evTitle").value,note:$("#evNote").value});save();calendar()}
function delEvent(eid){state.events=state.events.filter(e=>e.id!==eid);save();calendar()}
function journal(){ $("#content").innerHTML=`<div class="card"><h2>Refleksi harian / Jurnal mingguan</h2><div class="form-grid"><div class="field"><label>Jenis catatan</label><select id="jType"><option>Refleksi harian</option><option>Jurnal mingguan</option><option>Tindakan susulan</option></select></div><div class="field"><label>Tarikh</label><input id="jDate" type="date" value="${new Date().toISOString().slice(0,10)}"></div><div class="field full"><label>Tajuk</label><input id="jTitle"></div><div class="field full"><label>Catatan</label><textarea id="jText"></textarea></div></div><button class="btn" onclick="addJournal()">Simpan catatan</button></div><div class="card"><h2>Catatan tersimpan</h2>${state.journals.map(j=>`<div class="list-item"><div><b>${esc(j.title||j.type)}</b><small>${esc(j.type)} • ${esc(j.date)}</small><p>${esc(j.text)}</p></div><button class="btn danger" onclick="delJournal('${j.id}')">Padam</button></div>`).join("")||'<div class="empty">Belum ada catatan.</div>'}</div>`}
function addJournal(){state.journals.push({id:id(),type:$("#jType").value,date:$("#jDate").value,title:$("#jTitle").value,text:$("#jText").value});save();journal()}
function delJournal(jid){state.journals=state.journals.filter(j=>j.id!==jid);save();journal()}
function settings(){ $("#content").innerHTML=`<div class="two"><div class="card"><h2>Tetapan Gemini AI</h2><p class="muted">Masukkan API key untuk menggunakan fungsi AI. Key disimpan pada browser laptop ini sahaja dan tidak dihantar ke Firestore.</p><div class="field"><label>Gemini API Key</label><input id="apiKey" type="password" value="${esc(localStorage.getItem(GEMINI_KEY_STORAGE)||state.settings.apiKey||"")}" placeholder="Masukkan Gemini API key" autocomplete="off"></div><div class="field" style="margin-top:12px"><label>Model Gemini</label><input id="model" value="${esc(state.settings.model)}" placeholder="Contoh: gemini-2.0-flash"></div><div class="actions"><button class="btn" onclick="saveSettings()">Simpan tetapan</button><button class="btn secondary" onclick="testAI()">Uji sambungan</button></div><p class="hint">Penting: API key dalam browser boleh dilihat oleh sesiapa yang mempunyai akses kepada laptop/browser ini. Gunakan hanya pada laptop peribadi. AI memerlukan internet dan kuota API.</p></div><div class="card"><h2>Backup & pemulihan</h2><p class="muted">Eksport semua data untuk simpanan luar. Import semula jika berpindah browser atau laptop.</p><div class="actions"><button class="btn" onclick="backup()">Download backup JSON</button><label class="btn secondary">Import backup<input type="file" accept=".json" hidden onchange="restoreBackup(this.files[0])"></label></div><p class="hint">Fail asal template/dokumen yang dimuat naik pada versi ini disimpan sebagai teks ekstrak untuk analisis. Backup JSON menyimpan teks, bukan fail binari asal.</p></div></div>`}
function saveSettings(){
  state.settings={...state.settings,apiKey:$("#apiKey").value.trim(),model:$("#model").value.trim()||"gemini-2.0-flash"};
  localStorage.setItem(GEMINI_KEY_STORAGE,state.settings.apiKey);
  save();
  toast("Tetapan Gemini berjaya disimpan dalam browser laptop ini.");
}
async function testAI(){
  const key=$("#apiKey").value.trim();
  if(!key){toast("Sila masukkan Gemini API Key dahulu.");$("#apiKey").focus();return}
  state.settings={...state.settings,apiKey:key,model:$("#model").value.trim()||"gemini-2.0-flash"};
  localStorage.setItem(GEMINI_KEY_STORAGE,key);
  localStorage.setItem(DBKEY,JSON.stringify(state));
  const btn=document.querySelector('button[onclick="testAI()"]');
  if(btn){btn.disabled=true;btn.textContent="Sedang menguji…"}
  try{
    const result=await gemini('Balas dengan JSON sahaja: {"status":"ok","message":"Sambungan Gemini berjaya"}');
    if(!result)throw new Error("Gemini tidak memulangkan jawapan.");
    toast("Berjaya! Gemini AI berjaya disambungkan.");
  }catch(e){toast("Sambungan gagal: "+(e.message||"Semak API Key, model dan internet."))}
  finally{if(btn){btn.disabled=false;btn.textContent="Uji sambungan"}}
}
function backup(){downloadBlob(new Blob([JSON.stringify(state,null,2)],{type:"application/json"}),"rph-smart-backup.json")}
async function restoreBackup(file){if(!file)return;try{let obj=JSON.parse(await file.text());Object.assign(state,blank(),obj);save();render();toast("Backup dipulihkan.")}catch(e){toast("Fail backup tidak sah.")}}
async function init(){
  const requested=location.hash.replace("#","");
  if(["generator","templates","saved","pbd","calendar","journal","settings","dashboard","cocurricular"].includes(requested))currentPage=requested;
  const fb=window.firebase;
  try{
    if(!fb.apps.length)fb.initializeApp(firebaseConfig);
    fb.auth().onAuthStateChanged(async user=>{
      if(!user){$("#content").innerHTML='<div class="card"><h2>Sesi belum log masuk</h2><p>Sila log masuk melalui halaman utama RPH Smart dahulu.</p></div>';return}
      cloudUser=user;
      try{
        const ref=fb.firestore().collection("users").doc(user.uid).collection("data").doc("modules");
        const snap=await ref.get();
        if(snap.exists&&snap.data()?.workspace){state={...blank(),...snap.data().workspace,pbd:{...blank().pbd,...(snap.data().workspace.pbd||{})},settings:{...blank().settings,...(snap.data().workspace.settings||{}),apiKey:localStorage.getItem(GEMINI_KEY_STORAGE)||""}};}
        else {await ref.set({workspace:state,updatedAt:fb.firestore.FieldValue.serverTimestamp()});}
        localStorage.setItem(DBKEY,JSON.stringify(state));
      }catch(err){console.error(err);toast("Firebase tidak dapat sync. Menggunakan data setempat.");}
      cloudReady=true;render();
    });
  }catch(err){console.error(err);$("#content").innerHTML='<div class="card"><h2>Firebase belum tersedia</h2><p>Semak tetapan Firebase dan sambungan internet.</p></div>';}
}
init();
