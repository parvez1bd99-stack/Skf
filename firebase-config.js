// ====== Firebase সেটআপ (সব পেজ এই ফাইল ব্যবহার করবে) ======
firebase.initializeApp({
  apiKey: "AIzaSyCxHW413geYwBqmqewZDh5Ki86IaKzseo8",
  authDomain: "skfproject-33c99.firebaseapp.com",
  projectId: "skfproject-33c99",
  storageBucket: "skfproject-33c99.firebasestorage.app",
  messagingSenderId: "262431374214",
  appId: "1:262431374214:web:c8de19c7b5155df55a4a07"
});
var db = firebase.firestore();

var WHATSAPP_NUMBER = "8801347527872";

var PRODUCTS = [
"Tems 20 mg","Tems 40 mg","Tems 80 mg","Tems A 40/5","Tems A 80/5","Tems Plus 40/12.5","Tems Plus 80/12.5",
"Cardobis 1.25 mg","Cardobis 2.5 mg","Cardobis 5 mg","Cardobis M 2.5/5","Cardobis M 5/5","Cardobis Plus 2.5/6.25","Cardobis Plus 5/6.25",
"Olmesta 10 mg","Olmesta 20 mg","Olmesta 40 mg","Olmesta M 20/5","Olmesta M 40/5","Olmesta Plus 20/12.5",
"Amlevo 2.5 mg","Amlevo 5 mg","Cilny 5 mg","Cilny 10 mg","Sympres 0.2 mg","Sympres 0.3 mg",
"Arnis 50","Arnis 100","Rivarox 2.5 mg","Rivarox 10 mg","Rivarox 15 mg","Rivarox 20 mg","GTN 2.6 SR","Noclog 75 mg","Cardimet MR 35 mg","Tolvan 15 mg",
"Enorin 40 mg","Enorin 60 mg","Enorin 80 mg","NoPlag 60 mg","NoPlag 90 mg","Dezide 50/25","Edenil","Sentix 0.5 mg","Sentix 1 mg","Sidopin 5 mg",
"Emazid 10 mg","Emazid 25 mg","Emazid L 10/5","Emazid L 25/5","Emazid M 5/500","Emazid M 12.5/500","Ligazid 5 mg",
"Ligazid M 2.5/500","Ligazid M 2.5/850","Ligazid M 2.5/1000","Vigamet 50/500","Vigamet 50/800",
"Glikazid 30 mg","Glikazid 60 mg","Glikazid 80 mg","Glunor 500 mg","Glunor 850 mg","Glunor 500 mg XR","Sitazid M 50/500","Insumin 500 mg",
"piozid 15mg","Tenazid 20mg","Ridiva 5mg","Ridiva 7.5mg","Tenalase 50mg injection","exoren 1.25mg","exoren 2.5mg","exoren 5mg",
"Zepter 2.5 mg","Zepter 5 mg","Zepter 7.5 mg","Aldorin 50 mg","Cifibet 100mg","surliv 150mg","surliv300mg","Duoliv 5mg","Duoliv 10mg",
"resmit 80mg","resmit 100mg","oroxat 20mg","oroxat 50mg","oroxat 100mg","hemocrit 3000 inj","hemocrit 5000 inj","hemocrit 2000inj",
"Dephos 500mg","Defalix 65 inj","Renfit 10mg","Renfit 20mg","Fericit 210mg","Vincet 5mg","creston 10mg","lipicon 10mg","cardon 50mg"
].map(function(p){ return p.trim(); });

function bn(n){ return String(n).replace(/\d/g, function(d){ return "০১২৩৪৫৬৭৮৯"[d]; }); }
function esc(s){ return String(s == null ? "" : s).replace(/[&<>"]/g, function(c){ return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]; }); }

// চলতি মাস (offset=0) বা গত মাস (offset=-1) — নতুন মাস শুরু হলে কয়েন নিজে থেকেই ০ হয়ে যায়
function monthKey(offset){
  var now = new Date();
  var d = new Date(now.getFullYear(), now.getMonth() + (offset || 0), 1);
  return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0");
}

function monthLabelBn(offset){
  var now = new Date();
  var d = new Date(now.getFullYear(), now.getMonth() + (offset || 0), 1);
  var m = ["জানুয়ারি","ফেব্রুয়ারি","মার্চ","এপ্রিল","মে","জুন","জুলাই","আগস্ট","সেপ্টেম্বর","অক্টোবর","নভেম্বর","ডিসেম্বর"];
  return m[d.getMonth()] + " " + bn(d.getFullYear());
}

function daysLeftInMonth(){
  var d = new Date();
  var lastDay = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
  return lastDay - d.getDate() + 1;
}

// কেমিস্ট লগইন সেশন
function getSession(){
  try { return JSON.parse(localStorage.getItem("chemist_session") || "null"); }
  catch(e){ return null; }
}
function setSession(u){ localStorage.setItem("chemist_session", JSON.stringify(u)); }
function clearSession(){ localStorage.removeItem("chemist_session"); }

// চলতি মাসের অর্জিত ও অপেক্ষমান কয়েন
async function getCoins(cid, mKey){
  var m = mKey || monthKey();
  var snap = await db.collection("orders").where("cid","==",cid).where("month","==",m).get();
  var earned = 0, pending = 0;
  snap.forEach(function(d){
    var o = d.data();
    if (o.status === "confirmed") earned += o.totalPoints || 0;
    else if (o.status === "pending") pending += o.totalPoints || 0;
  });
  return { earned: earned, pending: pending, balance: earned };
}

// ====== লোকাল ক্যাশ (Firestore রিড খরচ কমাতে) ======
// একবার ডাটা আনলে ফোনের localStorage-এ ৬ ঘন্টা জমা থাকে। ৬ ঘন্টা পর প্রথম ভিজিটে নতুন ডাটা আসে।
// ইন্টারনেট না থাকলে পুরোনো ক্যাশ থাকলে সেটাই দেখাবে।
var CACHE_TTL = 6 * 60 * 60 * 1000; // ৬ ঘন্টা (মিলিসেকেন্ড)

async function cachedFetch(key, fetchFn){
  var k = "dbcache_" + key, old = null;
  try { old = JSON.parse(localStorage.getItem(k) || "null"); } catch(e){ old = null; }
  if (old && old.t && (Date.now() - old.t) < CACHE_TTL) return old.d;
  try {
    var d = await fetchFn();
    try { localStorage.setItem(k, JSON.stringify({ t: Date.now(), d: d })); } catch(e){}
    return d;
  } catch(e){
    if (old) return old.d;   // অফলাইন/এরর হলে পুরোনো ক্যাশ
    throw e;
  }
}

// একটি ডকুমেন্ট (ক্যাশসহ) — ফেরত দেয় ঠিক db...get() এর মতো: .exists ও .data()
async function cachedDoc(col, id){
  var r = await cachedFetch("doc_" + col + "_" + id, async function(){
    var s = await db.collection(col).doc(id).get();
    return { exists: s.exists, data: s.exists ? s.data() : null };
  });
  return { exists: r.exists, data: function(){ return r.data; } };
}

// পুরো কালেকশন (ক্যাশসহ) — ফেরত দেয় .forEach(d => d.id, d.data())
async function cachedCol(col){
  var arr = await cachedFetch("col_" + col, async function(){
    var s = await db.collection(col).get(), out = [];
    s.forEach(function(d){ out.push({ id: d.id, data: d.data() }); });
    return out;
  });
  return { forEach: function(cb){ arr.forEach(function(x){ cb({ id: x.id, data: function(){ return x.data; } }); }); } };
}

// দরকার হলে ক্যাশ মুছে ফেলতে: clearDataCache()
function clearDataCache(){
  Object.keys(localStorage).forEach(function(k){ if (k.indexOf("dbcache_") === 0) localStorage.removeItem(k); });
}
