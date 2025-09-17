// auth.js
(function(){
  function setFieldError(id, msg){
    var el = document.getElementById(id);
    if(!el) return;
    el.textContent = msg || "";
    el.style.color = "#ff6b6b";
  }
  function clearFieldError(id){
    var el = document.getElementById(id);
    if(!el) return;
    el.textContent = "";
  }
  function showGlobalMessage(id, msg, isError){
    var el = document.getElementById(id);
    if(!el) return;
    el.textContent = msg || "";
    el.style.color = isError ? "#ff6b6b" : "#8be9a9";
  }
  function validateEmail(email){
    if(!email) return "اكتب البريد الإلكتروني";
    var re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if(!re.test(email)) return "البريد الإلكتروني غير صالح";
    return null;
  }
  function validatePassword(pw){
    if(!pw) return "اكتب كلمة المرور";
    if(pw.length < 8) return "كلمة المرور لازم تكون 8 أحرف على الأقل";
    return null;
  }
  function validateName(name){
    if(!name) return "اكتب الاسم الظاهر";
    if(name.length < 2) return "الاسم قصير جداً";
    return null;
  }
  function mapFirebaseError(err, context){
    var code = err && err.code ? err.code : "";
    ["regNameErr","regEmailErr","regPasswordErr","loginEmailErr","loginPasswordErr"].forEach(function(id){ clearFieldError(id); });
    var targetMsgId = context === "register" ? "registerMessage" : "loginMessage";
    switch(code){
      case "auth/invalid-email":
        if(context==="register") setFieldError("regEmailErr","البريد الإلكتروني غير صالح");
        else setFieldError("loginEmailErr","البريد الإلكتروني غير صالح");
        showGlobalMessage(targetMsgId,"البريد الإلكتروني غير صالح",true);
        break;
      case "auth/email-already-in-use":
        setFieldError("regEmailErr","هذا البريد مستخدم بالفعل");
        showGlobalMessage("registerMessage","هذا البريد مستخدم بالفعل. سجّل دخول أو استخدم بريد آخر",true);
        break;
      case "auth/weak-password":
        setFieldError("regPasswordErr","كلمة المرور ضعيفة");
        showGlobalMessage("registerMessage","كلمة المرور ضعيفة، جرّب طول أكبر أو أحرف مختلفة",true);
        break;
      case "auth/user-not-found":
        setFieldError("loginEmailErr","لا يوجد حساب بهذا البريد");
        showGlobalMessage("loginMessage","لا يوجد حساب بهذا البريد. سجّل أولاً.",true);
        break;
      case "auth/wrong-password":
        setFieldError("loginPasswordErr","كلمة المرور خاطئة");
        showGlobalMessage("loginMessage","كلمة المرور غير صحيحة",true);
        break;
      case "auth/popup-closed-by-user":
        showGlobalMessage("loginMessage","تم إغلاق نافذة Google قبل إتمام العملية",true);
        break;
      case "auth/popup-blocked":
      case "auth/cancelled-popup-request":
        showGlobalMessage("loginMessage","نافذة المصادقة محجوبة أو أُلغيت",true);
        break;
      case "auth/operation-not-allowed":
        showGlobalMessage(targetMsgId,"طريقة المصادقة غير مفعّلة في Firebase Console",true);
        break;
      default:
        showGlobalMessage(targetMsgId,err && err.message ? err.message : "حدث خطأ، حاول مرة أخرى",true);
        break;
    }
  }
  function setLoadingState(buttonId, isLoading, idleText, loadingText){
    var btn = document.getElementById(buttonId);
    if(!btn) return;
    if(isLoading){
      btn.setAttribute("data-prev-text", btn.textContent);
      btn.textContent = loadingText || btn.textContent;
      btn.disabled = true;
    } else {
      var prev = btn.getAttribute("data-prev-text");
      btn.textContent = idleText || prev || btn.textContent;
      btn.disabled = false;
    }
  }
  function updateHeaderForUser(user){
    var loginLink = document.getElementById("loginLink");
    var registerLink = document.getElementById("registerLink");
    var profileLink = document.getElementById("profileLink");
    var logoutLink = document.getElementById("logoutLink");
    var userNameEl = document.getElementById("userNameDisplay");
    if(user){
      localStorage.setItem("uid", user.uid);
      if(loginLink) loginLink.style.display = "none";
      if(registerLink) registerLink.style.display = "none";
      if(profileLink){ profileLink.style.display = "inline-block"; profileLink.textContent = user.displayName || "ملفي"; }
      if(logoutLink){ logoutLink.style.display = "inline-block"; logoutLink.onclick = function(e){ e.preventDefault(); logoutUser(); }; }
      if(userNameEl) userNameEl.textContent = user.displayName || user.email || "مستخدم";
    } else {
      localStorage.removeItem("uid");
      if(loginLink) loginLink.style.display = "inline-block";
      if(registerLink) registerLink.style.display = "inline-block";
      if(profileLink) profileLink.style.display = "none";
      if(logoutLink) logoutLink.style.display = "none";
      if(userNameEl) userNameEl.textContent = "";
    }
  }
  function registerUserFlow(name, email, password){
    clearFieldError("regNameErr");
    clearFieldError("regEmailErr");
    clearFieldError("regPasswordErr");
    showGlobalMessage("registerMessage","",false);
    var vname = validateName(name);
    var vemail = validateEmail(email);
    var vpass = validatePassword(password);
    if(vname){ setFieldError("regNameErr",vname); showGlobalMessage("registerMessage",vname,true); return Promise.reject(new Error(vname)); }
    if(vemail){ setFieldError("regEmailErr",vemail); showGlobalMessage("registerMessage",vemail,true); return Promise.reject(new Error(vemail)); }
    if(vpass){ setFieldError("regPasswordErr",vpass); showGlobalMessage("registerMessage",vpass,true); return Promise.reject(new Error(vpass)); }
    if(!window.auth) return Promise.reject(new Error("Firebase Auth غير مهيأ"));
    return auth.createUserWithEmailAndPassword(email, password).then(function(res){
      var user = res.user;
      return user.updateProfile({ displayName: name }).then(function(){
        if(window.db){
          return db.collection("users").doc(user.uid).set({
            uid: user.uid,
            email: user.email,
            displayName: name || null,
            createdAt: new Date(),
            totalScore: 0,
            bestScore: 0,
            playerId: (function(){ try{ return "p_" + (Math.random().toString().slice(2,8)); }catch(e){ return null; } })()
          }).then(function(){
            showGlobalMessage("registerMessage","تم إنشاء الحساب وجاري تحويلك للرئيسية...",false);
            setTimeout(function(){ window.location.href = "index.html"; }, 800);
            return user;
          });
        } else {
          showGlobalMessage("registerMessage","تم إنشاء الحساب وجاري تحويلك للرئيسية...",false);
          setTimeout(function(){ window.location.href = "index.html"; }, 800);
          return user;
        }
      });
    }).catch(function(err){ mapFirebaseError(err,"register"); throw err; });
  }
  function loginUserFlow(email, password){
    clearFieldError("loginEmailErr");
    clearFieldError("loginPasswordErr");
    showGlobalMessage("loginMessage","",false);
    var vemail = validateEmail(email);
    var vpass = validatePassword(password);
    if(vemail){ setFieldError("loginEmailErr",vemail); showGlobalMessage("loginMessage",vemail,true); return Promise.reject(new Error(vemail)); }
    if(vpass){ setFieldError("loginPasswordErr",vpass); showGlobalMessage("loginMessage",vpass,true); return Promise.reject(new Error(vpass)); }
    if(!window.auth) return Promise.reject(new Error("Firebase Auth غير مهيأ"));
    return auth.signInWithEmailAndPassword(email, password).then(function(res){
      var user = res.user;
      localStorage.setItem("uid", user.uid);
      updateHeaderForUser(user);
      showGlobalMessage("loginMessage","تم تسجيل الدخول. جاري التحويل...",false);
      setTimeout(function(){ window.location.href = "index.html"; }, 600);
      return user;
    }).catch(function(err){ mapFirebaseError(err,"login"); throw err; });
  }
  function loginWithGoogleFlow(){
    if(!window.auth) return Promise.reject(new Error("Firebase Auth غير مهيأ"));
    var provider = new firebase.auth.GoogleAuthProvider();
    return auth.signInWithPopup(provider).then(function(result){
      var credential = result.credential;
      var user = result.user;
      var info = result.additionalUserInfo || {};
      var isNewUser = !!info.isNewUser;
      if(isNewUser && window.db){
        db.collection("users").doc(user.uid).set({
          uid: user.uid,
          email: user.email,
          displayName: user.displayName || null,
          createdAt: new Date(),
          totalScore: 0,
          bestScore: 0,
          providers: user.providerData && user.providerData.map(function(p){ return p.providerId; }) || []
        }, { merge:true }).catch(function(){});
      } else if(window.db){
        db.collection("users").doc(user.uid).set({
          providers: user.providerData && user.providerData.map(function(p){ return p.providerId; }) || []
        }, { merge:true }).catch(function(){});
      }
      updateHeaderForUser(user);
      showGlobalMessage("loginMessage", isNewUser ? "تم التسجيل عبر Google. تم حفظ الحساب." : "تم تسجيل الدخول عبر Google.", false);
      setTimeout(function(){ window.location.href = "index.html"; }, 700);
      return { user: user, isNewUser: isNewUser, credential: credential };
    }).catch(function(err){ mapFirebaseError(err,"login"); throw err; });
  }
  function logoutUser(){
    if(!window.auth) return Promise.resolve();
    return auth.signOut().then(function(){
      localStorage.removeItem("uid");
      updateHeaderForUser(null);
      window.location.href = "index.html";
    }).catch(function(err){ console.warn("logout error", err); });
  }
  function resendVerificationEmail(email){
    if(!window.auth) return Promise.reject(new Error("Firebase Auth غير مهيأ"));
    return auth.signInWithEmailAndPassword(email, "temporary").then(function(){ return Promise.reject(new Error("unable")); }).catch(function(){
      var user = auth.currentUser;
      if(user){
        return user.sendEmailVerification().then(function(){ showGlobalMessage("loginMessage","أرسلنا رسالة تفعيل إلى بريدك",false); }).catch(function(e){ showGlobalMessage("loginMessage","فشل إرسال رسالة التفعيل",true); });
      } else {
        showGlobalMessage("loginMessage","سجّل الدخول أولاً لإعادة إرسال رسالة التفعيل",true);
        return Promise.reject(new Error("no-current-user"));
      }
    });
  }
  document.addEventListener("DOMContentLoaded", function(){
    // Capture ?next= param for post-auth redirect
    try{
      var params = new URLSearchParams(window.location.search);
      var next = params.get("next");
      if(next){ sessionStorage.setItem("nextUrl", next); }
    }catch(e){}
    if(window.auth){
      auth.onAuthStateChanged(function(u){ updateHeaderForUser(u); });
    } else {
      updateHeaderForUser(null);
    }
    var regForm = document.getElementById("registerForm");
    if(regForm){
      if(window.auth){
        showGlobalMessage("registerMessage","جاهز لإنشاء حساب جديد",false);
      }
      if(!window.auth){
        showGlobalMessage("registerMessage","خدمة Firebase غير مهيأة. أضف مفاتيح المشروع في الملف firebase-config.js",true);
        var regBtn = document.getElementById("registerBtn");
        if(regBtn) { regBtn.disabled = true; }
      }
      regForm.addEventListener("submit", function(e){
        e.preventDefault();
        var name = document.getElementById("regName").value.trim();
        var email = document.getElementById("regEmail").value.trim();
        var pass = document.getElementById("regPassword").value;
        showGlobalMessage("registerMessage","جاري إنشاء الحساب...",false);
        setLoadingState("registerBtn", true, null, "جاري المعالجة...");
        registerUserFlow(name,email,pass).then(function(){
          var target = null; try{ target = sessionStorage.getItem("nextUrl"); }catch(e){}
          if(target){ try{ sessionStorage.removeItem("nextUrl"); }catch(e){} window.location.href = target; return; }
        }).catch(function(err){
          setLoadingState("registerBtn", false);
        });
      });
    }
    var loginForm = document.getElementById("loginForm");
    if(loginForm){
      if(window.auth){
        showGlobalMessage("loginMessage","جاهز لتسجيل الدخول",false);
      }
      if(!window.auth){
        showGlobalMessage("loginMessage","خدمة Firebase غير مهيأة. أضف مفاتيح المشروع في الملف firebase-config.js",true);
        var loginBtn = document.getElementById("loginBtn");
        if(loginBtn) { loginBtn.disabled = true; }
      }
      loginForm.addEventListener("submit", function(e){
        e.preventDefault();
        var email = document.getElementById("loginEmail").value.trim();
        var pass = document.getElementById("loginPassword").value;
        showGlobalMessage("loginMessage","جاري التحقق...",false);
        setLoadingState("loginBtn", true, null, "جاري تسجيل الدخول...");
        loginUserFlow(email,pass).then(function(){
          var target = null; try{ target = sessionStorage.getItem("nextUrl"); }catch(e){}
          if(target){ try{ sessionStorage.removeItem("nextUrl"); }catch(e){} window.location.href = target; return; }
        }).catch(function(){
          setLoadingState("loginBtn", false);
        });
      });
      var googleBtn = document.getElementById("googleLoginBtn");
      if(googleBtn){
        googleBtn.addEventListener("click", function(){
          showGlobalMessage("loginMessage","جاري فتح نافذة Google...",false);
          loginWithGoogleFlow().catch(function(){});
        });
      }
    }
    var logoutLink = document.getElementById("logoutLink");
    if(logoutLink) logoutLink.addEventListener("click", function(e){ e.preventDefault(); logoutUser(); });

    // Auto-redirect authenticated users away from login/register
    if(window.auth){
      auth.onAuthStateChanged(function(u){
        var onLogin = !!document.getElementById("loginForm");
        var onRegister = !!document.getElementById("registerForm");
        if(u && (onLogin || onRegister)){
          window.location.href = "index.html";
        }
      });
    }
  });
  window.registerUserFlow = registerUserFlow;
  window.loginUserFlow = loginUserFlow;
  window.loginWithGoogleFlow = loginWithGoogleFlow;
  window.logoutUser = logoutUser;
  window.resendVerificationEmail = resendVerificationEmail;
})();
