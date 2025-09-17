// leaderboardd.js - قراءة من leaderboards/{category} مع fallback
function renderLeaderCardSimple(rec, rank){
  var div = document.createElement("div");
  div.className = "feature-card";
  var name = rec.displayName || rec.email || rec.userId || "مستخدم";
  var score = rec.bestScore || rec.score || 0;
  div.innerHTML = "<div style='display:flex;justify-content:space-between;align-items:center'><div><strong>"+(rank+1)+". "+name+"</strong><div style='color:var(--muted)'>نقاط: "+score+"</div></div></div>";
  return div;
}

async function loadLeaders(category){
  var container = document.getElementById("leaders");
  var msg = document.getElementById("leaderMessage");
  container.innerHTML = "";
  msg.textContent = "جارِ التحميل...";
  if(!window.db){
    msg.textContent = "قاعدة البيانات غير مهيأة.";
    return;
  }
  try{
    if(!category || category === "all"){
      var snap = await db.collection("users").orderBy("totalScore","desc").limit(100).get();
      var arr = [];
      snap.forEach(function(doc){ arr.push(doc.data()); });
      if(!arr.length){ msg.textContent = "لا يوجد متصدرون بعد."; return; }
      msg.textContent = "";
      arr.forEach(function(u, idx){ container.appendChild(renderLeaderCardSimple(u, idx)); });
      return;
    }

    // read precomputed leaderboard doc
    var lbDoc = await db.collection("leaderboards").doc(category).get();
    if(lbDoc.exists){
      var data = lbDoc.data() || {};
      var top = Array.isArray(data.top) ? data.top.slice() : [];
      if(!top.length){
        msg.textContent = "لا توجد نتائج لهذه الفئة بعد.";
        return;
      }
      msg.textContent = "";
      top.slice(0,100).forEach(function(r, idx){ container.appendChild(renderLeaderCardSimple(r, idx)); });
      return;
    }

    // fallback: aggregate latest games client-side (slow, used only if no leaderboard doc)
    var gamesSnap = await db.collection("games").where("category","==",category).orderBy("score","desc").limit(1000).get();
    var games = [];
    gamesSnap.forEach(function(doc){ var d = doc.data(); d.id = doc.id; games.push(d); });
    if(!games.length){ msg.textContent = "لا توجد نتائج لهذه الفئة بعد."; return; }
    var map = {};
    games.forEach(function(g){
      var key = g.userId || ("guest_" + (g.displayName || g.createdAt || Math.random()));
      var prev = map[key];
      if(!prev || (g.score || 0) > (prev.bestScore || 0)){
        map[key] = {
          userId: g.userId || null,
          displayName: g.displayName || ("زائر"),
          bestScore: g.score || 0,
          lastPlayed: g.createdAt || null
        };
      }
    });
    var list = Object.keys(map).map(function(k){ return map[k]; });
    list.sort(function(a,b){ return (b.bestScore||0) - (a.bestScore||0); });
    msg.textContent = "";
    list.slice(0,100).forEach(function(r, idx){ container.appendChild(renderLeaderCardSimple(r, idx)); });
  }catch(e){
    msg.textContent = "فشل تحميل المتصدرين.";
    console.warn("leaderboardd load error", e && e.message ? e.message : e);
  }
}

document.addEventListener("DOMContentLoaded", function(){
  var urlParams = new URLSearchParams(window.location.search || "");
  var categoryFromQuery = urlParams.get("category") || "all";
  var sel = document.getElementById("filterCategory");
  if(sel){
    sel.value = categoryFromQuery;
    sel.addEventListener("change", function(){ loadLeaders(sel.value); });
  }
  var refresh = document.getElementById("refreshBtn");
  if(refresh) refresh.addEventListener("click", function(){ loadLeaders(sel.value); });
  loadLeaders(categoryFromQuery);
});
