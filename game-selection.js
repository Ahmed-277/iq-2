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
var selectedCategory = localStorage.getItem("selectedCategory") || "technology";
var selectedMode = localStorage.getItem("selectedMode") || "time_attack";
var selectedTime = localStorage.getItem("selectedTime") || "60";
function renderAnimation(cat){
  var box = document.getElementById("animationBox");
  box.innerHTML = "";
  var path = animMap[cat] || animMap.general;
  try{ lottie.loadAnimation({container:box,renderer:"svg",loop:true,autoplay:true,path:path}); }catch(e){}
}
function setActiveButtons(){
  document.querySelectorAll(".cat-btn").forEach(function(b){ b.classList.toggle("active",b.dataset.cat===selectedCategory); });
  // radio selection
  document.querySelectorAll('#modeRadios .radio-card').forEach(function(card){
    var val = card.getAttribute('data-mode');
    var input = card.querySelector('input[type="radio"]');
    var active = val === selectedMode;
    if(input) input.checked = active;
    card.classList.toggle('selected', active);
  });
  var rng = document.getElementById("timeRange");
  var tv = document.getElementById("timeValue");
  if(rng){ rng.value = selectedTime; }
  if(tv){ tv.textContent = selectedTime; }
  var sum = document.getElementById("selectionSummary");
  if(sum) sum.textContent = "المجال: " + selectedCategory + " | النوع: " + selectedMode + " | المدة: " + selectedTime + "s";
  // show/hide time section
  var timeSec = document.getElementById('timeSection');
  if(timeSec){ timeSec.style.display = selectedMode === 'custom_time' ? 'block' : 'none'; }
}
document.addEventListener("DOMContentLoaded",function(){
  // Preselect from home page
  try{
    var pre = localStorage.getItem("gameCategory");
    if(pre){ selectedCategory = pre; localStorage.setItem("selectedCategory", selectedCategory); }
  }catch(e){}
  // Hide category grid if preselected
  try{
    var catGrid = document.getElementById('catButtons');
    var catTitle = document.getElementById('catTitle');
    if(localStorage.getItem('gameCategory') && catGrid && catTitle){
      catGrid.style.display = 'none';
      catTitle.textContent = 'المجال المختار: ' + selectedCategory;
    }
  }catch(e){}
  document.querySelectorAll(".cat-btn").forEach(function(b){ b.addEventListener("click",function(){ selectedCategory = b.dataset.cat; localStorage.setItem("selectedCategory",selectedCategory); renderAnimation(selectedCategory); setActiveButtons(); }); });
  // radio cards behavior
  document.querySelectorAll('#modeRadios .radio-card').forEach(function(card){
    card.addEventListener('click', function(){
      selectedMode = card.getAttribute('data-mode');
      localStorage.setItem('selectedMode', selectedMode);
      setActiveButtons();
    });
  });
  var rng = document.getElementById("timeRange");
  if(rng){ rng.addEventListener("input", function(){ selectedTime = rng.value; localStorage.setItem("selectedTime",selectedTime); setActiveButtons(); }); }
  var beginBtn = document.getElementById("beginGameBtn");
  beginBtn.addEventListener("click",function(){
    localStorage.setItem("gameCategory",selectedCategory);
    localStorage.setItem("gameMode",selectedMode);
    localStorage.setItem("gameTime",selectedTime);
    var challengeWith = null; try{ challengeWith = localStorage.getItem('challengeWith'); }catch(e){}
    if(challengeWith && window.db && window.auth && auth.currentUser){
      var payload = { from: auth.currentUser.uid, to: challengeWith, status:'pending', category:selectedCategory, mode:selectedMode, time:selectedTime, createdAt: new Date() };
      db.collection('challenges').add(payload).then(function(ref){
        try{ window.showToast && window.showToast('تم إرسال دعوة التحدي','success'); }catch(e){}
        localStorage.setItem('activeChallengeId', ref.id);
        window.location.href = 'quiz.html';
      }).catch(function(){ window.location.href = 'quiz.html'; });
    } else {
      window.location.href = "quiz.html";
    }
  });
  renderAnimation(selectedCategory);
  setActiveButtons();
  // Category image preview
  try{
    var box = document.getElementById('animationBox');
    if(box){
      var img = document.createElement('img');
      img.id = 'categoryImage';
      img.style.maxWidth = '100%';
      img.style.borderRadius = '12px';
      img.alt = 'صورة المجال';
      box.appendChild(img);
      function setCatImage(cat){
        var map = {
          sports: 'imge/رياضه.jpg',
          geography: 'imge/جغرافيا.jpg',
          science: 'imge/علوم.jpg',
          literature: 'imge/ادب.png',
          politics: 'imge/سياسه.jpg',
          religion: 'imge/دبن.jpg',
          technology: 'imge/صورة-تكنولوجيا-حديثة-للموبايل.jpg',
          history: 'imge/تاريخ.jpg',
          general: 'imge/معلومات عامه.jpg',
          math: 'imge/رياضيات.jpg',
          arts: 'imge/فنون.jpg'
        };
        var altMap = {
          sports: 'image/رياضه.jpg',
          geography: 'image/جغرافيا.jpg',
          science: 'image/علوم.jpg',
          literature: 'image/ادب.png',
          politics: 'image/سياسه.jpg',
          religion: 'image/دبن.jpg',
          technology: 'image/صورة-تكنولوجيا-حديثة-للموبايل.jpg',
          history: 'image/تاريخ.jpg',
          general: 'image/معلومات عامه.jpg',
          math: 'image/رياضيات.jpg',
          arts: 'image/فنون.jpg'
        };
        var path = map[cat] || map.general || map.technology;
        img.src = path;
        img.onerror = function(){ img.onerror=null; img.src = altMap[cat] || altMap.general || altMap.technology; };
      }
      setCatImage(selectedCategory);
      document.querySelectorAll('.cat-btn').forEach(function(b){ b.addEventListener('click', function(){ setCatImage(b.dataset.cat); }); });
    }
  }catch(e){}
  // Challenge banner visuals
  try{
    var challengeWith = localStorage.getItem('challengeWith');
    var banner = document.getElementById('challengeBanner');
    var challengedUser = document.getElementById('challengedUser');
    var edit = document.getElementById('editOpponent');
    if(challengeWith && banner){
      banner.style.display = 'block';
      if(challengedUser){ challengedUser.textContent = 'مع: ' + challengeWith + ' — اختر الوضع وابدأ لإرسال الدعوة'; }
      var begin = document.getElementById('beginGameBtn');
      if(begin){ begin.textContent = 'أرسل الدعوة وابدأ'; }
      if(edit){ edit.addEventListener('click', function(){ window.location.href='search.html'; }); }
    }
  }catch(e){}
});
