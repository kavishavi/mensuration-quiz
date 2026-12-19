(() => {
  'use strict';
  const params = new URLSearchParams(location.search), practice = params.get('practice') === '1';
  const $ = id => document.getElementById(id), submit = document.querySelector('.submit-button');
  const hub = 'https://qwizbook.com/#post-mensuration-quiz';
  const first = '2026-12-17', prefix = 'mensuration', build = '20261219daily1';
  const localDay = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
  const today = localDay(), past = !practice && params.has('date'), day = past ? params.get('date') : today;
  const live = !practice && !past, puzzle = (Date.parse(day)-Date.parse(first))/864e5 + 1;
  const key = prefix + (past ? '_replay_' + day : day === first ? '_set_1' : '_set_' + day);
  const statsKey = prefix + '_daily_stats', dayLabel = new Intl.DateTimeFormat('en', {dateStyle:'medium',timeZone:'UTC'});
  let rolling = false;
  function syncDay() {
    if (!live) return true;
    if (!rolling && localDay() !== today) {rolling = true; location.reload()}
    return !rolling;
  }
  const storage = {get(k){try{return JSON.parse(localStorage.getItem(k) || 'null')}catch{return null}},put(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch{}}};
  if (self !== top) document.documentElement.classList.add('qb-embed');
  if (!practice) {
    window.goatcounter = {no_onload:false};
    const code = document.createElement('script');
    code.async = true; code.src='https://gc.zgo.at/count.js';
    code.dataset.goatcounter='https://kavishavi.goatcounter.com/count'; document.head.append(code);
  }
  function event(name) {
    if (practice) return;
    const path = 'mensuration/'+name, marker = prefix + '_event_' + (past ? 'past_' : '') + day + '_' + name;
    const send = () => {if (window.goatcounter?.count && !storage.get(marker)) {window.goatcounter.count({path,event:true,referrer:false}); storage.put(marker,true)}};
    if(window.goatcounter?.count) send(); else document.head.querySelector('[data-goatcounter]')?.addEventListener('load',send,{once:true});
  }
  let qs = [], state = [], index = 0, selected = null, quizDone = false;
  const blank = (id) => ({id,status:'open',attempts:0,guesses:[]});
  const done = a => a.status !== 'open';
  const points = a => a.status==='solved' ? 11-a.attempts : 0;
  const score = () => state.reduce((s,a)=>s+points(a),0);
  const grid = () => state.map(a=>a.status==='failed'?'🟥🟥🟥': '🟧'.repeat(a.attempts-1)+'🟩'+'⬜'.repeat(3-a.attempts)).join('\n');
  const shareText = () => `Mensuration Quiz${practice?' (Practice)':` #${puzzle}${past?' (Past day)':''}`} ${score()}/60\n\n${grid()}\n\n${hub}`;
  const persist = () => {if (!practice) storage.put(key,state)};
  const named = (tag, cls, text) => {const el=document.createElement(tag); if(cls)el.className=cls;if(text!=null)el.textContent=text;return el};
  const dateGap = (a,b) => (Date.parse(a)-Date.parse(b))/864e5;
  function stats(complete = false) {
    if (!live || !syncDay()) return;
    const old = storage.get(statsKey);
    const data = old && typeof old === 'object' ? old : {};
    if (complete && !(day in data)) {data[day] = score(); storage.put(statsKey,data)}
    const days = Object.keys(data).sort();
    const last = days.at(-1);
    let streak = 0;
    if (last && dateGap(day,last) <= 1) {
      streak = 1;
      for(let i=days.length-1;i>0 && dateGap(days[i],days[i-1])===1;i--) streak++;
    }
    $('daily-stats').textContent = `Played: ${days.length} · Streak: ${streak}`;
    $('daily-stats').hidden = false;
  }
  function countdown() {
    if (!live || !quizDone || !syncDay()) return;
    const t=new Date(), next=new Date(t.getFullYear(),t.getMonth(),t.getDate()+1);
    const s=Math.max(0,Math.ceil((next-t)/1000));
    $('timer').textContent=[Math.floor(s/3600),Math.floor(s/60)%60,s%60].map(v=>String(v).padStart(2,'0')).join(':');
  }
  function render(focus = false){
    const q=qs[index], a=state[index];
    $('dots').replaceChildren(...qs.map((_,i)=>{const b=named('button',`dot ${i===index?'active':''} ${state[i].status}`,i+1);b.type='button';b.setAttribute('aria-label',`Question ${i+1}${done(state[i])?', '+state[i].status:''}`);b.setAttribute('aria-current',i===index?'step':'false');b.onclick=()=>show(i);return b}));
    $('category').textContent=q.category;$('question-text').textContent=q.question;
    $('options').replaceChildren(...[1,2,3,4].map(n=>{
      const v=String(n), button=named('button','option');button.type='button';button.append(named('span','option-label',n),named('span','',q['option_'+v]));
      button.disabled=done(a)||a.guesses.includes(v);button.classList.toggle('correct-choice',done(a)&&v===q.correct_answer);button.classList.toggle('incorrect-choice',a.guesses.includes(v)&&v!==q.correct_answer);
      button.setAttribute('aria-pressed',String(selected===v));button.classList.toggle('selected',selected===v);
      button.onclick=()=>{selected=v;[...$('options').children].forEach((b,i)=>{b.setAttribute('aria-pressed',String(i+1===n));b.classList.toggle('selected',i+1===n)});submit.disabled=false}; return button;
    }));
    submit.hidden=done(a);submit.disabled=done(a)||selected===null;
    $('feedback').textContent=done(a)?(a.status==='solved'?`Correct. +${points(a)}`:'No points.'):(a.attempts?`Try again. ${3-a.attempts} left.`:'');
    const note=$('answer-note');note.hidden=!done(a);note.replaceChildren();
    if(done(a)){const src=named('a','','View source');src.href=q.source;src.target='_blank';src.rel='noopener noreferrer';note.append(document.createTextNode(q.note+' '),src)}
    $('prev').disabled=index===0;$('next').disabled=index===qs.length-1;
    quizDone=state.length===6 && state.every(done);
    $('result-section').hidden=!quizDone;
    if(quizDone){$('result').textContent=`${score()}/60`; if(!practice)event('quiz-completed'); if (live) {stats(true); $('countdown').hidden=false; countdown()}}
    if(focus)$('question-text').focus({preventScroll:true});
  }
  let navToken=0;
  function show(i){if(i<0||i>=qs.length)return;index=i;selected=null;navToken++;render(true)}
  submit.onclick=()=>{
    if (!syncDay() || !qs.length || selected===null || done(state[index])) return;
    const a=state[index]; if(a.guesses.includes(selected))return;
    event('quiz-started');a.guesses.push(selected);a.attempts++;
    if(selected===qs[index].correct_answer)a.status='solved';else if(a.attempts===3)a.status='failed';
    selected=null;persist();render();
    if(done(a)){
      const answered=index, token=++navToken;
      if(!quizDone){
        setTimeout(()=>{
          if(token!==navToken||index!==answered)return;
          const ahead=state.findIndex((x,k)=>!done(x)&&k>answered);
          const target=ahead>=0?ahead:state.findIndex(x=>!done(x));
          if(target>=0&&target!==index)show(target);
        },750);
      }
      (index===qs.length-1 ? (quizDone?$('share'):$('question-text')) : $('next')).focus({preventScroll:true});
    }
    else $('options').querySelector('button:not(:disabled)')?.focus({preventScroll:true});
  };
  $('prev').onclick=()=>show(index-1);$('next').onclick=()=>show(index+1);
  $('help').onclick=()=>$('help-panel').showModal();
  $('share').onclick=async()=>{
    const text=shareText();
    if(navigator.share){try{await navigator.share({text});return}catch(e){if(e.name==='AbortError')return}}
    $('share-text').value=text;$('copy').textContent='Copy';$('share-panel').showModal();
  };
  $('copy').onclick=async()=>{try{await navigator.clipboard.writeText($('share-text').value);$('copy').textContent='Copied'}catch{$('share-text').select();$('copy').textContent='Select and copy'}};
  async function load(){
    if (self !== top && live && params.get('v') !== build) {
      $('status').textContent="Reload Qwizbook to open today’s quiz."; return;
    }
    const bank = await fetch('./questions.json?v=' + build, {cache:'no-cache'}).then(r=>{if(!r.ok)throw Error();return r.json()});
    if (!syncDay()) return;
    qs = practice ? bank.questions : (day && day <= today ? bank.days?.find(d=>d.date===day)?.questions : null);
    if(qs?.length!==6) { $('status').textContent="No quiz for this date."; return }
    if(practice){$('mode').textContent='Practice round. Results are not sent to Qwizbook.';$('mode').hidden=false}
    const saved=practice?null:storage.get(key);
    state=qs.map((q,i)=>{const a=saved?.[i];return a?.id===q.id&&Array.isArray(a.guesses)&&[0,1,2,3].includes(a.attempts)&&['open','failed','solved'].includes(a.status)?a:blank(q.id)});
    $('day-label').textContent=practice?'Practice':`${dayLabel.format(new Date(day+'T12:00:00Z'))} · #${puzzle}${past?' · Past day':''}`;
    $('status').hidden=true;$('question-area').hidden=false;
    if (live) {
      // Bind the score bridge to the loaded questions, not to a moving date.
      window.qbDailyRound = Object.freeze({day,puzzle,key,live:true});
      const bridge=document.createElement('script');bridge.src='./quizbook.js?v='+build;document.head.append(bridge);
      stats();
      setInterval(()=>{if(syncDay())countdown()},1000);
      addEventListener('pageshow',syncDay);
      addEventListener('focus',syncDay);
      document.addEventListener('visibilitychange',()=>{if(!document.hidden)syncDay()});
    }
    const todo=state.findIndex(a=>!done(a));index=todo<0?0:todo;render();
  }
  load().catch(()=>{$('status').textContent='The quiz could not load. Reload to try again.'});
})();
