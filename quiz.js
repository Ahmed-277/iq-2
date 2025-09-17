// quiz.js
var selectedCategory = localStorage.getItem("gameCategory") || localStorage.getItem("selectedCategory") || "technology";
var selectedMode = localStorage.getItem("gameMode") || "time_attack";
var totalTime = parseInt(localStorage.getItem("gameTime") || "60", 10);

var questionsPool = [];
var currentIndex = 0;
var score = 0;
var correctCount = 0;
var streak = 0;
var answersLog = [];
var timeLeft = totalTime;
var timerInterval = null;
var basePointsMap = { easy: 10, medium: 20, hard: 35 };
var animMap = {
  technology:"assets/animations/technology.json",
  sports:"assets/animations/sports.json",
  history:"assets/animations/history.json",
  science:"assets/animations/science.json",
  geography:"assets/animations/geography.json",
  literature:"assets/animations/literature.json",
  math:"assets/animations/math.json",
  religion:"assets/animations/religion.json",
  politics:"assets/animations/politics.json",
  general:"assets/animations/general.json"
};
var catBadges = {
  technology:"💻",
  sports:"🏆",
  history:"🏺",
  science:"🔬",
  geography:"🗺️",
  literature:"📚",
  math:"➗",
  religion:"🕋",
  politics:"🏛️",
  general:"⭐"
};

function shuffleArray(a){
  for(var i=a.length-1;i>0;i--){ var j=Math.floor(Math.random()*(i+1)); var t=a[i]; a[i]=a[j]; a[j]=t; }
  return a;
}

function updateScore(){ var el=document.getElementById("scoreVal"); if(el) el.textContent = score; }
function updateTime(){ var el=document.getElementById("timeLeft"); if(el) el.textContent = timeLeft; }
function flash(el, cls){ try{ if(!el) return; el.classList.add(cls); setTimeout(function(){ el.classList.remove(cls); }, 600); }catch(e){} }

function startTimer(){ updateTime(); timerInterval = setInterval(function(){ timeLeft--; updateTime(); if(timeLeft<=0) endRound(); },1000); }
function stopTimer(){ if(timerInterval){ clearInterval(timerInterval); timerInterval = null; } }

function loadAnimation(cat){
  try{
    var box=document.getElementById("animBox");
    if(!box) return; box.innerHTML="";
    // Use the provided working man animation during answering time
    var path = 'working man.json';
    lottie.loadAnimation({container:box,renderer:"svg",loop:true,autoplay:true,path:path});
  }catch(e){}
}

function applyCategoryTheme(cat){
  try{ document.body.setAttribute("data-cat", cat); }catch(e){}
  var header=document.getElementById("questionHeader");
  if(header){ header.style.borderBottom = "1px solid rgba(255,255,255,0.06)"; }
  var card=document.getElementById("questionCard");
  if(card){ card.classList.add("themable"); }
  var badge=document.getElementById("catBadge");
  if(badge){ badge.textContent = catBadges[cat] || "⭐"; }
}

function renderHints(q){
  var card=document.getElementById("questionCard");
  if(!card) return;
  var prev=document.getElementById("hintsContainer");
  if(prev) prev.remove();
  var c=document.createElement("div");
  c.id="hintsContainer";
  c.style.marginTop="10px";
  var b1=document.createElement("button");
  b1.className="btn btn-outline";
  b1.textContent="50/50 (-3)";
  b1.addEventListener("click", function(){ use5050(q); });
  var b2=document.createElement("button");
  b2.className="btn btn-outline";
  b2.textContent="كشف حرف (-2)";
  b2.addEventListener("click", function(){ useReveal(q); });
  c.appendChild(b1);
  c.appendChild(b2);
  card.appendChild(c);
}

function use5050(q){
  if(!q || q.type!=="mcq") return;
  var box=document.getElementById("optionsBox");
  if(!box) return;
  var buttons=Array.prototype.slice.call(box.querySelectorAll(".option-btn"));
  var correctIndex=q.answer;
  var others=buttons.filter(function(b){ return parseInt(b.getAttribute("data-index"),10)!==correctIndex; });
  shuffleArray(others);
  var toHide=Math.max(0, others.length - 1);
  for(var i=0;i<toHide;i++) others[i].style.visibility="hidden";
  score=Math.max(0, score-3);
  updateScore();
}

function useReveal(q){
  if(!q || q.type!=="short") return;
  var box=document.getElementById("optionsBox");
  if(!box) return;
  var input=box.querySelector("input");
  if(!input) return;
  var answer=(q.answerText||"").toString();
  if(!answer) return;
  var revealed=input.getAttribute("data-revealed")||"";
  var nextIndex=revealed.length;
  if(nextIndex>=answer.length) return;
  var nextChar=answer[nextIndex];
  input.value=input.value + nextChar;
  input.setAttribute("data-revealed", revealed + nextChar);
  score=Math.max(0, score-2);
  updateScore();
}

function handleAnswer(given){
  var q=questionsPool[currentIndex];
  if(!q) return;
  var correct=false;
  if(q.type==="mcq" || q.type==="image" || q.type==="audio"){
    correct = parseInt(given,10) === parseInt(q.answer,10);
  } else if(q.type==="truefalse"){
    correct = !!given === !!q.answer;
  } else if(q.type==="short"){
    var g=(given||"").toString().trim().toLowerCase();
    var a=(q.answerText||"").toString().trim().toLowerCase();
    correct = g && a && g === a;
  }
  var box=document.getElementById("optionsBox");
  var el=null;
  if(box) el = box.querySelector(".option-btn[data-index='" + given + "']") || box.querySelector(".option-input") || box;
  if(correct){
    var diff=q.difficulty || "easy";
    var base = basePointsMap[diff] || 10;
    var speedFactor = 1 + Math.max(0, Math.floor(timeLeft / Math.max(1, totalTime)));
    var gain = Math.round(base * speedFactor) + (streak >= 3 ? 5 : 0);
    score += gain;
    correctCount++;
    streak++;
    flash(el, "flash-correct");
  } else {
    streak = 0;
    flash(el, "flash-wrong");
    if(selectedMode === "survival"){ endRound(); return; }
  }
  try{
    answersLog.push({
      index: currentIndex,
      id: q.id || (q.text || "").slice(0,32),
      text: q.text,
      type: q.type,
      options: q.options || null,
      correctAnswerIndex: typeof q.answer === "number" ? q.answer : null,
      correctAnswerText: q.type === "short" ? (q.answerText || "") : (typeof q.answer === "number" && q.options ? q.options[q.answer] : ""),
      userGivenIndex: (typeof given === "number" ? given : null),
      userGivenText: (typeof given === "string" ? given : (typeof given === "boolean" ? (given?"صح":"خطأ") : (typeof given === "number" && q.options ? q.options[given] : ""))),
      isCorrect: !!correct,
      difficulty: q.difficulty || "easy",
      explanation: q.explanation || ""
    });
  }catch(e){}
  updateScore();
  currentIndex++;
  if(currentIndex >= questionsPool.length) endRound(); else renderQuestion();
}

function renderQuestion(){
  var q = questionsPool[currentIndex];
  if(!q){ endRound(); return; }
  var qText=document.getElementById("questionText");
  if(qText) qText.textContent = (currentIndex+1) + ". " + q.text;
  var box=document.getElementById("optionsBox");
  if(!box) return;
  box.innerHTML = "";
  if(q.type==="mcq"){
    var opts = q.options ? q.options.slice() : [];
    // Shuffle options to vary each render
    var mapping = opts.map(function(v,i){ return { i:i, v:v }; });
    shuffleArray(mapping);
    q._optionMapping = mapping; // store mapping for report if needed
    mapping.forEach(function(entry){
      var btn=document.createElement("button");
      btn.className="btn option-btn";
      btn.style.width="100%";
      btn.textContent=entry.v;
      btn.setAttribute("data-index", entry.i);
      btn.addEventListener("click", function(){ handleAnswer(entry.i); });
      box.appendChild(btn);
    });
  } else if(q.type==="truefalse"){
    var bt=document.createElement("button"); bt.className="btn option-btn"; bt.style.width="100%"; bt.textContent="صح"; bt.addEventListener("click", function(){ handleAnswer(true); });
    var bf=document.createElement("button"); bf.className="btn option-btn"; bf.style.width="100%"; bf.textContent="خطأ"; bf.addEventListener("click", function(){ handleAnswer(false); });
    box.appendChild(bt); box.appendChild(bf);
  } else if(q.type==="short"){
    var input=document.createElement("input"); input.type="text"; input.className="option-input"; input.style.width="100%"; input.placeholder="اكتب إجابتك"; input.setAttribute("data-revealed","");
    var sub=document.createElement("button"); sub.className="btn btn-primary"; sub.textContent="إرسال"; sub.addEventListener("click", function(){ handleAnswer(input.value.trim()); });
    box.appendChild(input); box.appendChild(sub);
  } else if(q.type==="image"){
    var img=document.createElement("img"); img.src=q.imageUrl||""; img.style.maxWidth="100%"; img.style.borderRadius="8px"; box.appendChild(img);
    if(q.options && q.options.length){ q.options.forEach(function(opt,i){ var btn=document.createElement("button"); btn.className="btn option-btn"; btn.style.width="100%"; btn.textContent=opt; btn.setAttribute("data-index", i); btn.addEventListener("click", function(){ handleAnswer(i); }); box.appendChild(btn); }); }
  } else if(q.type==="audio"){
    var audio=document.createElement("audio"); audio.controls=true; audio.src=q.audioUrl||""; box.appendChild(audio);
    if(q.options && q.options.length){ q.options.forEach(function(opt,i){ var btn=document.createElement("button"); btn.className="btn option-btn"; btn.style.width="100%"; btn.textContent=opt; btn.setAttribute("data-index", i); btn.addEventListener("click", function(){ handleAnswer(i); }); box.appendChild(btn); }); }
  }
  var scoreEl=document.getElementById("scoreVal"); if(scoreEl) scoreEl.textContent = score;
  var progress=document.getElementById("progressInfo"); if(progress) progress.textContent = "السؤال " + (currentIndex+1) + " من " + questionsPool.length;
  renderHints(q);
}

function endRound(){
  stopTimer();
  var card=document.getElementById("questionCard");
  var res=document.getElementById("resultBox");
  if(card) card.style.display="none";
  if(res) res.style.display="block";
  var fs=document.getElementById("finalScore"); if(fs) fs.textContent = score;
  var cc=document.getElementById("correctCount"); if(cc) cc.textContent = correctCount;
  // Compute grade and IQ-like estimate (fun metric)
  var total = questionsPool.length;
  var accuracy = total ? (correctCount/total) : 0;
  var grade = "ضعيف";
  if(score >= 800 || accuracy >= 0.9) grade = "ممتاز";
  else if(score >= 500 || accuracy >= 0.75) grade = "جيد جدًا";
  else if(score >= 300 || accuracy >= 0.6) grade = "جيد";
  else if(score >= 150 || accuracy >= 0.45) grade = "مقبول";
  var iq = Math.max(80, Math.min(150, Math.round(100 + (accuracy - 0.5) * 100 + streak)));
  var gradeEl=document.getElementById("finalGrade"); if(gradeEl) gradeEl.textContent = grade + " (دقة " + Math.round(accuracy*100) + "%)";
  var iqEl=document.getElementById("iqEstimate"); if(iqEl) iqEl.textContent = iq;
  // Build detailed report after finish
  try{
    var rep = document.getElementById("detailedReport");
    if(rep){
      var html = "<h4 style=\"margin:12px 0\">ملخص الأسئلة</h4>";
      html += "<div style=\"display:grid;gap:8px\">";
      answersLog.forEach(function(a,idx){
        var isC = a.isCorrect;
        var color = isC ? "#22c55e" : "#ef4444";
        var given = a.userGivenText || (typeof a.userGivenIndex === "number" && a.options ? a.options[a.userGivenIndex] : "");
        html += "<div class=\"feature-card\" style=\"padding:12px;border:1px solid rgba(255,255,255,0.06)\">"+
          "<div style=\"display:flex;justify-content:space-between;align-items:center;margin-bottom:6px\">"+
          "<div style=\"color:#e6eef8\">"+(idx+1)+". "+(a.text||"")+"</div>"+
          "<div style=\"font-weight:700;color:"+color+"\">"+(isC?"صح":"خطأ")+"</div>"+
          "</div>"+
          (a.type!=="short"?("<div style=\"color:var(--muted)\">إجابتك: "+(given||"-")+"</div>"):("<div style=\"color:var(--muted)\">إجابتك: "+(given||"-")+"</div>"))+
          "<div style=\"color:#9fe6b8\">الإجابة الصحيحة: "+(a.correctAnswerText || (typeof a.correctAnswerIndex === "number" && a.options ? a.options[a.correctAnswerIndex] : ""))+"</div>"+
          (a.explanation? ("<div style=\"margin-top:6px;color:var(--muted)\">تفسير: "+a.explanation+"</div>") : "")+
        "</div>";
      });
      html += "</div>";
      rep.innerHTML = html;
      rep.classList.add("reveal");
      setTimeout(function(){ rep.classList.add("visible"); }, 50);
    }
  }catch(e){}
  saveGameResult().then(function(){
    // ضع رابط المتصدرين مع باراميتر الفئة لكي يعرض per-category
    var view = document.getElementById("viewLeaderboard");
    if(view) view.href = "leaderboardd.html?category=" + encodeURIComponent(selectedCategory);
  }).catch(function(){});
}

function saveGameResult(){
  return new Promise(function(resolve){
    try{
      var payload = {
        category: selectedCategory,
        mode: selectedMode,
        timeAllocated: totalTime,
        timeLeft: timeLeft,
        score: score,
        correctCount: correctCount,
        iqEstimate: (function(){
          var total = questionsPool.length;
          var accuracy = total ? (correctCount/total) : 0;
          return Math.max(80, Math.min(150, Math.round(100 + (accuracy - 0.5) * 100 + streak)));
        })(),
        questionsCount: questionsPool.length,
        createdAt: new Date()
      };
      var uid = localStorage.getItem("uid") || (window.auth && window.auth.currentUser && window.auth.currentUser.uid) || null;
      var displayName = (window.auth && window.auth.currentUser && window.auth.currentUser.displayName) || null;
      if(uid) payload.userId = uid;
      if(displayName) payload.displayName = displayName;
      if(window.db){
        db.collection("games").add(payload).then(function(ref){
          try{
            if(uid){
              var userRef = db.collection("users").doc(uid);
              db.runTransaction(function(tx){
                return tx.get(userRef).then(function(snap){
                  var prev = snap.exists ? snap.data() : { totalScore:0, bestScore:0 };
                  var newTotal = (prev.totalScore||0) + score;
                  var newBest = Math.max(prev.bestScore||0, score);
                  var nextIq = (function(){ var prevIq = prev.iqEstimate || 0; if(!prevIq) return payload.iqEstimate; return Math.round((prevIq*4 + payload.iqEstimate)/5); })();
                  tx.set(userRef, { totalScore: newTotal, bestScore: newBest, lastPlayed: new Date(), iqEstimate: nextIq }, { merge:true });
                });
              }).catch(function(){});
            }
          }catch(e){}
          resolve();
        }).catch(function(e){
          console.warn("save game failed", e && e.message ? e.message : e);
          resolve();
        });
      } else {
        resolve();
      }
    } catch(e){ console.warn("saveGameResult error", e && e.message ? e.message : e); resolve(); }
  });
}

document.addEventListener("DOMContentLoaded", async function(){
  var raw = await window.loadQuestions(selectedCategory, 2000);
  questionsPool = Array.isArray(raw) ? raw.slice() : [];
  if(!questionsPool.length){
    var rawGen = await window.loadQuestions("general", 2000);
    questionsPool = Array.isArray(rawGen) ? rawGen.slice() : [];
  }
  // Deduplicate by id + text
  var seen = {};
  questionsPool = questionsPool.filter(function(q){
    var key = (q.id||"") + "|" + (q.text||"");
    if(seen[key]) return false; seen[key] = true; return true;
  });
  // Arrange by mode: ascending difficulty groups, otherwise shuffle
  if(selectedMode === "ascending"){
    var order = { easy:0, medium:1, hard:2 };
    questionsPool.sort(function(a,b){
      var da = order[a.difficulty||"easy"]; var db = order[b.difficulty||"easy"]; if(da===db){ return 0; } return da<db?-1:1;
    });
  } else {
    shuffleArray(questionsPool);
  }
  // Take more questions for variety (up to 150 instead of 100)
  questionsPool = questionsPool.slice(0, Math.min(150, questionsPool.length));
  loadAnimation(selectedCategory);
  applyCategoryTheme(selectedCategory);
  renderQuestion();
  // Mode modifiers
  if(selectedMode === "no_timer" || selectedMode === "survival"){ totalTime = 0; timeLeft = 0; updateTime(); } // بدون عداد
  if(selectedMode === "hardcore"){ totalTime = Math.max(20, Math.floor(totalTime * 0.5)); timeLeft = totalTime; updateTime(); }
  if(selectedMode !== "no_timer" && selectedMode !== "survival"){ startTimer(); }
  var next=document.getElementById("nextBtn");
  if(next) next.addEventListener("click", function(){ currentIndex++; if(currentIndex>=questionsPool.length) endRound(); else renderQuestion(); });
  var endB=document.getElementById("endBtn");
  if(endB) endB.addEventListener("click", function(){ endRound(); });
  var back=document.getElementById("backHome");
  if(back) back.addEventListener("click", function(){ window.location.href = "index.html"; });
  var view=document.getElementById("viewLeaderboard");
  if(view) view.addEventListener("click", function(e){ /* link handled after save */ });
  // If in challenge, mark as accepted for the sender; recipient flow to be implemented
  try{
    var chId = localStorage.getItem('activeChallengeId');
    if(chId && window.db && window.auth && auth.currentUser){
      db.collection('challenges').doc(chId).set({ acceptedAt: new Date(), startedBy: auth.currentUser.uid, status: 'started' }, { merge:true }).catch(function(){});
    }
  }catch(e){}
});
