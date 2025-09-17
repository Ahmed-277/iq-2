const categories = ["technology","sports","history","science","geography","literature","math","religion","politics","general"];
let selectedCategory = localStorage.getItem("selectedCategory") || "technology";
const animMap = {
  technology:"assets/animations/technology.json",
  sports:"assets/animations/sports.json",
  history:"assets/animations/history.json",
  science:"assets/animations/science.json",
  geography:"assets/animations/geography.json",
  literature:"assets/animations/literature.json",
  math:"assets/animations/math.json",
  religion:"assets/animations/religion.json",
  politics:"assets/animations/politics.json",
  general:"assets/animations/general.json",
  arts:"assets/animations/arts.json"
};
function setActiveCategory(cat){
  selectedCategory = cat;
  localStorage.setItem("selectedCategory",cat);
  document.querySelectorAll(".cat-btn").forEach(b=>b.classList.toggle("active",b.dataset.cat===cat));
  loadAnimationFor(cat);
}
function loadAnimationFor(cat){
  const container = document.getElementById("animationContainer");
  container.innerHTML = "";
  // If brain animation exists, use it on home page hero
  const brainPath = 'Brain.json';
  const path = (container && container.id === 'animationContainer' ? brainPath : (animMap[cat] || animMap.general));
  try{
    lottie.loadAnimation({container,renderer:"svg",loop:true,autoplay:true,path});
  }catch(e){}
}
document.addEventListener("DOMContentLoaded",function(){
  document.querySelectorAll(".cat-btn").forEach(btn=>{
    btn.addEventListener("click",()=>{
      setActiveCategory(btn.dataset.cat);
      try{ localStorage.setItem("gameCategory", btn.dataset.cat); }catch(e){}
    });
    // Creative hover: preview theme on body without selection
    btn.addEventListener("mouseenter",function(){ try{ document.body.setAttribute("data-cat", btn.dataset.cat); }catch(e){} });
    btn.addEventListener("mouseleave",function(){ try{ document.body.setAttribute("data-cat", selectedCategory); }catch(e){} });
    // Ripple on click
    btn.addEventListener('click', function(e){
      try{
        var circle=document.createElement('span');
        var d=Math.max(btn.clientWidth, btn.clientHeight);
        circle.className='ripple';
        circle.style.width=circle.style.height=d+'px';
        var rect=btn.getBoundingClientRect();
        circle.style.left=(e.clientX-rect.left-d/2)+'px';
        circle.style.top=(e.clientY-rect.top-d/2)+'px';
        btn.appendChild(circle);
        setTimeout(function(){ try{ btn.removeChild(circle); }catch(_){} }, 650);
      }catch(_){}
    });
  });
  setActiveCategory(selectedCategory);
  document.getElementById("startBtn").addEventListener("click",function(){
    localStorage.setItem("gameCategory",selectedCategory);
    window.location.href = "game-selection.html";
  });
  if(window.db){
    db.collection("meta").doc("stats").get().then(snap=>{
      if(snap.exists){
        const data = snap.data();
        const usersTarget = parseInt(data.users||0,10);
        const gamesTarget = parseInt(data.games||0,10);
        const usersEl = document.getElementById("usersCount");
        const gamesEl = document.getElementById("gamesCount");
        function animateNumber(el, target){
          if(!el) return; let cur=0; const step=Math.max(1, Math.floor(target/60));
          const timer=setInterval(()=>{ cur+=step; if(cur>=target){ cur=target; clearInterval(timer);} el.textContent=cur; }, 16);
        }
        animateNumber(usersEl, usersTarget);
        animateNumber(gamesEl, gamesTarget);
      }
    }).catch(()=>{});
  }else{
    document.getElementById("usersCount").textContent = "-";
    document.getElementById("gamesCount").textContent = "-";
  }
  // Apply per-category theme to body
  try{ document.body.setAttribute("data-cat", selectedCategory); }catch(e){}

  // Reveal on scroll
  try{
    var io = new IntersectionObserver(function(entries){ entries.forEach(function(ent){ if(ent.isIntersecting){ ent.target.classList.add('visible'); io.unobserve(ent.target); } }); }, { threshold:0.15 });
    document.querySelectorAll('.reveal').forEach(function(el){ io.observe(el); });
  }catch(_){}

  // Tilt effect on feature and benefit cards
  function attachTilt(selector){
    document.querySelectorAll(selector).forEach(function(card){
      card.classList.add('tilt');
      card.addEventListener('mousemove', function(e){
        var rect=card.getBoundingClientRect();
        var x=e.clientX-rect.left; var y=e.clientY-rect.top;
        var cx=rect.width/2; var cy=rect.height/2;
        var dx=(x-cx)/cx; var dy=(y-cy)/cy;
        card.style.transform='rotateX('+(-dy*6)+'deg) rotateY('+(dx*6)+'deg)';
      });
      card.addEventListener('mouseleave', function(){ card.style.transform='rotateX(0) rotateY(0)'; });
    });
  }
  attachTilt('.feature-card');
  attachTilt('.benefit-card');
});
