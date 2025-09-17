var presetBackgrounds = [
  "assets/images/bg-tech.jpg",
  "assets/images/bg-history.jpg",
  "assets/images/bg-sports.jpg",
  "assets/images/bg-default.jpg"
];
function ensureAuthThen(callback){
  if(window.auth){
    if(auth.currentUser){
      callback(auth.currentUser);
    }else{
      auth.onAuthStateChanged(function(u){ if(u) callback(u); else window.location.href="login.html"; });
    }
  }else{
    window.location.href = "login.html";
  }
}
function renderProfile(userDoc){
  document.getElementById("profileName").textContent = userDoc.displayName || "مستخدم";
  document.getElementById("profileEmail").textContent = userDoc.email || "-";
  document.getElementById("profileTotal").textContent = userDoc.totalScore || 0;
  document.getElementById("profileBest").textContent = userDoc.bestScore || 0;
  var iq = userDoc.iqEstimate || userDoc.iq || null;
  document.getElementById("profileIQ").textContent = iq ? iq : "-";
}
function setUserBackground(url){
  var uid = auth.currentUser.uid;
  db.collection("users").doc(uid).set({ backgroundUrl: url }, { merge:true }).then(function(){
    document.getElementById("previewBox").style.backgroundImage = "url('"+url+"')";
    document.getElementById("previewBox").style.backgroundSize = "cover";
  });
}
document.addEventListener("DOMContentLoaded",function(){
  var bgList = document.getElementById("bgList");
  presetBackgrounds.forEach(function(url){
    var b = document.createElement("button");
    b.className = "cat-btn";
    b.style.padding = "6px";
    b.style.minWidth = "120px";
    b.style.backgroundImage = "url('"+url+"')";
    b.style.backgroundSize = "cover";
    b.style.backgroundPosition = "center";
    b.addEventListener("click",function(){ ensureAuthThen(function(user){ setUserBackground(url); }); });
    bgList.appendChild(b);
  });
  var logoutLink = document.getElementById("logoutLink");
  if(logoutLink) logoutLink.addEventListener("click",function(e){ e.preventDefault(); if(window.auth) auth.signOut().then(function(){ localStorage.removeItem("uid"); window.location.href="index.html"; }); });
  ensureAuthThen(function(user){
    var uid = user.uid;
    db.collection("users").doc(uid).onSnapshot(function(docSnap){
      if(docSnap.exists){
        var data = docSnap.data();
        renderProfile(Object.assign({email:user.email,displayName:user.displayName},data));
        if(data.backgroundUrl){
          document.getElementById("previewBox").style.backgroundImage = "url('"+data.backgroundUrl+"')";
          document.getElementById("previewBox").style.backgroundSize = "cover";
        }
      }else{
        db.collection("users").doc(uid).set({ uid:uid, email:user.email, displayName:user.displayName || null, totalScore:0, bestScore:0 });
      }
    });
  });
});
