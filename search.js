(function(){
  function renderUser(res, container){
    var card = document.createElement("div");
    card.className = "feature-card";
    card.style.marginTop = "8px";
    var name = document.createElement("div");
    name.textContent = (res.displayName || "-") + " (" + (res.username || res.playerId || "-") + ")";
    var score = document.createElement("div");
    score.style.color = "var(--muted)";
    score.textContent = "أفضل نتيجة: " + (res.bestScore||0) + " | IQ: " + (res.iqEstimate||"-");
    var actions = document.createElement("div");
    actions.style.marginTop = "8px";
    var addBtn = document.createElement("button"); addBtn.className = "btn btn-outline"; addBtn.textContent = "أضف صديق";
    var msgBtn = document.createElement("button"); msgBtn.className = "btn btn-primary"; msgBtn.style.marginInlineStart = "8px"; msgBtn.textContent = "أرسل رسالة";
    var chalBtn = document.createElement("button"); chalBtn.className = "btn btn-outline"; chalBtn.style.marginInlineStart = "8px"; chalBtn.textContent = "تحدّي";
    addBtn.addEventListener("click", function(){ sendFriendRequest(res.uid); });
    msgBtn.addEventListener("click", function(){ promptAndSendMessage(res.uid); });
    chalBtn.addEventListener("click", function(){ startChallengeSetup(res.uid); });
    actions.appendChild(addBtn); actions.appendChild(msgBtn); actions.appendChild(chalBtn);
    card.appendChild(name); card.appendChild(score); card.appendChild(actions);
    container.appendChild(card);
  }
  function startChallengeSetup(targetUid){
    try{ localStorage.setItem('challengeWith', targetUid); }catch(e){}
    window.location.href = 'game-selection.html?challengeWith=' + encodeURIComponent(targetUid);
  }
  function sendFriendRequest(targetUid){
    if(!window.db || !window.auth || !auth.currentUser) return;
    var uid = auth.currentUser.uid;
    var req = { from: uid, to: targetUid, status: "pending", createdAt: new Date() };
    db.collection("friendRequests").add(req).then(function(){
      try{ window.showToast && window.showToast("تم إرسال طلب الصداقة","success"); }catch(e){}
    }).catch(function(){});
  }
  function promptAndSendMessage(targetUid){
    if(!window.db || !window.auth || !auth.currentUser) return;
    var text = prompt("اكتب رسالتك:");
    if(!text) return;
    var uid = auth.currentUser.uid;
    var msg = { from: uid, to: targetUid, text: text, createdAt: new Date() };
    db.collection("messages").add(msg).then(function(){
      try{ window.showToast && window.showToast("تم إرسال الرسالة","success"); }catch(e){}
    }).catch(function(){});
  }
  function doSearch(){
    var input = document.getElementById("q");
    var q = (input.value||"").trim();
    var results = document.getElementById("results");
    results.innerHTML = "";
    if(!q){ return; }
    if(!window.db){ results.textContent = "لا يمكن البحث الآن"; return; }
    var show = function(arr){ arr.forEach(function(doc){ renderUser(doc, results); }); if(!arr.length){ results.textContent = "لا توجد نتائج"; } };
    var promises = [];
    // Exact by playerId
    promises.push(db.collection("users").where("playerId","==",q).limit(5).get().then(function(s){ var r=[]; s.forEach(function(d){ var v=d.data(); v.uid=d.id; r.push(v); }); return r; }));
    // Exact by username
    promises.push(db.collection("users").where("username","==",q.toLowerCase()).limit(5).get().then(function(s){ var r=[]; s.forEach(function(d){ var v=d.data(); v.uid=d.id; r.push(v); }); return r; }));
    // Display name prefix
    promises.push(db.collection("users").orderBy("displayName").startAt(q).endAt(q+"\uf8ff").limit(5).get().then(function(s){ var r=[]; s.forEach(function(d){ var v=d.data(); v.uid=d.id; r.push(v); }); return r; }).catch(function(){ return []; }));
    Promise.all(promises).then(function(all){
      var map={}; var merged=[];
      all.flat().forEach(function(u){ if(map[u.uid]) return; map[u.uid]=1; merged.push(u); });
      show(merged);
    }).catch(function(){ results.textContent = "حدث خطأ في البحث"; });
  }
  document.addEventListener("DOMContentLoaded", function(){
    var s = document.getElementById("searchBtn"); if(s) s.addEventListener("click", doSearch);
    var c = document.getElementById("clearBtn"); if(c) c.addEventListener("click", function(){ var input=document.getElementById("q"); input.value=""; document.getElementById("results").innerHTML=""; });
    var input = document.getElementById("q"); if(input) input.addEventListener("keydown", function(e){ if(e.key==="Enter"){ e.preventDefault(); doSearch(); } });
  });
})();


