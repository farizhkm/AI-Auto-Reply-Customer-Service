
const STORAGE_KEY = 'ai_classify_training_v1';
const CHAT_KEY = 'ai_classify_chatlog_v1';

// =========== DOM ELEMENTS ============
const chat = document.getElementById("chat");
const sendBtn = document.getElementById("sendBtn");
const userInput = document.getElementById("userInput");

const catName = document.getElementById("catName");
const catExamples = document.getElementById("catExamples");
const addCategoryBtn = document.getElementById("addCategory");
const clearTrainBtn = document.getElementById("clearTrain");
const categoryList = document.getElementById("categoryList");

const modelSelect = document.getElementById("modelSelect");
const apiKeyArea = document.getElementById("apiKeyArea");
const apiKey = document.getElementById("apiKey");

const toggleThemeBtn = document.getElementById("toggle-theme");
const exportBtn = document.getElementById("export-csv");

// =========== STATE ============
let training = loadTraining();
let chatlog = loadChat();

// =========== INIT ============
renderCategories();
renderChat();

// =========== EVENT LISTENERS ============
sendBtn.addEventListener("click", onSend);
userInput.addEventListener("keydown", e => { if(e.key === "Enter") onSend(); });

addCategoryBtn.addEventListener("click", addCategory);
clearTrainBtn.addEventListener("click", resetTraining);

modelSelect.addEventListener("change", ()=>{
  apiKeyArea.style.display = modelSelect.value === "api" ? "block" : "none";
});

toggleThemeBtn.addEventListener("click", ()=>{
  const t = document.documentElement.getAttribute("data-theme");
  document.documentElement.setAttribute("data-theme", t==="dark" ? "" : "dark");
});

exportBtn.addEventListener("click", exportCSV);

// ==============================================
//               TRAINING SYSTEM
// ==============================================
function loadTraining(){
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY)) || {}; }
  catch(e){ return {}; }
}

function saveTraining(){
  localStorage.setItem(STORAGE_KEY, JSON.stringify(training));
  renderCategories();
}

function addCategory(){
  const name = catName.value.trim();
  const examplesText = catExamples.value.trim();

  if(!name || !examplesText) return alert("Nama kategori & contoh wajib diisi");

  const examples = examplesText.split("\n").map(t=>t.trim()).filter(Boolean);

  training[name] = training[name] || { examples: [] };
  training[name].examples = training[name].examples.concat(examples);

  // generate simple keywords
  training[name].keywords = buildKeywords(training[name].examples);

  saveTraining();
  catName.value = "";
  catExamples.value = "";
  alert("Kategori berhasil ditambahkan dan dilatih.");
}

function resetTraining(){
  if(confirm("Hapus semua training?")){
    training = {};
    saveTraining();
  }
}

function renderCategories(){
  categoryList.innerHTML = "";
  const keys = Object.keys(training);

  if(keys.length === 0){
    categoryList.innerHTML = `<div style="color:gray">Belum ada kategori.</div>`;
    return;
  }

  keys.forEach(k=>{
    const col = document.createElement("div");
    col.className = "category-item";
    col.innerHTML = `
      <div>
        <b>${k}</b>
        <div style="font-size:12px;color:gray">${training[k].examples.length} contoh</div>
      </div>
      <button class="small" onclick="deleteCategory('${k}')">Hapus</button>
    `;
    categoryList.appendChild(col);
  });
}

function deleteCategory(k){
  if(confirm("Hapus kategori "+k+"?")){
    delete training[k];
    saveTraining();
  }
}

function buildKeywords(examples){
  const words = {};
  examples.forEach(e=>{
    e.toLowerCase().split(/[^a-z0-9]+/).forEach(w=>{
      if(w) words[w] = (words[w]||0) + 1;
    });
  });

  return Object.keys(words).sort((a,b)=>words[b]-words[a]).slice(0,60);
}


function loadChat(){
  try { return JSON.parse(localStorage.getItem(CHAT_KEY)) || []; }
  catch(e){ return []; }
}

function saveChat(){
  localStorage.setItem(CHAT_KEY, JSON.stringify(chatlog));
}

function renderChat(){
  chat.innerHTML = "";
  chatlog.forEach(msg => addBubble(msg.text, msg.who));
}

function addBubble(text, who){
  const div = document.createElement("div");
  div.className = "bubble " + (who === "user" ? "user" : "ai");
  div.innerText = text;
  chat.appendChild(div);
  chat.scrollTop = chat.scrollHeight;
}

async function onSend(){
  const text = userInput.value.trim();
  if(!text) return;

  userInput.value = "";

  pushChat({who:"user", text});
  addBubble(text, "user");

  if(modelSelect.value === "local"){
    const result = classifyLocal(text);
    const reply = `Kategori: ${result.category}
Alasan: ${result.reason}
Rekomendasi: ${result.action}`;
    addBubble(reply, "ai");
    pushChat({who:"ai", text:reply, category:result.category});
    saveChat();
    return;
  }

  // API MODE
  const key = apiKey.value.trim();
  if(!key){
    addBubble("API Key tidak diisi!", "ai");
    pushChat({who:"ai", text:"API Key tidak diisi!"});
    saveChat();
    return;
  }

  addBubble("Menghubungi AI...", "ai");

  try{
    const res = await classifyAPI(text, key);
    addBubble(res, "ai");
    pushChat({who:"ai", text:res});
  } catch(e){
    addBubble("Error API", "ai");
  }

  saveChat();
}

// SIMPLE LOCAL CLASSIFIER
function classifyLocal(text){
  const t = text.toLowerCase();
  let best = {category:"Tidak Dikenal", score:0, matched:[]};

  for(const [name, obj] of Object.entries(training)){
    let score = 0;
    let match = [];

    obj.keywords.forEach(w=>{
      if(t.includes(w)){
        score++;
        match.push(w);
      }
    });

    if(score > best.score){
      best = {category:name, score, matched:match};
    }
  }

  return {
    category: best.category,
    reason: best.matched.length ? "Cocok keyword: " + best.matched.join(", ") : "Tidak ada keyword kuat",
    action: best.score >= 2 ? "Prioritas — kirim template" : "Review manual"
  };
}

async function classifyAPI(text, key){
  const url = "https://api.groq.com/openai/v1/chat/completions";

  const body = {
    model: "llama-3.1-8b-instant",
    messages: [
      {
        role: "system",
        content: "Kamu adalah AI untuk klasifikasi pesan customer."
      },
      {
        role: "user",
        content: `
Klasifikasikan pesan berikut ke format:
Kategori|Alasan|Aksi

Kategori:
- komplain
- order
- pertanyaan
- pujian
- spam
- teknis

Pesan: "${text}"
        `
      }
    ],
    temperature: 0.1,
    max_tokens: 120
  };

  const r = await fetch(url, {
    method: "POST",
    headers: {
      "Authorization": "Bearer " + key,
      "Content-Type": "application/json"
    },
    body: JSON.stringify(body)
  });

  if (!r.ok) {
    const errText = await r.text();
    console.error("GROQ ERROR:", errText);
    return "API Error: " + errText;
  }

  const j = await r.json();

  return j?.choices?.[0]?.message?.content || "Tidak ada response dari API.";
}

function exportCSV(){
  if(chatlog.length === 0){
    alert("Belum ada chat.");
    return;
  }

  let rows = "timestamp,who,text,category\n";

  chatlog.forEach(c=>{
    rows += `${Date.now()},${c.who},"${c.text.replace(/"/g,'""')}",${c.category||""}\n`;
  });

  const file = new Blob([rows], {type:"text/csv"});
  const url = URL.createObjectURL(file);

  const a = document.createElement("a");
  a.href = url;
  a.download = "chat_export.csv";
  a.click();

  URL.revokeObjectURL(url);
}

function pushChat(obj){
  chatlog.push(obj);
}
