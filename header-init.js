(function(){
  function ensureToastRoot(){
    var root = document.getElementById("toastRoot");
    if(root) return root;
    root = document.createElement("div");
    root.id = "toastRoot";
    root.style.position = "fixed";
    root.style.top = "12px";
    root.style.right = "12px";
    root.style.zIndex = "9999";
    root.style.display = "flex";
    root.style.flexDirection = "column";
    root.style.gap = "8px";
    document.body.appendChild(root);
    return root;
  }
  function showToast(msg, type){
    var root = ensureToastRoot();
    var el = document.createElement("div");
    el.textContent = msg;
    el.style.padding = "10px 14px";
    el.style.borderRadius = "8px";
    el.style.color = "#fff";
    el.style.boxShadow = "0 4px 12px rgba(0,0,0,0.25)";
    el.style.background = type === "error" ? "#e74c3c" : type === "warn" ? "#f39c12" : "#2ecc71";
    root.appendChild(el);
    setTimeout(function(){ try{ root.removeChild(el); }catch(e){} }, 2500);
  }
  function basicUpdateHeader(user){
    var loginLink = document.getElementById("loginLink");
    var registerLink = document.getElementById("registerLink");
    var profileLink = document.getElementById("profileLink");
    var logoutLink = document.getElementById("logoutLink");
    var userNameEl = document.getElementById("userNameDisplay");
    if(user){
      try{ localStorage.setItem("uid", user.uid || ""); }catch(e){}
      if(loginLink) loginLink.style.display = "none";
      if(registerLink) registerLink.style.display = "none";
      if(profileLink){ profileLink.style.display = "inline-block"; profileLink.textContent = user.displayName || user.email || "ملفي"; }
      if(logoutLink){ logoutLink.style.display = "inline-block"; logoutLink.onclick = function(e){ e.preventDefault(); if(window.logoutUser) logoutUser(); } }
      if(userNameEl) userNameEl.textContent = user.displayName || user.email || "مستخدم";
    } else {
      try{ localStorage.removeItem("uid"); }catch(e){}
      if(loginLink) loginLink.style.display = "inline-block";
      if(registerLink) registerLink.style.display = "inline-block";
      if(profileLink) profileLink.style.display = "none";
      if(logoutLink) logoutLink.style.display = "none";
      if(userNameEl) userNameEl.textContent = "";
    }
  }

  document.addEventListener("DOMContentLoaded", function(){
    var apply = function(u){
      if(typeof window.updateHeaderForUser === "function"){ window.updateHeaderForUser(u); }
      else { basicUpdateHeader(u); }
      // Toggle friends search button
      try{
        var btn = document.getElementById("findFriendsBtn");
        if(btn){ btn.style.display = u ? "inline-block" : "none"; }
      }catch(e){}
      // Challenge notifications
      try{
        var bell = document.getElementById('challengeBell');
        var dot = document.getElementById('challengeDot');
        var dd = document.getElementById('challengeDropdown');
        if(u && bell && window.db){
          bell.style.display = 'block';
          bell.addEventListener('click', function(){ dd.classList.toggle('open'); });
          db.collection('challenges').where('to','==',u.uid).where('status','==','pending').orderBy('createdAt','desc').limit(10).onSnapshot(function(s){
            var count = s.size || 0;
            if(dot){ dot.textContent = count; dot.style.display = count? 'inline-block':'none'; }
            if(dd){ dd.innerHTML = ''; }
            s.forEach(function(doc){
              var d = doc.data();
              var item = document.createElement('div'); item.className='item';
              var left = document.createElement('div'); left.innerHTML = '<div style="color:#fff">تحدي من: '+(d.from||'-')+'</div><div class="meta">'+(d.category||'-')+' | '+(d.mode||'-')+'</div>';
              var right = document.createElement('div');
              var accept = document.createElement('button'); accept.className='btn btn-primary'; accept.textContent='قبول';
              var decline = document.createElement('button'); decline.className='btn btn-outline'; decline.textContent='رفض'; decline.style.marginInlineStart='6px';
              accept.addEventListener('click', function(){
                db.collection('challenges').doc(doc.id).set({ status:'accepted', acceptedAt:new Date() }, { merge:true }).then(function(){
                  localStorage.setItem('gameCategory', d.category||'general');
                  localStorage.setItem('gameMode', d.mode||'time_attack');
                  if(d.time){ localStorage.setItem('gameTime', d.time); }
                  localStorage.setItem('activeChallengeId', doc.id);
                  window.location.href = 'quiz.html';
                });
              });
              decline.addEventListener('click', function(){ db.collection('challenges').doc(doc.id).set({ status:'declined', declinedAt:new Date() }, { merge:true }); });
              right.appendChild(accept); right.appendChild(decline);
              item.appendChild(left); item.appendChild(right);
              if(dd){ dd.appendChild(item); }
            });
          });
        } else if(bell){ bell.style.display = 'none'; }
      }catch(e){}
    };
    if(window.auth && window.auth.onAuthStateChanged){
      window.auth.onAuthStateChanged(function(u){
        apply(u);
        // Guards: redirect unauthenticated users away from protected pages
        var body = document.body || document.documentElement;
        var requiresAuth = body && body.getAttribute("data-auth-required") === "true";
        var guestOnly = body && body.getAttribute("data-guest-only") === "true";
        if(requiresAuth && !u){
          var back = encodeURIComponent(window.location.pathname + window.location.search);
          window.location.href = "login.html?next=" + back;
        } else if(guestOnly && u){
          window.location.href = "index.html";
        }
        // Update lastPlayed when landing authenticated on index/profile
        try{
          if(u && window.db){
            var path = window.location.pathname || "";
            if(path.indexOf("index.html") !== -1 || path.indexOf("profile.html") !== -1){
              window.db.collection("users").doc(u.uid).set({ lastPlayed: new Date() }, { merge:true }).catch(function(){});
            }
          }
        }catch(e){}
      });
    } else {
      // Fallback to localStorage when auth not yet available on this page
      var uid = null; try{ uid = localStorage.getItem("uid"); }catch(e){}
      apply(uid ? { uid: uid } : null);
    }

    // Environment warning for file://
    try{
      if(location.protocol === "file:"){
        showToast("يفضّل تشغيل الموقع عبر localhost وليس file://", "warn");
      }
    }catch(e){}
  });
})();

