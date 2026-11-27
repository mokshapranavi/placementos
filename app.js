import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";

// 1. Create a free Supabase project.
// 2. Paste your Project URL and anon/public key below.
// Never put a service_role key in this website.
const SUPABASE_URL = "https://bhljipratpiibqxtuwbx.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_eJyZPKtUHi809pNLELa0SA_MWXNps9q";

const $ = (id) => document.getElementById(id);
const authScreen = $("auth-screen"), app = $("app");
let supabase, user, store = defaultData(), authMode = "login", saveTimer;

function defaultData() {
  return {
    daily: [
      {id:"d1",text:"DSA practice + Java — 2 hours",done:false},
      {id:"d2",text:"Core CS revision — 1 hour",done:false},
      {id:"d3",text:"Backend / full-stack development — 1 hour",done:false},
      {id:"d4",text:"Job applications + referrals — 1 hour",done:false},
      {id:"d5",text:"Projects + interview preparation — 1 hour",done:false},
      {id:"d6",text:"Review mistakes and plan tomorrow",done:false}
    ],
    dailyDate: new Date().toLocaleDateString("en-CA"),
    weeks: [
      {name:"Week 1 · Foundations",items:["Arrays and strings","Hashing and sorting","Two pointers and sliding window","Java OOP fundamentals","SQL joins, grouping and subqueries","Quick Hire project explanation"],done:[]},
      {name:"Week 2 · Problem solving",items:["Binary search","Linked lists","Stacks and queues","DBMS keys, normalization and transactions","Operating systems fundamentals","Build / revise REST APIs"],done:[]},
      {name:"Week 3 · Intermediate DSA",items:["Recursion and backtracking basics","Trees and BST","Graphs fundamentals","Computer networks and HTTP","Java collections and exceptions","Quick Hire architecture and trade-offs"],done:[]},
      {name:"Week 4 · Interview readiness",items:["Heap and priority queue","Dynamic programming basics","SQL window functions","System design fundamentals","Mock interviews","Resume and project deep dive"],done:[]},
      {name:"Week 5 · Applications sprint",items:["Revise common DSA patterns","Timed coding assessments","Revise OOP, DBMS, OS and CN","Mock interviews","Follow up on applications","Review weak areas and HR answers"],done:[]}
    ],
    jobs: [],
    goals: [{name:"DSA questions",target:25,actual:0},{name:"Quality job applications",target:35,actual:0},{name:"Referral requests",target:15,actual:0},{name:"SQL questions",target:10,actual:0},{name:"Mock interviews",target:3,actual:0}],
    review:{good:"",improve:"",next:""}
  };
}

function toast(message) {
  const el=$("toast"); el.textContent=message; el.classList.add("show");
  clearTimeout(toast.timer); toast.timer=setTimeout(()=>el.classList.remove("show"),2300);
}
function setStatus(text, error=false) {
  $("save-status").textContent = error ? "● Save issue" : text;
  $("save-status").style.color = error ? "#d65c65" : "#199b73";
}
function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
}
function validConfig() {
  return !SUPABASE_URL.includes("YOUR_") && !SUPABASE_ANON_KEY.includes("YOUR_");
}
function showAuth(message="") {
  authScreen.classList.remove("hidden"); app.classList.add("hidden"); $("auth-message").textContent=message;
}
function showApp() {
  authScreen.classList.add("hidden"); app.classList.remove("hidden");
  $("user-avatar").textContent=(user.email||"P").charAt(0).toUpperCase();
  $("today-label").textContent=new Date().toLocaleDateString(undefined,{weekday:"long",month:"long",day:"numeric"}).toUpperCase();
  $("date-chip").textContent=new Date().toLocaleDateString(undefined,{weekday:"short",month:"short",day:"numeric"});
  renderAll();
}
function setAuthMode(mode) {
  authMode=mode; $("login-tab").classList.toggle("active",mode==="login"); $("signup-tab").classList.toggle("active",mode==="signup");
  $("auth-submit").textContent=mode==="login"?"Sign in":"Create account";
  $("auth-password").autocomplete=mode==="login"?"current-password":"new-password";
}
$("login-tab").onclick=()=>setAuthMode("login");
$("signup-tab").onclick=()=>setAuthMode("signup");

async function init() {
  if(!validConfig()){showAuth("Setup needed: add your Supabase URL and anon key in app.js. See README.md.");return;}
  try {
    supabase=createClient(SUPABASE_URL,SUPABASE_ANON_KEY);
    const {data:{session}}=await supabase.auth.getSession();
    if(session){user=session.user;await loadCloudData();showApp();} else showAuth();
    supabase.auth.onAuthStateChange(async(_event,session)=>{
      if(session){user=session.user;await loadCloudData();showApp();}
      else {user=null;showAuth();}
    });
  } catch(e){showAuth("Could not connect. Check your Supabase settings.");}
}
$("auth-form").addEventListener("submit",async e=>{
  e.preventDefault(); if(!supabase){$("auth-message").textContent="Complete the Supabase setup first. See README.md.";return;}
  const email=$("auth-email").value.trim(),password=$("auth-password").value;
  $("auth-submit").disabled=true;$("auth-submit").textContent="Please wait…";
  try {
    if(authMode==="signup"){
      const {data,error}=await supabase.auth.signUp({email,password});
      if(error)throw error;
      if(!data.session){$("auth-message").textContent="Account created. Check your email to confirm, then sign in.";return;}
    } else {
      const {error}=await supabase.auth.signInWithPassword({email,password});if(error)throw error;
    }
    $("auth-message").textContent="";
  } catch(err){$("auth-message").textContent=err.message||"Authentication failed.";}
  finally{$("auth-submit").disabled=false;$("auth-submit").textContent=authMode==="login"?"Sign in":"Create account";}
});
$("logout").onclick=async()=>{await supabase.auth.signOut();};

async function loadCloudData() {
  setStatus("● Syncing…");
  const {data,error}=await supabase.from("placement_tracker").select("data").eq("user_id",user.id).maybeSingle();
  if(error){setStatus("● Database issue",true);toast("Could not load cloud data. Check database setup.");return;}
  if(data?.data)store={...defaultData(),...data.data};
  const today=new Date().toLocaleDateString("en-CA");
  if(store.dailyDate!==today){store.daily=store.daily.map(t=>({...t,done:false}));store.dailyDate=today;await saveCloudData();}
  setStatus("● Synced");
}
async function saveCloudData() {
  if(!user)return;
  setStatus("● Saving…");
  const {error}=await supabase.from("placement_tracker").upsert({user_id:user.id,data:store,updated_at:new Date().toISOString()},{onConflict:"user_id"});
  if(error){setStatus("● Save issue",true);console.error(error);toast("Cloud save failed. Check your connection.");}
  else setStatus("● Synced");
}
function scheduleSave(){setStatus("● Saving…");clearTimeout(saveTimer);saveTimer=setTimeout(saveCloudData,450);}
function navigate(view){
  document.querySelectorAll(".view").forEach(v=>v.classList.add("hidden"));
  $("view-"+view).classList.remove("hidden");
  document.querySelectorAll(".nav-item[data-view]").forEach(b=>b.classList.toggle("active",b.dataset.view===view));
  const titles={overview:"Overview",daily:"Daily plan",roadmap:"Preparation roadmap",applications:"Applications",goals:"Weekly goals"};
  $("page-title").textContent=titles[view];
  window.scrollTo({top:0,behavior:"smooth"});
}
document.querySelectorAll("[data-view]").forEach(b=>b.addEventListener("click",()=>navigate(b.dataset.view)));
document.querySelectorAll("[data-jump]").forEach(b=>b.addEventListener("click",()=>navigate(b.dataset.jump)));

function renderDaily(){
  const list=$("daily-list");list.innerHTML=store.daily.map(t=>`<div class="task-row ${t.done?"done":""}"><input type="checkbox" data-daily="${escapeHtml(t.id)}" ${t.done?"checked":""}><span>${escapeHtml(t.text)}</span><button class="delete-task" data-delete-task="${escapeHtml(t.id)}" title="Remove task">×</button></div>`).join("");
  const done=store.daily.filter(t=>t.done).length,pct=store.daily.length?Math.round(done/store.daily.length*100):0;
  $("task-count").textContent=`${done} / ${store.daily.length} complete`;$("daily-progress").style.width=pct+"%";
  $("progress-ring").style.background=`conic-gradient(var(--blue) ${pct*3.6}deg,#e9edf4 0deg)`;$("ring-value").textContent=pct+"%";
  $("daily-summary").textContent=pct===100?"Excellent work. You completed today's plan.":pct>=50?"You're building momentum. Keep going.":"Every completed task moves you forward.";
  $("daily-sub").textContent=`${done} of ${store.daily.length} tasks completed today.`;
  $("overview-tasks").innerHTML=store.daily.slice(0,4).map(t=>`<div class="mini-task ${t.done?"done":""}"><i></i>${escapeHtml(t.text)}</div>`).join("");
  $("stat-today").textContent=pct+"%";
}
$("daily-list").addEventListener("change",e=>{const id=e.target.dataset.daily;if(!id)return;const task=store.daily.find(t=>t.id===id);if(task){task.done=e.target.checked;renderDaily();renderOverview();scheduleSave();}});
$("daily-list").addEventListener("click",e=>{const id=e.target.dataset.deleteTask;if(!id)return;store.daily=store.daily.filter(t=>t.id!==id);renderDaily();renderOverview();scheduleSave();});
$("add-task-form").addEventListener("submit",e=>{e.preventDefault();const text=$("new-task").value.trim();if(!text)return;store.daily.push({id:crypto.randomUUID(),text,done:false});$("new-task").value="";renderDaily();renderOverview();scheduleSave();});
$("reset-day").onclick=()=>{if(confirm("Reset all tasks for today?")){store.daily.forEach(t=>t.done=false);renderDaily();renderOverview();scheduleSave();}};

function renderRoadmap(){
  $("roadmap-list").innerHTML=store.weeks.map((w,i)=>{const done=w.done.length,pct=Math.round(done/w.items.length*100);return `<article class="week-card"><div class="week-head"><h3>${escapeHtml(w.name)}</h3><span>${done}/${w.items.length} done</span></div><div class="wide-progress"><i style="width:${pct}%"></i></div>${w.items.map((item,j)=>`<label class="week-task ${w.done.includes(j)?"done":""}"><input type="checkbox" data-week="${i}" data-topic="${j}" ${w.done.includes(j)?"checked":""}><span>${escapeHtml(item)}</span></label>`).join("")}</article>`}).join("");
  $("stat-topics").textContent=store.weeks.reduce((n,w)=>n+w.done.length,0);
}
$("roadmap-list").addEventListener("change",e=>{const wi=e.target.dataset.week,ti=e.target.dataset.topic;if(wi===undefined)return;const week=store.weeks[Number(wi)],index=Number(ti);week.done=e.target.checked?[...new Set([...week.done,index])]:week.done.filter(x=>x!==index);renderRoadmap();renderOverview();scheduleSave();});

const statuses=["Saved","Applied","Assessment","Interview","HR Round","Offer Received","Rejected","Withdrawn"];
function renderJobs(){
  const q=$("job-search").value.toLowerCase(),filter=$("job-filter").value;
  const jobs=store.jobs.filter(j=>(!filter||j.status===filter)&&(!q||(j.company+" "+j.role).toLowerCase().includes(q)));
  $("job-list").innerHTML=jobs.map(j=>`<article class="job-card"><div><h4>${escapeHtml(j.company)} · ${escapeHtml(j.role)}</h4><p>${j.jobId?`ID: ${escapeHtml(j.jobId)} · `:""}${escapeHtml(j.date||"Date not set")}</p><div class="job-meta"><select aria-label="Update status" data-job-status="${j.id}" class="status-select">${statuses.map(s=>`<option ${j.status===s?"selected":""}>${s}</option>`).join("")}</select>${j.link?`<a class="text-btn" href="${escapeHtml(j.link)}" target="_blank" rel="noopener">Open job ↗</a>`:""}</div></div><div class="job-actions"><button data-edit-job="${j.id}">Edit</button><button class="delete" data-remove-job="${j.id}">Delete</button></div></article>`).join("");
  $("empty-jobs").classList.toggle("hidden",jobs.length>0);
  $("job-total").textContent=store.jobs.length;$("job-active").textContent=store.jobs.filter(j=>!["Rejected","Withdrawn","Offer Received"].includes(j.status)).length;$("job-offers").textContent=store.jobs.filter(j=>j.status==="Offer Received").length;
}
$("job-search").addEventListener("input",renderJobs);$("job-filter").addEventListener("change",renderJobs);
$("job-list").addEventListener("change",e=>{const id=e.target.dataset.jobStatus;if(!id)return;const j=store.jobs.find(x=>x.id===id);if(j){j.status=e.target.value;renderJobs();renderOverview();scheduleSave();}});
function openJob(job=null){
  $("job-form").reset();$("edit-id").value=job?.id||"";$("modal-title").textContent=job?"Edit application":"Add application";
  $("job-company").value=job?.company||"";$("job-role").value=job?.role||"";$("job-id").value=job?.jobId||"";$("job-date").value=job?.date||new Date().toLocaleDateString("en-CA");$("job-status").value=job?.status||"Saved";$("job-link").value=job?.link||"";
  $("job-dialog").showModal();
}
$("new-application").onclick=()=>openJob();$("close-modal").onclick=()=>$("job-dialog").close();$("cancel-job").onclick=()=>$("job-dialog").close();
$("job-form").addEventListener("submit",e=>{e.preventDefault();const id=$("edit-id").value;const job={id:id||crypto.randomUUID(),company:$("job-company").value.trim(),role:$("job-role").value.trim(),jobId:$("job-id").value.trim(),date:$("job-date").value,status:$("job-status").value,link:$("job-link").value.trim()};if(job.link&&!/^https?:\/\//i.test(job.link)){toast("Please enter a valid http(s) job link.");return;}if(id){store.jobs=store.jobs.map(j=>j.id===id?job:j);}else store.jobs.unshift(job);$("job-dialog").close();renderJobs();renderOverview();scheduleSave();toast("Application saved to your account.");});
$("job-list").addEventListener("click",e=>{const edit=e.target.dataset.editJob,remove=e.target.dataset.removeJob;if(edit){const job=store.jobs.find(j=>j.id===edit);if(job)openJob(job);}if(remove&&confirm("Delete this application?")){store.jobs=store.jobs.filter(j=>j.id!==remove);renderJobs();renderOverview();scheduleSave();}});

function renderGoals(){
  $("goals-list").innerHTML=store.goals.map((g,i)=>`<div class="goal-row"><div><b>${escapeHtml(g.name)}</b><small>Target: ${g.target} this week</small></div><input type="number" min="0" max="9999" data-goal-target="${i}" value="${g.target}" aria-label="Target ${escapeHtml(g.name)}"><input type="number" min="0" max="9999" data-goal-actual="${i}" value="${g.actual}" aria-label="Actual ${escapeHtml(g.name)}"></div>`).join("");
  $("overview-goals").innerHTML=store.goals.map(g=>`<div class="goal-mini"><b>${g.actual}/${g.target}</b><span>${escapeHtml(g.name)}</span><div class="pipe-bar" style="margin-top:9px"><i style="width:${g.target?Math.min(100,g.actual/g.target*100):0}%"></i></div></div>`).join("");
}
$("save-goals").onclick=()=>{store.goals.forEach((g,i)=>{g.target=Math.max(0,Number(document.querySelector(`[data-goal-target="${i}"]`).value)||0);g.actual=Math.max(0,Number(document.querySelector(`[data-goal-actual="${i}"]`).value)||0);});renderGoals();scheduleSave();toast("Weekly goals saved.");};
$("save-review").onclick=()=>{store.review={good:$("review-good").value,improve:$("review-improve").value,next:$("review-next").value};scheduleSave();toast("Weekly reflection saved.");};

function renderOverview(){
  $("stat-apps").textContent=store.jobs.length;$("stat-interviews").textContent=store.jobs.filter(j=>["Interview","HR Round"].includes(j.status)).length;
  const counts={};statuses.forEach(s=>counts[s]=store.jobs.filter(j=>j.status===s).length);
  const shown=statuses.filter(s=>counts[s]>0);
  $("pipeline").innerHTML=shown.length?shown.map(s=>`<div class="pipe-row"><span>${s}</span><div class="pipe-bar"><i style="width:${store.jobs.length?counts[s]/store.jobs.length*100:0}%"></i></div><b>${counts[s]}</b></div>`).join(""):`<p class="muted">No applications yet. Add your first opportunity to see your pipeline.</p>`;
  renderDaily();renderGoals();
}
function renderAll(){
  renderDaily();renderRoadmap();renderJobs();renderGoals();renderOverview();
  $("review-good").value=store.review.good||"";$("review-improve").value=store.review.improve||"";$("review-next").value=store.review.next||"";
}
init();
