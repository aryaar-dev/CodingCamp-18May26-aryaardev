/* Life Dashboard — by Arya Ardy */
(function () {
  'use strict';

  const KEYS = { name:'ld_name', theme:'ld_theme', todos:'ld_todos', links:'ld_links', pomo:'ld_pomo', sort:'ld_sort' };
  const $=s=>document.querySelector(s);

  // Motivational quotes — handpicked, not generic
  const QUOTES = [
    { text:"The secret of getting ahead is getting started.", author:"Mark Twain" },
    { text:"It always seems impossible until it's done.", author:"Nelson Mandela" },
    { text:"Small daily improvements over time lead to stunning results.", author:"Robin Sharma" },
    { text:"Focus on being productive instead of busy.", author:"Tim Ferriss" },
    { text:"You don't have to be great to start, but you have to start to be great.", author:"Zig Ziglar" },
    { text:"Action is the foundational key to all success.", author:"Pablo Picasso" },
    { text:"Done is better than perfect.", author:"Sheryl Sandberg" },
    { text:"Your future is created by what you do today, not tomorrow.", author:"Robert Kiyosaki" },
    { text:"Discipline is choosing between what you want now and what you want most.", author:"Abraham Lincoln" },
    { text:"Don't count the days, make the days count.", author:"Muhammad Ali" },
    { text:"The only way to do great work is to love what you do.", author:"Steve Jobs" },
    { text:"Progress, not perfection.", author:"Unknown" },
  ];

  const dom = {
    nameModal:$('#nameModal'), nameInput:$('#nameInput'), nameSubmit:$('#nameSubmit'), nameCancel:$('#nameCancel'),
    guideOverlay:$('#guideOverlay'), guideBtn:$('#guideBtn'), guideClose:$('#guideClose'),
    editNameBtn:$('#editNameBtn'), themeToggle:$('#themeToggle'),
    greetingText:$('#greetingText'), greetingName:$('#greetingName'),
    currentTime:$('#currentTime'), currentDate:$('#currentDate'),
    quoteText:$('#quoteText'), quoteAuthor:$('#quoteAuthor'),
    pomodoroMinutes:$('#pomodoroMinutes'),
    timerMinutes:$('#timerMinutes'), timerSeconds:$('#timerSeconds'),
    timerProgress:$('#timerProgress'), timerSection:$('#timerSection'),
    timerStart:$('#timerStart'), timerStop:$('#timerStop'), timerReset:$('#timerReset'),
    timerStatus:$('#timerStatus'),
    todoForm:$('#todoForm'), todoInput:$('#todoInput'), todoList:$('#todoList'),
    todoEmpty:$('#todoEmpty'), duplicateWarning:$('#duplicateWarning'),
    sortBtn:$('#sortBtn'), sortLabel:$('#sortLabel'),
    todoStats:$('#todoStats'), todoCount:$('#todoCount'),
    linkForm:$('#linkForm'), linkName:$('#linkName'), linkUrl:$('#linkUrl'),
    linksList:$('#linksList'), linksEmpty:$('#linksEmpty'),
  };

  let timer = { total:25*60, left:25*60, iv:null, on:false };
  let sortMode = load(KEYS.sort)||'default';
  const CIRC = 2*Math.PI*88;

  function save(k,v){localStorage.setItem(k,JSON.stringify(v))}
  function load(k){try{return JSON.parse(localStorage.getItem(k))}catch{return null}}
  function uid(){return Date.now().toString(36)+Math.random().toString(36).slice(2,6)}
  function esc(s){const d=document.createElement('div');d.textContent=s;return d.innerHTML}

  let cachedAccent = '#a78bfa';
  function updateCachedAccent(){
    cachedAccent = getComputedStyle(document.documentElement).getPropertyValue('--accent').trim()||'#a78bfa';
  }

  // ── Particles ──
  function initParticles(){
    const c=$('#particleCanvas'),ctx=c.getContext('2d');
    let w,h,dots=[];
    function resize(){w=c.width=window.innerWidth;h=c.height=window.innerHeight}
    resize(); window.addEventListener('resize',resize);
    for(let i=0;i<40;i++) dots.push({x:Math.random()*w,y:Math.random()*h,r:Math.random()*1.5+.5,dx:(Math.random()-.5)*.3,dy:(Math.random()-.5)*.3,o:Math.random()*.3+.1});
    (function draw(){
      ctx.clearRect(0,0,w,h);
      dots.forEach(d=>{
        d.x+=d.dx;d.y+=d.dy;
        if(d.x<0)d.x=w;if(d.x>w)d.x=0;if(d.y<0)d.y=h;if(d.y>h)d.y=0;
        ctx.beginPath();ctx.arc(d.x,d.y,d.r,0,Math.PI*2);
        ctx.fillStyle=cachedAccent;ctx.globalAlpha=d.o;ctx.fill();ctx.globalAlpha=1;
      });
      requestAnimationFrame(draw);
    })();
  }

  // ── Theme ──
  function initTheme(){document.documentElement.setAttribute('data-theme',load(KEYS.theme)||'dark');updateCachedAccent()}
  function toggleTheme(){
    const n=document.documentElement.getAttribute('data-theme')==='dark'?'light':'dark';
    document.documentElement.setAttribute('data-theme',n);save(KEYS.theme,n);updateCachedAccent();
  }

  // ── Name ──
  function initName(){
    const n=load(KEYS.name);
    if(!n){dom.nameModal.classList.remove('hidden');dom.nameCancel.classList.add('hidden')}
    else{dom.nameModal.classList.add('hidden');dom.nameCancel.classList.remove('hidden');setName(n)}
  }
  function saveName(){
    const n=dom.nameInput.value.trim();if(!n)return;
    save(KEYS.name,n);dom.nameModal.classList.add('hidden');setName(n);
  }
  function editName(){dom.nameInput.value=load(KEYS.name)||'';dom.nameModal.classList.remove('hidden');dom.nameCancel.classList.remove('hidden');dom.nameInput.focus()}
  function setName(n){dom.greetingName.textContent=n?`Welcome back, ${n}`:''}

  // ── Clock & Greeting ──
  function updateClock(){
    const now=new Date();
    dom.currentTime.textContent=now.toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit',second:'2-digit'});
    dom.currentDate.textContent=now.toLocaleDateString('en-US',{weekday:'long',day:'numeric',month:'long',year:'numeric'});
    const h=now.getHours();
    let g='Good Night';
    if(h>=5&&h<12)g='Good Morning';
    else if(h>=12&&h<17)g='Good Afternoon';
    else if(h>=17&&h<21)g='Good Evening';
    dom.greetingText.textContent=g;
  }

  function setDailyQuote(){
    const day=Math.floor(Date.now()/86400000);
    const q=QUOTES[day%QUOTES.length];
    dom.quoteText.textContent=`"${q.text}"`;
    dom.quoteAuthor.textContent=`— ${q.author}`;
  }

  // ── Timer ──
  function initTimer(){
    const s=load(KEYS.pomo);if(s)dom.pomodoroMinutes.value=s;
    const m=parseInt(dom.pomodoroMinutes.value)||25;
    timer.total=m*60;timer.left=m*60;
    dom.timerProgress.style.strokeDasharray=CIRC;
    dom.timerProgress.style.strokeDashoffset=0;
    renderTimer();
  }
  function renderTimer(){
    dom.timerMinutes.textContent=String(Math.floor(timer.left/60)).padStart(2,'0');
    dom.timerSeconds.textContent=String(timer.left%60).padStart(2,'0');
    dom.timerProgress.style.strokeDashoffset=-(CIRC*(1-timer.left/timer.total));
  }
  function playAlarmSound(){
    try {
      const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      const playTone = (freq, startTime, duration) => {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, startTime);
        gain.gain.setValueAtTime(0.3, startTime);
        gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start(startTime);
        osc.stop(startTime + duration);
      };
      const now = audioCtx.currentTime;
      playTone(659.25, now, 0.4); // E5
      playTone(880.00, now + 0.15, 0.6); // A5
    } catch (e) {
      console.warn('Web Audio API chime blocked/unsupported:', e);
    }
  }

  function startTimer(){
    if(timer.on)return;timer.on=true;
    dom.timerStart.disabled=true;dom.timerStop.disabled=false;dom.pomodoroMinutes.disabled=true;
    dom.timerSection.classList.add('timer-running');dom.timerSection.classList.remove('timer-done');
    dom.timerStatus.textContent='Stay focused — you got this.';
    timer.iv=setInterval(()=>{
      if(timer.left<=0){
        clearInterval(timer.iv);timer.on=false;
        dom.timerSection.classList.remove('timer-running');dom.timerSection.classList.add('timer-done');
        dom.timerStart.disabled=false;dom.timerStop.disabled=true;dom.pomodoroMinutes.disabled=false;
        dom.timerStatus.textContent='Time\'s up. Take a well-deserved break.';
        playAlarmSound();
        if('Notification' in window&&Notification.permission==='granted')
          new Notification('Focus session complete!',{body:'Great job — time for a break.'});
        return;
      }
      timer.left--;renderTimer();
    },1000);
  }
  function stopTimer(){
    clearInterval(timer.iv);timer.on=false;
    dom.timerStart.disabled=false;dom.timerStop.disabled=true;dom.pomodoroMinutes.disabled=false;
    dom.timerSection.classList.remove('timer-running');
    dom.timerStatus.textContent='Paused — take your time.';
  }
  function resetTimer(){
    stopTimer();dom.timerSection.classList.remove('timer-done');
    const m=parseInt(dom.pomodoroMinutes.value)||25;
    timer.total=m*60;timer.left=m*60;save(KEYS.pomo,m);renderTimer();
    dom.timerStatus.textContent='Ready when you are.';
  }

  // ── Todos ──
  function getTodos(){return load(KEYS.todos)||[]}
  function saveTodos(t){save(KEYS.todos,t)}
  function sortTodos(t){
    const c=[...t];
    if(sortMode==='a-z')c.sort((a,b)=>a.text.localeCompare(b.text));
    else if(sortMode==='z-a')c.sort((a,b)=>b.text.localeCompare(a.text));
    else if(sortMode==='done-last')c.sort((a,b)=>a.done-b.done);
    return c;
  }
  function renderTodos(){
    const todos=sortTodos(getTodos());
    dom.todoList.innerHTML='';
    if(!todos.length){dom.todoEmpty.classList.remove('hidden');dom.todoStats.classList.add('hidden');return}
    dom.todoEmpty.classList.add('hidden');
    const done=todos.filter(t=>t.done).length;
    dom.todoStats.classList.remove('hidden');
    dom.todoCount.textContent=`${done} of ${todos.length} done${done===todos.length?' — all clear.':''}`;
    todos.forEach(t=>{
      const li=document.createElement('li');
      li.className=`todo-item${t.done?' done':''}`;li.dataset.id=t.id;
      li.innerHTML=`
        <button class="todo-check" aria-label="Mark done">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
        </button>
        <span class="todo-text">${esc(t.text)}</span>
        <div class="todo-actions">
          <button class="todo-act ed" aria-label="Edit"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg></button>
          <button class="todo-act del" aria-label="Delete"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg></button>
        </div>`;
      dom.todoList.appendChild(li);
    });
  }
  function addTodo(text){
    const s=text.trim();if(!s)return;
    const todos=getTodos();
    if(todos.some(t=>t.text.toLowerCase()===s.toLowerCase())){showDupWarn();return}
    todos.push({id:uid(),text:s,done:false});saveTodos(todos);renderTodos();dom.todoInput.value='';
  }
  function toggleTodo(id){const t=getTodos(),f=t.find(x=>x.id===id);if(f)f.done=!f.done;saveTodos(t);renderTodos()}
  function deleteTodo(id){
    const el=dom.todoList.querySelector(`[data-id="${id}"]`);
    if(el){el.classList.add('removing');setTimeout(()=>{saveTodos(getTodos().filter(t=>t.id!==id));renderTodos()},250)}
  }
  function editTodo(id){
    const todos=getTodos(),todo=todos.find(t=>t.id===id);if(!todo)return;
    const item=dom.todoList.querySelector(`[data-id="${id}"]`),span=item.querySelector('.todo-text');
    const inp=document.createElement('input');inp.type='text';inp.className='todo-edit-input';inp.value=todo.text;inp.maxLength=100;
    span.replaceWith(inp);inp.focus();inp.select();
    const finish=()=>{
      const nv=inp.value.trim();
      if(nv&&nv!==todo.text){
        if(todos.some(t=>t.id!==id&&t.text.toLowerCase()===nv.toLowerCase())){showDupWarn();inp.focus();return}
        todo.text=nv;saveTodos(todos);
      }
      renderTodos();
    };
    inp.addEventListener('blur',finish);
    inp.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();inp.blur()}if(e.key==='Escape'){inp.value=todo.text;inp.blur()}});
  }
  function showDupWarn(){
    dom.duplicateWarning.hidden=false;
    clearTimeout(showDupWarn._t);showDupWarn._t=setTimeout(()=>{dom.duplicateWarning.hidden=true},2500);
  }
  function cycleSort(){
    const m=['default','a-z','z-a','done-last'],l={default:'Default','a-z':'A → Z','z-a':'Z → A','done-last':'Active First'};
    sortMode=m[(m.indexOf(sortMode)+1)%m.length];save(KEYS.sort,sortMode);dom.sortLabel.textContent=l[sortMode];renderTodos();
  }

  // ── Links ──
  function getLinks(){return load(KEYS.links)||[]}
  function saveLinks(l){save(KEYS.links,l)}
  function renderLinks(){
    const links=getLinks();dom.linksList.innerHTML='';
    if(!links.length){dom.linksEmpty.classList.remove('hidden');return}
    dom.linksEmpty.classList.add('hidden');
    links.forEach(l=>{
      const a=document.createElement('a');a.className='link-item';a.href=l.url;a.target='_blank';a.rel='noopener noreferrer';a.dataset.id=l.id;
      const fav=`https://www.google.com/s2/favicons?domain=${encodeURIComponent(l.url)}&sz=32`;
      a.innerHTML=`<img class="link-fav" src="${fav}" alt="" loading="lazy" onerror="this.style.display='none'">
        <span class="link-label">${esc(l.name)}</span>
        <button class="link-x" aria-label="Remove" onclick="event.preventDefault();event.stopPropagation()">✕</button>`;
      dom.linksList.appendChild(a);
    });
  }
  function addLink(name,url){
    if(!name.trim()||!url.trim())return;
    let u=url.trim();if(!/^https?:\/\//i.test(u))u='https://'+u;
    const links=getLinks();links.push({id:uid(),name:name.trim(),url:u});saveLinks(links);renderLinks();
    dom.linkName.value='';dom.linkUrl.value='';
  }
  function deleteLink(id){saveLinks(getLinks().filter(l=>l.id!==id));renderLinks()}

  // ── Events ──
  function bind(){
    dom.nameSubmit.addEventListener('click',saveName);
    dom.nameInput.addEventListener('keydown',e=>{if(e.key==='Enter')saveName()});
    dom.nameCancel.addEventListener('click',()=>dom.nameModal.classList.add('hidden'));
    dom.editNameBtn.addEventListener('click',editName);
    dom.guideBtn.addEventListener('click',()=>dom.guideOverlay.classList.remove('hidden'));
    dom.guideClose.addEventListener('click',()=>dom.guideOverlay.classList.add('hidden'));
    dom.themeToggle.addEventListener('click',toggleTheme);
    dom.timerStart.addEventListener('click',startTimer);
    dom.timerStop.addEventListener('click',stopTimer);
    dom.timerReset.addEventListener('click',resetTimer);
    dom.pomodoroMinutes.addEventListener('change',()=>{
      let m=parseInt(dom.pomodoroMinutes.value);
      if(isNaN(m)||m<1) m=1;
      if(m>120) m=120;
      dom.pomodoroMinutes.value=m;
      if(!timer.on)resetTimer();
    });
    dom.todoForm.addEventListener('submit',e=>{e.preventDefault();addTodo(dom.todoInput.value)});
    dom.todoList.addEventListener('click',e=>{
      const item=e.target.closest('.todo-item');if(!item)return;const id=item.dataset.id;
      if(e.target.closest('.todo-check'))toggleTodo(id);
      else if(e.target.closest('.todo-act.ed'))editTodo(id);
      else if(e.target.closest('.todo-act.del'))deleteTodo(id);
    });
    dom.sortBtn.addEventListener('click',cycleSort);
    dom.linkForm.addEventListener('submit',e=>{e.preventDefault();addLink(dom.linkName.value,dom.linkUrl.value)});
    dom.linksList.addEventListener('click',e=>{
      if(e.target.closest('.link-x')){e.preventDefault();e.stopPropagation();
        const item=e.target.closest('.link-item');if(item)deleteLink(item.dataset.id)}
    });
    if('Notification' in window&&Notification.permission==='default')Notification.requestPermission();
  }

  // ── Init ──
  function init(){
    initTheme();initName();updateClock();setInterval(updateClock,1000);
    setDailyQuote();initTimer();renderTodos();renderLinks();bind();initParticles();
    const labels={default:'Default','a-z':'A → Z','z-a':'Z → A','done-last':'Active First'};
    dom.sortLabel.textContent=labels[sortMode]||'Default';
  }

  document.readyState==='loading'?document.addEventListener('DOMContentLoaded',init):init();
})();
