document.addEventListener("DOMContentLoaded", function(){
  var info = document.getElementById("adminInfo");
  function setInfo(text){ if(info) info.textContent = text; }

  if(!window.auth || !window.db){
    setInfo("Firebase غير مُهيأ. تأكد من ملف firebase-config.js.");
    return;
  }

  auth.onAuthStateChanged(function(user){
    if(!user){
      setInfo("لم تقم بتسجيل الدخول. الرجاء تسجيل الدخول بحساب أدمين.");
      return;
    }
    user.getIdTokenResult().then(function(idTokenResult){
      var isAdmin = !!(idTokenResult && idTokenResult.claims && idTokenResult.claims.admin);
      if(!isAdmin){
        setInfo("المستخدم مسجّل لكن ليس أدمين. لتفعيل التحرير، منح المستخدم صلاحية admin عبر service account.");
      } else {
        setInfo("تم التحقّق: لديك صلاحيات الأدمين. يمكنك الفحص والتعديل.");
      }
    }).catch(function(){
      setInfo("حدث خطأ أثناء جلب صلاحيات المستخدم.");
    });
  });

  async function renderReport(reportObj){
    var container = document.getElementById("mismatchReport");
    container.innerHTML = "";
    var keys = Object.keys(reportObj || {});
    if(!keys.length){
      container.innerHTML = "<div>لا توجد مشاكل واضحة في التصنيف.</div>";
      return;
    }
    keys.forEach(function(cat){
      var sec = document.createElement("div");
      sec.style.marginBottom = "18px";
      var h = document.createElement("h3");
      h.textContent = "فئة: " + cat + " (عدد المشكوك فيها: " + reportObj[cat].length + ")";
      sec.appendChild(h);
      reportObj[cat].forEach(function(q){
        var card = document.createElement("div");
        card.className = "feature-card";
        card.style.marginBottom = "8px";
        var title = document.createElement("div");
        title.innerHTML = "<strong>" + (q.text || q.question || "(نص غير متوفر)") + "</strong>";
        var meta = document.createElement("div");
        meta.style.color = "var(--muted)";
        meta.textContent = "المعرف: " + (q.id || "(no-id)") + " | category:" + (q.category||q.cat||"") + " | tags: " + (Array.isArray(q.tags)? q.tags.join(", ") : (q.tags||""));
        var editRow = document.createElement("div");
        editRow.style.marginTop = "8px;display:flex;gap:8px";
        var inpCat = document.createElement("input");
        inpCat.value = q.category || "";
        inpCat.style.padding = "6px";
        inpCat.style.marginRight = "8px";
        var inpTags = document.createElement("input");
        inpTags.value = Array.isArray(q.tags)? q.tags.join(",") : (q.tags || "");
        inpTags.style.padding = "6px";
        var saveBtn = document.createElement("button");
        saveBtn.className = "btn btn-primary";
        saveBtn.textContent = "حفظ التعديل";
        saveBtn.addEventListener("click", function(){
          saveEdits(q, inpCat.value.trim(), inpTags.value.split(",").map(function(s){ return s.trim(); }).filter(Boolean));
        });
        card.appendChild(title);
        card.appendChild(meta);
        var br = document.createElement("div");
        br.style.marginTop = "8px";
        br.appendChild(inpCat);
        br.appendChild(inpTags);
        br.appendChild(saveBtn);
        card.appendChild(br);
        sec.appendChild(card);
      });
      container.appendChild(sec);
    });
  }

  async function saveEdits(q, newCategory, newTags){
    if(!auth.currentUser) { alert("سجّل الدخول أولاً"); return; }
    var id = q.id;
    if(!id){ alert("لا يمكن تحديث سؤال بدون معرف"); return; }
    try{
      await db.collection("questions").doc(id).update({ category: newCategory, tags: newTags });
      alert("تم حفظ التعديل للسؤال: " + (q.id || ""));
    }catch(e){
      alert("فشل الحفظ. تأكد من صلاحيات الكتابة. " + (e && e.message? e.message : ""));
    }
  }

  document.getElementById("btnScan").addEventListener("click", async function(){
    setInfo("جارِ فحص الأسئلة المشتبه بها...");
    try{
      if(window.findCategoryMismatches){
        var report = await window.findCategoryMismatches();
        await renderReport(report);
        setInfo("انتهى الفحص. راجع النتائج أعلاه.");
      } else {
        setInfo("وظائف الفحص غير متاحة محليًا. سأجلب بعض الأسئلة من Firestore لفحص سريع.");
        var cats = Object.keys(window.allowedCategoryMap || {});
        var report = {};
        for(var i=0;i<cats.length;i++){
          var c = cats[i];
          try{
            var snap = await db.collection("questions").where("category","==",c).limit(200).get();
            var arr = [];
            snap.forEach(function(doc){ var d = doc.data(); d.id = doc.id; arr.push(d); });
            var mism = arr.filter(function(q){ return !window.questionMatchesCategory(q, c); });
            if(mism.length) report[c] = mism;
          }catch(e){}
        }
        await renderReport(report);
        setInfo("انتهى الفحص (من Firestore).");
      }
    }catch(e){
      setInfo("وقع خطأ أثناء الفحص: " + (e && e.message? e.message : ""));
    }
  });

  document.getElementById("btnLoadAll").addEventListener("click", async function(){
    setInfo("جار تحميل أسئلة (مقتصرة على 500 سؤال/فئة لعرض مبدئي)...");
    try{
      var cats = Object.keys(window.allowedCategoryMap || {});
      var all = {};
      for(var i=0;i<cats.length;i++){
        var c = cats[i];
        var snap = await db.collection("questions").where("category","==",c).limit(500).get();
        var arr = [];
        snap.forEach(function(doc){ var d = doc.data(); d.id = doc.id; arr.push(d); });
        all[c] = arr;
      }
      await renderReport(all);
      setInfo("انتهى التحميل.");
    }catch(e){
      setInfo("فشل تحميل الأسئلة: " + (e && e.message? e.message : ""));
    }
  });

});
