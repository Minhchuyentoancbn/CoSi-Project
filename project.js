const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => Array.from(document.querySelectorAll(selector));
$('#quick-start').onclick = () => $('#code-box').showModal();
$$('[data-zoom]').forEach(button => button.onclick = () => {
  $('#large-fig').src = 'assets/cosi-method.svg';
  $('#zoom-box').showModal();
  $('.wide').scrollLeft = 0;
});
$$('dialog').forEach(dialog => {
  dialog.querySelector('[data-dismiss]').onclick = () => dialog.close();
  dialog.addEventListener('click', event => {
    if(event.target !== dialog) return;
    const r = dialog.getBoundingClientRect();
    if(event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) dialog.close();
  });
});
// Keep the MP4 off the initial page load. The link also works without JavaScript.
const watchOverview = $('#watch-overview');
const videoBox = $('#video-box');
const overviewPlayer = $('#overview-player');
watchOverview.addEventListener('click', event => {
  if (!videoBox.showModal || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  videoBox.showModal();
  if (!overviewPlayer.hasAttribute('src') || overviewPlayer.error) {
    $('#video-error').hidden = true;
    overviewPlayer.poster = 'cosi-poster.jpg';
    overviewPlayer.src = watchOverview.href;
  }
  if (overviewPlayer.ended) overviewPlayer.currentTime = 0;
  // Native controls remain available if the browser requires a second tap.
  overviewPlayer.play().catch(() => {});
});
overviewPlayer.addEventListener('error', () => { $('#video-error').hidden = false; });
videoBox.addEventListener('close', () => overviewPlayer.pause());

$$('[data-copy]').forEach(button => {
  const label = button.querySelector('span');
  const original = label.textContent;
  let timer;
  button.onclick = async () => {
    const source = document.getElementById(button.dataset.copy);
    try {
      await navigator.clipboard.writeText(source.textContent);
      label.textContent = 'Copied';
    } catch {
      const selection = window.getSelection();
      selection.removeAllRanges();
      const range = document.createRange();
      range.selectNodeContents(source);
      selection.addRange(range);
      const copied = document.execCommand('copy');
      if(copied) selection.removeAllRanges();
      label.textContent = copied ? 'Copied' : 'Text selected';
    }
    clearTimeout(timer);
    timer = setTimeout(() => label.textContent = original, 2000);
  };
});
const navLinks = $$('nav a');
const sectionList = $$('main>section');
function updateNav(){
  let id = 'overview';
  for (const section of sectionList) if(section.getBoundingClientRect().top <= 150) id = section.id;
  document.getElementById('reading').style.transform = 'scaleX('+(window.scrollY / Math.max(1,document.documentElement.scrollHeight-innerHeight))+')';
  navLinks.forEach(a => {
    if(a.hash === '#' + id) a.setAttribute('aria-current','location');
    else a.removeAttribute('aria-current');
  });
}
window.addEventListener('scroll',updateNav,{passive:true});
updateNav();

// A five-position illustration of the two trajectories in the method figure.
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const paths = [
  {row: $('#native'), answer:['3','×','2','=','3'], order:[4,3,0,2,1]},
  {row: $('#hybrid'), answer:['3','×','2','=','6'], order:[0,2,1,3,4]}
];
const captions = [
  'Native commits to 3 as the answer. Hybrid starts with the number of bicycles.',
  'Hybrid reveals both operands first. The answer is still masked.',
  'Hybrid now has the full expression 3 × 2. Native has already fixed the answer.',
  'The two paths now give the same predictor different context.',
  'Only the hybrid path gets 6. CoSi keeps this trajectory for selector training.'
];
let step = reduced.matches ? 5 : 1;
let playing = !reduced.matches;
let visible = true;
let timer;
const steps = captions.map((_,i) => {
  const b = document.createElement('button');
  b.title = 'Step ' + (i+1); b.textContent = i+1;
  b.setAttribute('aria-label','Go to step ' + (i+1));
  b.onclick = () => { step = i+1; playing = false; draw(); };
  $('#steps').append(b);
  return b;
});
for(const path of paths) path.tiles = path.answer.map(() => {
  const token = document.createElement('span');
  path.row.append(token);
  return token;
});
function draw(){
  $('#demo').classList.toggle('finished',step === 5);
  for(const path of paths){
    const text = [];
    path.tiles.forEach((tile,i) => {
      const rank = path.order.indexOf(i)+1;
      const mask = rank>step;
      const content = mask ? 'M' : path.answer[i];
      tile.textContent = content;
      tile.className = 'token'+(mask?' mask':rank===step?' current':'');
      tile.title = mask?'Masked position':'Revealed at step '+rank;
      text.push(mask?'masked':content);
    });
    path.row.setAttribute('aria-label',text.join(' '));
  }
  $('#counter').textContent = 'Step ' + step + ' / 5';
  steps.forEach((b,i) => {
    b.setAttribute('aria-pressed', i+1===step);
    b.classList.toggle('past',i+1<step);
  });
  $('#caption').textContent = captions[step-1];
  syncPlay();
}
function syncPlay(){
  clearTimeout(timer);
  $('#demo').classList.toggle('paused',!playing);
  const branch = $('.split'); if (playing && visible && !reduced.matches && !document.hidden && !$('dialog[open]')) branch.unpauseAnimations(); else branch.pauseAnimations();
  $('#toggle span').textContent = playing?'Pause':'Play';
  $('#toggle use').setAttribute('href',playing?'#pause':'#play');
  if(playing && visible && !document.hidden && !$('dialog[open]')) {
    timer = setTimeout(() => {step = step%5+1;draw()},step===5?4400:2250);
  }
}
$('#toggle').onclick = () => {playing=!playing;syncPlay()};
$('#again').onclick = () => {step=1;playing=true;draw()};
document.addEventListener('visibilitychange',syncPlay);
$$('dialog').forEach(d => new MutationObserver(syncPlay).observe(d,{attributes:true,attributeFilter:['open']}));
if('IntersectionObserver' in window) new IntersectionObserver(entries => {visible=entries[0].isIntersecting;syncPlay()}).observe($('#demo'));
reduced.addEventListener('change', e => {if(e.matches){playing=false;step=5;draw()}});
draw();

function switchGroup(id,onChange) {
  const items = $$(id+' button');
  items.forEach((item,i) => item.onclick = () => {
    items.forEach(other => other.setAttribute('aria-pressed',other===item));
    onChange(i);
  });
}
const number = (x, signed=false) => ((x>0 && signed)?'+':'')+x.toFixed(2).replace('-','−');
function bars(element, data, min, max, unit='', signed=false){
  const pos = x => (100*(x-min)/(max-min)).toFixed(4)+'%';
  const chart = $(element);
  chart.style.setProperty('--zero',pos(0));
  chart.style.setProperty('--showaxis',min<0?'block':'none');
  chart.innerHTML = data.map(([name,val,kind]) => {
    const start = pos(Math.min(0,val));
    const length = (100*Math.abs(val)/(max-min)).toFixed(4)+'%';
    return '<div class="bar '+kind+(val<0?' neg':'')+'"><span class="bar-name">'+name+'</span><div aria-hidden="true" class="track"><div class="bar-fill" style="--start:'+start+';--length:'+length+'"></div></div><span class="bar-value">'+number(val,signed)+unit+'</span></div>';
  }).join('');
}

// Controlled interventions from Table 1. These are separate from CoSi training.
const experiments = [["GSM8K accuracy", "Summarization", "Math", 79.23, 66.19, 74.75], ["GSM8K accuracy", "Code", "Math", 79.23, 73.31, 78.01], ["HumanEval pass@1", "Summarization", "Code", 39.63, 26.22, 29.88]];
function showExperiment(index) {
  const [metric,after,origin,first,native,hybrid] = experiments[index];
  $('#unit').textContent = 'Table 1 · '+metric+' · LLaDA-8B-Instruct after '+after.toLowerCase();
  bars('#intervention-chart', [['After '+origin,first,''],['Current selector',native,'compare'],['Historical selector',hybrid,'main']],0,100,'%');
  $('#takeaway').innerHTML = '<b>'+number(hybrid-native,true)+' pp</b><span>Restoring the '+origin+' selector recovers '+Math.round(100*(hybrid-native)/(first-native))+'% of the loss with the predictor held fixed.</span>';
}
switchGroup('#interventions',showExperiment);
showExperiment(0);

// Tables 2 and 3. Each pair holds the reported score and standard deviation.
const datasets = [
  {name:"Multi-domain · LLaDA-8B-Instruct", results:[
    ["SeqFT", [40.19, 1.62], [58.36, 1.51], [-12.97, 1.43]],
    ["EWC", [40.41, 1.25], [58.17, 1.11], [-11.36, 1.67]],
    ["LwF", [41.33, 1.06], [59.4, 0.97], [-11.37, 1.12]],
    ["O-LoRA", [47.22, 1.34], [61.6, 1.18], [-2.75, 1.4]],
    ["ER", [46.44, 1.65], [61.83, 1.15], [-4.76, 1.24]],
    ["DER++", [47.8, 1.33], [62.0, 1.18], [-1.98, 1.37]],
    ["SEEKR", [48.38, 1.14], [62.25, 1.21], [-0.69, 1.01]],
    ["CoSi", [49.76, 1.52], [62.77, 1.69], [1.14, 1.54]]]},
  {name:"Spider-Stream · LLaDA-8B-Instruct", results:[
    ["SeqFT", [58.13, 1.15], [66.63, 1.18], [-15.35, 1.6]],
    ["EWC", [66.36, 1.11], [70.53, 0.83], [-11.23, 1.16]],
    ["LwF", [72.16, 1.25], [69.53, 0.89], [-3.09, 0.94]],
    ["O-LoRA", [62.11, 1.28], [65.34, 0.98], [-7.86, 0.86]],
    ["ER", [64.29, 1.12], [66.15, 0.86], [-4.34, 1.19]],
    ["DER++", [62.12, 1.14], [69.51, 0.9], [-8.34, 1.33]],
    ["SEEKR", [73.46, 1.02], [73.64, 0.91], [-3.92, 1.53]],
    ["CoSi", [75.64, 1.0], [77.43, 1.36], [-6.01, 0.86]]]},
  {name:"Multi-domain · Dream-7B", results:[
    ["SeqFT", [40.47, 1.33], [60.17, 1.89], [-15.21, 2.22]],
    ["ER", [48.9, 1.26], [63.96, 1.16], [-7.04, 1.71]],
    ["DER++", [49.68, 1.07], [64.88, 1.15], [-4.75, 1.82]],
    ["SEEKR", [50.87, 1.36], [64.25, 1.48], [-2.85, 1.59]],
    ["CoSi", [55.0, 0.88], [67.17, 1.34], [0.64, 1.45]]]}
];
const metrics = [
  ['Final average performance','Mean score across all tasks after learning the final task.','FA'],
  ['Continual average performance','Mean of the stage averages, each computed over the tasks learned so far.','CA'],
  ['Backward transfer','Mean change in earlier tasks’ scores from initial acquisition to the final stage. Positive values indicate improvement.','BWT']
];
let dataset=0, metric=0;
function showResults(){
  const {name,results} = datasets[dataset];
  const [title,definition,short] = metrics[metric];
  $('#metric-title').textContent=title;
  $('#metric-note').textContent=definition;
  const data = results.map(row => [row[0],row[metric+1][0],row[0]==='CoSi'?'main':row[0]==='ER'?'compare':'']);
  const delta = data.find(a=>a[0]==='CoSi')[1]-data.find(a=>a[0]==='ER')[1];
  bars('#result-chart',data,metric===2?-16:0,metric===2?3:dataset===1?80:metric===0?60:70,'',metric===2);
  $('#result-takeaway').innerHTML='<b>'+number(delta,true)+' pts</b><span>CoSi '+short+' compared with experience replay on '+name+'.</span>';
  $('#table-caption').textContent=name+' · Mean ± standard deviation across three seeds';
  const best = [1,2,3].map(i=>Math.max(...results.map(row=>row[i][0])));
  $('#numbers').innerHTML = results.map(([method,...values]) =>
    '<tr class="'+(method==='CoSi'?'ours':'')+'"><th scope="row">'+method+'</th>'+values.map(([mean,sd],i)=>{
      const x=number(mean,i===2);
      return '<td>'+(mean===best[i]?'<strong>'+x+'</strong>':x)+' <span>± '+number(sd)+'</span></td>';
    }).join('')+'</tr>'
  ).join('');
}
switchGroup('#datasets',i=>{dataset=i;showResults()});
switchGroup('#metrics',i=>{metric=i;showResults()});
showResults();


const menu = $('#menu');
function setMenu(open){
  $('nav').classList.toggle('open',open);
  menu.setAttribute('aria-expanded',open);
  menu.setAttribute('aria-label',open?'Close navigation':'Open navigation');
}
menu.onclick=()=>setMenu(!$('.topbar nav.open'));
document.addEventListener('click',e=>{if(!menu.contains(e.target))setMenu(false)});
document.addEventListener('keydown',e=>{
  if(e.key==='Escape' && $('nav.open')){setMenu(false);menu.focus()}
});
function showModel(index){
  $('#proposals').innerHTML=index?'<b>0.60</b><b class="focus">0.70</b>':'<b class="focus">0.60</b><b>0.50</b>';
  $('#first-reveal').innerHTML=index?'<b class="masked">M</b><b class="focus">a</b>':'<b class="focus">a</b><b class="masked">M</b>';
  $('#final-answer').innerHTML='<b>a</b>'+(index?'<b class="fail">a</b>':'<b class="pass">b</b>');
  $('#proof-caption').innerHTML=index?'<b>Model B</b> reveals the second position first. Once it commits to <code>a</code> there, it cannot recover the correct answer.':'<b>Model A</b> reveals the first position first. With that token in context, the predictor now proposes <code>b</code> for the second position.';
}
switchGroup('#models',showModel);
showModel(0);


// The dot field is decorative. Each edge follows a separate unmasking path.
(function currents(){
  const canvas=$('#current'),ctx=canvas.getContext('2d');
  if (!ctx) return;
  let w=0,h=0,pointer=0,target=0,last=0,phase=0,active=true,frame;
  function measure(){
    const scale = Math.min(2,window.devicePixelRatio||1);
    w=canvas.clientWidth; h=canvas.clientHeight;
    canvas.width=w*scale;canvas.height=h*scale;ctx.setTransform(scale,0,0,scale,0,0);
    paint();
  }
  function paint(){
    ctx.clearRect(0,0,w,h);
    const small=w<740;
    const width=small ? w*.29 : Math.min(w*.302,605);
    const height=small?h*.57:h;
    for(let side=0;side<2;side++){
      const c=side?'#7454e8':'#5c40da';
      ctx.save();ctx.translate(side?w:0,0);ctx.scale(side?-1:1,1);
      const amp=small ? .16 : .215;
      for(let band=0;band<2;band++){
        const rows=small?22:38,n=Math.ceil(width/(small?4.7:5.7));
        ctx.fillStyle=band?(side?'#797cfa':'#8562ee'):c;
        for(let j=0;j<rows;j++){
          const t=j/(rows-1)-.5;
          for(let k=0;k<=n;k++){
            const u=(k+.86*t+band*.28)/n,x=u*width;
            const twist=5.2*u+(side?2.88:-.9)+band*.43+t*(1.7+Math.sin(u*4+phase*.32)*.58);
            const curve=.52+amp*Math.sin(twist+Math.sin(phase*.42+side)*.40+pointer*.14);
            const y=height*(curve+t*((side?.44:.38)+.12*Math.cos(3*u+phase*.47+side)+band*.12)+.047*Math.cos(u*7+phase*.49+t*2))+(side?-4:3);
            const a=Math.max(0,1-u*u*1.30)*(.16+.64*Math.pow(1-Math.abs(t)*1.86,.6))*(band?.57:1);
            const size=(small?1.42:2.14)*(1-u*.47)*(.9+.27*Math.sin(j*.22+u*7+phase*.58));
            ctx.globalAlpha=a*(small?.82:1);
            ctx.fillRect(x,y,size,size);
          }
        }
      }
      // Outlying token cells disperse into the central whitespace.
      let seed=side?1957:729;
      const rnd=()=>((seed=seed*16807%2147483647)/2147483647);
      for(let k=0;k<91;k++){
        const t=rnd(),a=rnd(),size=(small?1.2:2.5)+rnd()*(small?4:9);
        const x=width*t*.75,y=height*(.07+.86*a)+4*Math.sin(phase*.55+k);
        ctx.globalAlpha=(1-t*.87)*(.15+rnd()*.48);
        ctx.strokeStyle=ctx.fillStyle=c;
        if(k%3)ctx.fillRect(x,y,size,size);
        else{ctx.lineWidth=1;ctx.strokeRect(x,y,size,size)}
      }
      ctx.restore();
    }
  }
  function animate(now){
    if(!active||reduced.matches||document.hidden||phase>4.95&&Math.abs(target-pointer)<.002)return;
    if(now-last>46){
      phase+=Math.min(80,now-last)*.001;
      pointer+=(target-pointer)*.14;paint();last=now;
    }
    frame=requestAnimationFrame(animate);
  }
  function resume(){cancelAnimationFrame(frame);frame=requestAnimationFrame(animate)}
  new ResizeObserver(measure).observe(canvas);
  new IntersectionObserver(([e])=>{active=e.isIntersecting;resume()}).observe(canvas);
  document.addEventListener('visibilitychange',resume);
  $('.intro').addEventListener('pointermove',e=>{target=e.clientX/Math.max(1,w)*2-1;resume()});
  $('.intro').addEventListener('pointerleave',()=>{target=0;resume()});
  measure();resume();
})();

const exampleData=[
  ['Six friends each eat six cheese slices and four pepperoni slices. A cheese pizza has 12 slices and a pepperoni pizza has eight. How many pizzas do they need?',
    'Combines both kinds of slices, then assumes every pizza has 12 slices.','6 × (6 + 4) ÷ 12','5 pizzas',
    'Counts each kind separately. They need three pizzas of each kind.','36 ÷ 12 + 24 ÷ 8','6 pizzas',true],
  ['Crista waters 20 plants. Four need half a cup each, eight need one cup each, and the rest need a quarter cup each. How much water does she need?',
    'Calculates the water for the last eight plants and stops there.','8 × ¼','2 cups',
    'Adds the water required by all three groups of plants.','4 × ½ + 8 + 8 × ¼','12 cups',true],
  ['Jim watches TV for two hours, then reads for half as long. He does this three times a week for four weeks. How much time does he spend in total?',
    'Includes all three sessions in each of the four weeks.','(2 + 1) × 3 × 4','36 hours',
    'Treats a single session as the weekly total.','(2 + 1) × 4','12 hours',false],
  ['John earns $2,000 a week. On January 1 he gets a 5% raise and a one-time $5,000 award. How much does he earn that year?',
    'Applies the raise to his annual salary and adds the one-time award.','$104,000 + $5,200 + $5,000','$114,200',
    'Computes the salary with the raise but leaves out the award.','$104,000 + $5,200','$109,200',false]
];
const uiIcon=id=>'<svg aria-hidden="true" class="i"><use href="#'+id+'"/></svg>';
const label=(ok,text)=>'<b class="'+(ok?'right':'wrong')+'">'+uiIcon(ok?'check':'close')+text+'</b>';
function showCase(i){
  const [question,why1,eq1,a1,why2,eq2,a2,helps]=exampleData[i];
  const side=(title,why,eq,answer,ok)=>'<div><div class="case-top"><h4>'+title+'</h4>'+label(ok,ok?'Correct':'Incorrect')+'</div><p>'+why+'</p><span class="mono">'+eq+'</span><strong>'+answer+'</strong></div>';
  $('#case-content').innerHTML='<h3>'+question+'</h3><div class="comparison">'+side('Current selector',why1,eq1,a1,!helps)+side('Historical selector',why2,eq2,a2,helps)+'</div><p class="gate-example">'+(helps?'The historical selector fixes the answer. A strict improvement like this qualifies for imitation.':'The historical selector hurts the answer. CoSi’s gate would reject this trajectory.')+'</p>';
}
switchGroup('#cases',showCase);showCase(0);

// Animated version of the illustrative replay prompt from Figure 3.
const walkScenes=[
  ['Two paths','Decode the same prompt twice.',
   'Both paths use the current predictor. The native path uses the current selector. The hybrid path uses the frozen selector from the previous task.'],
  ['Corrective gate','Check the final answers.',
   'Three bikes have six wheels. Only the hybrid answer is correct. CoSi keeps a trajectory only when it strictly improves the task score. Ties and regressions are skipped.'],
  ['Corrective cache','Remember how it got there.',
   'CoSi saves the hybrid reveal order and the historical confidence scores at each step. Every example remains available for ordinary replay, even if the gate rejects it.'],
  ['Selector loss','Match confidence at each position.',
   'At a saved state, the current predictor makes fresh proposals. The model learns to match the cached log confidences across all eligible positions using mean squared error.']
];
const tokenRow=(items,style='')=>'<div class="film-tokens '+style+'">'+items.map((v,i)=>'<span class="'+(v==='M'?'blank':'')+'" style="--i:'+i+'">'+v+'</span>').join('')+'</div>';
const film=(kind,arr,last,klass)=>'<div class="film-row '+klass+'"><b>'+kind+'</b><div class="unfold">'+tokenRow(arr,'earlier')+tokenRow(['3','×','2','=',last],'later')+'</div></div>';
function sceneArt(i){
  if(i===0) return '<div class="pair-decode"><div class="prompt-mini">How many wheels do three bicycles have?</div>'+film('Native',['M','M','M','=','3'],'3','fire')+film('Hybrid',['3','M','2','M','M'],'6','violet')+'</div>';
  if(i===1) return '<div class="gate-art"><div class="checks"><div class="fire">Native<strong>3 × 2 = 3</strong>'+label(false,'Score 0')+'</div><div class="violet">Hybrid<strong>3 × 2 = 6</strong>'+label(true,'Score 1')+'</div></div><div class="gate-wire"></div><b class="cache-pass">'+uiIcon('check')+'Keep hybrid trajectory</b></div>';
  if(i===2) return '<div class="memory"><div class="trail">'+[['M','M','M','M','M'],['3','M','2','M','M'],['3','×','2','=','6']].map((v,j)=>'<div class="cache-line" style="--j:'+j+'">'+tokenRow(v)+'<span>'+['Start','Reveal','Finish'][j]+'</span></div>').join('')+'</div><div class="save-arrow">'+uiIcon('forward')+'</div><div class="cache-disk"><svg viewBox="0 0 80 86" aria-hidden="true"><g fill="#352c74" stroke="#b7aaff" stroke-width="1.7"><path d="M8 16v51c0 18 64 18 64 0V16Z"/><path d="M8 49c0 18 64 18 64 0M8 32c0 18 64 18 64 0"/><ellipse cx="40" cy="16" rx="32" ry="12"/></g><path stroke="#dcd5ff" stroke-linecap="round" stroke-width="4" d="M18 33l1 0m-1 16 1 0m-1 17 1 0"/></svg>Cache</div></div>';
  // Schematic bar proportions from Figure 3b. No measured confidence data are implied.
  const pairs=[[64,82],[38,54],[52,78],[75,40],[87,35]];
  return '<div class="confidence"><div class="keys"><b>Current</b><b>Cached target</b></div><div class="conf-bars" role="img" aria-label="Current confidence bars move toward the cached target at five eligible positions">'+pairs.map(([a,b],j)=>'<div style="--from:'+a+'%;--to:'+b+'%;--i:'+j+'"><i></i><i></i><span>'+(j+1)+'</span></div>').join('')+'</div><div class="cap">Eligible position · schematic confidence</div><label class="match-slider">Before<input type="range" value="0" min="0" max="100" id="tween" aria-label="Illustrate progression toward the cached confidence targets">Matched</label></div>';
}
let stage=0, autoWalk=!reduced.matches, inView=false, walkTimer, started=false;
const walkButtons=$$('.walk-tabs button');
function syncWalk(){
  clearTimeout(walkTimer);
  const running=autoWalk && inView && !document.hidden && !$('dialog[open]');
  $('#walk').classList.toggle('still',!running);
  $('#walk-play use').setAttribute('href',autoWalk?'#pause':'#play');
  $('#walk-play span').textContent=autoWalk?'Pause':'Play';
  if(running)walkTimer=setTimeout(()=>changeStage((stage+1)%4, true),stage===3?9000:7700);
}
function changeStage(i,autoplay=false){
  stage=i;autoWalk=autoplay;
  const [k,title,copy]=walkScenes[i];
  $('#walk-kicker').textContent=k;$('#walk-title').textContent=title;$('#walk-text').textContent=copy;
  $('#theater').innerHTML=sceneArt(i);
  $('#theater').classList.toggle('manual',!autoplay);
  $('#theater').classList.remove('scrubbing');
  $('#walk').style.setProperty('--duration',i===3?'9s':'7.7s');
  if(i===3) {
    const slider=$('#tween'),bars=$$('.conf-bars i:first-child');
    const update=()=>{
      if(!slider.isConnected||$('#theater').classList.contains('scrubbing')||reduced.matches)return;
      const height=bars[0].clientHeight/bars[0].parentElement.clientHeight;
      slider.value=Math.max(0,Math.min(100,Math.round((height-.64)/.18*100)));
      if(!$('#theater').classList.contains('manual') || Number(slider.value)<99) setTimeout(update, inView?100:650);
    };
    slider.oninput=()=>{
      autoWalk=false;syncWalk();
      $('#theater').classList.add('scrubbing');
      bars.forEach(bar=>{
        const a=parseFloat(bar.parentElement.style.getPropertyValue('--from'));
        const b=parseFloat(bar.parentElement.style.getPropertyValue('--to'));
        bar.style.height=a*Math.pow(b/a,slider.value/100)+'%';
      });
    };
    if(!reduced.matches)requestAnimationFrame(update);
  }
  $('#walk-next').innerHTML=(i===3?'Start over ':'Next stage ')+uiIcon(i===3?'repeat':'forward');
  walkButtons.forEach((b,n)=>b.setAttribute('aria-pressed',i===n));
  syncWalk();
}
walkButtons.forEach((btn,i)=>btn.onclick=()=>changeStage(i));
$('#walk-prev').onclick=()=>changeStage((stage+3)%4);
$('#walk-next').onclick=()=>changeStage((stage+1)%4);
$('#walk-play').onclick=()=>{if(!autoWalk && ($('#theater').classList.contains('manual')||$('#theater').classList.contains('scrubbing')))changeStage(stage,true);else{autoWalk=!autoWalk;syncWalk()}};
$('#walk-replay').onclick=()=>changeStage(0,true);
changeStage(0,autoWalk);
new IntersectionObserver(([entry])=>{
  inView=entry.isIntersecting;
  if(inView&&!started){started=true;changeStage(stage,autoWalk)} else syncWalk();
},{threshold:.24}).observe($('#walk'));
document.addEventListener('visibilitychange',syncWalk);
$$('dialog').forEach(d=>new MutationObserver(syncWalk).observe(d,{attributes:true,attributeFilter:['open']}));
reduced.addEventListener('change',e=>{if(e.matches)changeStage(stage)});
$$('[data-show]').forEach(a=>a.onclick=()=>{
  const [s,m]=a.dataset.show.split(',').map(Number);
  $$('#datasets button')[s].click();$$('#metrics button')[m].click();
});

// Extra analyses on LLaDA-8B-Instruct and Multi-domain. Tables 4 and 10, Figure 10.
const ablations=[
 ['SeqFT',40.19,58.36,-12.97],['+ Replay',46.44,61.83,-4.76],
 ['+ Selector loss',48.77,62.24,.23],['+ Gate',49.76,62.77,1.14]
];
const variants=['Sequential fine-tuning','Experience replay','CoSi without the gate','CoSi'];
const orderResults=[
 ['Math → Code → Sum',[46.44,61.83,-4.76],[49.76,62.77,1.14]],
 ['Sum → Code → Math',[46.25,36.33,-2.81],[49.15,38.03,-1.19]],
 ['Code → Math → Sum',[46.82,47.01,-1.76],[48.78,48.79,.11]],
 ['Average',[46.50,48.39,-3.11],[49.23,49.86,.02]]
];
const scheduleFA=[[49.76,43.43,34.53],[48.69,43.38,35.33],[49.24,42.38,33.17]];
const replayFA=[46.44,39.25,31.66];
switchGroup('#ab-tabs',i=>$$('#studies article').forEach((x,j)=>x.hidden=i!==j));
$('#ladder').innerHTML=ablations.map(([title,fa],i)=>'<button aria-pressed="'+(i===3)+'"><span>'+title+'</span><b>'+number(fa)+'</b><div><i style="width:'+(fa/55*100)+'%"></i></div></button>').join('');
function showAb(i){
  const scores=ablations[i].slice(1);
  $('#ab-measures').innerHTML='<h4>'+variants[i]+'</h4><div class="readings">'+scores.map((v,j)=>'<div><span>'+metrics[j][0]+'</span><b>'+number(v,j===2)+'</b><small>'+(i?number(v-ablations[i-1][j+1],true)+' vs. previous':'Starting score')+'</small></div>').join('')+'</div>';
}
switchGroup('#ladder',showAb);showAb(3);
$('#order-buttons').innerHTML=orderResults.map(([title],j)=>'<button aria-pressed="'+(j===3)+'">'+title+'</button>').join('');
function showOrder(i){
  const [,a,b]=orderResults[i];
  $('#order-data').innerHTML='<table><thead><tr><th>Method</th><th>FA</th><th>CA</th><th>BWT</th></tr></thead><tbody>'+[a,b,b.map((v,j)=>v-a[j])].map((row,r)=>'<tr class="'+(r===2?'ours':'')+'"><th scope="row">'+['ER','CoSi','Gain'][r]+'</th>'+row.map((v,j)=>'<td>'+number(v,r===2||j===2)+'</td>').join('')+'</tr>').join('')+'</tbody></table><p class="note">Sum denotes summarization. Gains use the displayed mean scores.</p>';
}
switchGroup('#order-buttons',showOrder);showOrder(3);
const ks=[1,2,4];
$('#heat').innerHTML='<span>Mining ↓</span>'+ks.map(v=>'<b>Infer ×'+v+'</b>').join('')+scheduleFA.map((row,i)=>'<b>×'+ks[i]+'</b>'+row.map((v,j)=>'<button aria-label="Mine '+ks[i]+', infer '+ks[j]+', FA '+number(v)+'" aria-pressed="'+(i===2&&j===0)+'" style="--shade:'+((v-30)*3.3)+'%">'+number(v)+'</button>').join('')).join('');
function showSchedule(i){
  const r=Math.floor(i/3),c=i%3,v=scheduleFA[r][c],gain=v-replayFA[c];
  $('#schedule-note').innerHTML='<span class="mono">Mine ×'+ks[r]+' &nbsp; / &nbsp; Infer ×'+ks[c]+'</span><b>'+number(gain,true)+' pts</b><p>CoSi scores <strong>'+number(v)+'</strong> FA versus <strong>'+number(replayFA[c])+'</strong> for ER with '+ks[c]+(c?' reveals':' reveal')+' per inference step.</p>';
}
switchGroup('#heat',showSchedule);showSchedule(6);
window.addEventListener('resize',updateNav);
window.addEventListener('load',updateNav);

// Figure 13. Values recovered from the plotted paths on page 27, aligned to
// the EX-DB grid. Each last value and series mean agree with FA and CA in Table 2.
(function spiderStages(){
  const values = {
    "SeqFT": [77.48, 54.69, 66.86, 64.33, 75.56, 69.61, 63.95, 69.73, 69.68, 62.89, 58.13],
    "EWC": [77.48, 67.78, 73.73, 72.64, 74.44, 72.48, 71.48, 70.96, 62.88, 65.63, 66.36],
    "LwF": [77.48, 62.85, 67.31, 60.9, 75.17, 71.76, 68.24, 64.76, 73.06, 71.14, 72.16],
    "O-LoRA": [77.48, 59.83, 62.76, 63.89, 69.06, 64.63, 68.94, 65.64, 63.4, 60.97, 62.11],
    "ER": [77.48, 64.52, 58.72, 61.25, 72.17, 74.94, 63.73, 65.87, 60.34, 64.34, 64.29],
    "DER++": [77.48, 69.96, 65.25, 66.81, 73.96, 75.88, 74.9, 70.16, 65.84, 62.24, 62.12],
    "SEEKR": [77.48, 68.76, 68.2, 70.66, 76.35, 80.63, 76.22, 73.51, 69.26, 75.46, 73.46],
    "CoSi": [77.48, 70.93, 77.13, 79.16, 78.76, 78.2, 79.83, 77.19, 78.72, 78.66, 75.64]
  };
  const colors = {CoSi:'#604ad9', SEEKR:'#254769', ER:'#cf672e', LwF:'#317bb6', EWC:'#905590', 'DER++':'#b35966', 'O-LoRA':'#89743d', SeqFT:'#707b8d'};
  const keys = Object.keys(colors);
  const patterns = {EWC:'7 4', 'O-LoRA':'9 4 2 4', 'DER++':'4 3', SeqFT:'3 4'};
  const plot = $('#trace-plot'), play = $('#trace-play'), range = $('#trace-range');
  let stage=10, selected='', clock=null, width, height;
  const x = i=>32+(width-47)*i/10;
  const y = v=>18+(85-v)*(height-49)/35;
  const series = name=>'<button style="--series:'+colors[name]+'" aria-pressed="false">'+name+'<span></span></button>';
  $('#trace-scores').innerHTML=keys.map(series).join('');
  const buttons=$$('#trace-scores button');
  function draw(){
    width=plot.clientWidth; height=plot.clientHeight;
    if(!width || !height) return;
    let grid='', lines='';
    for(let v=50;v<=85;v+=5){
      grid+='<path d="M32 '+y(v)+'H'+x(10)+'" stroke="#e1e2ed"/><text x="21" y="'+(y(v)+4)+'" text-anchor="end">'+v+'</text>';
    }
    for(let i=0;i<=10;i++){
      if(width>=292 || i%2===0 || stage===i)
        grid+='<text x="'+x(i)+'" y="'+(height-9)+'" text-anchor="middle" class="'+(i===stage?'selected-tick':'')+'">T'+i+'</text>';
    }
    const order=keys.slice().reverse().filter(k=>k!==selected && k!=='CoSi');
    if(selected && selected!=='CoSi') order.push(selected);
    order.push('CoSi');
    for (const k of order){
      const main=k==='CoSi', focused=k===selected, full=focused||main;
      const opacity=full?1:selected?.17:k==='ER'||k==='SEEKR'?.92:.68;
      const stroke=main?3.6:focused?2.8:1.8;
      const points=values[k].map((v,i)=>x(i)+','+y(v)).join(' ');
      lines+='<g class="curve" opacity="'+opacity+'" fill="'+colors[k]+'"><polyline points="'+points+'" fill="none" stroke="'+colors[k]+'" stroke-linejoin="round" stroke-width="'+stroke+'" stroke-dasharray="'+(patterns[k]||'none')+'"/>';
      values[k].forEach((v,i)=>{
        const active=i===stage;
        const r=active?(full?6:3.6):full?4.2:2;
        lines+='<circle cx="'+x(i)+'" cy="'+y(v)+'" r="'+r+'" stroke="white" stroke-width="'+(active?1.9:full?1:.3)+'"/>';
      });
      lines+='</g>';
    }
    const marker='<path d="M'+x(stage)+' 11V'+(height-26)+'" stroke="#7666d9" stroke-dasharray="4 4" stroke-width="1.4"/>';
    const shade=clock?'<rect x="'+(x(stage)+6)+'" y="9" width="'+Math.max(0,width-x(stage)-6)+'" height="'+(height-32)+'" fill="white" opacity=".83"/>':'';
    plot.innerHTML='<svg aria-hidden="true" viewBox="0 0 '+width+' '+height+'">'+grid+marker+lines+shade+'</svg>';
  }
  function show(i){
    stage=i; range.value=i; range.setAttribute('aria-valuetext','T'+i);
    $('#trace-stage').textContent='T'+i;
    $('#trace-count').textContent=(i+1)+(i?' tasks learned':' task learned');
    buttons.forEach((button,j)=>{
      const key=keys[j], val=values[key][i].toFixed(2);
      button.querySelector('span').textContent=val;
      button.setAttribute('aria-label',key+' '+val+'%. Highlight curve');
      button.setAttribute('aria-pressed',selected===key);
    });
    const best=keys.slice(1).sort((a,b)=>values[b][i]-values[a][i])[0];
    const rival=selected && selected!=='CoSi'?selected:best;
    const delta=values.CoSi[i]-values[rival][i];
    const lead=delta>0?'leads':'trails';
    $('#trace-insight').innerHTML='<strong>T'+i+' &nbsp;·&nbsp; </strong>'+(i===0?'All eight methods start from the same checkpoint at 77.48% accuracy.':
      'CoSi '+lead+' '+rival+' by <strong>'+Math.abs(delta).toFixed(2)+' points</strong> across the first '+(i+1)+' tasks.'+(i===5?' SEEKR ranks first at this stage.':''));
    draw();
  }
  function stop(){
    if(!clock) return;
    clearInterval(clock); clock=null;
    play.innerHTML='<svg class="i" aria-hidden="true"><use href="#play"/></svg><span>Play stages</span>';
    draw();
  }
  buttons.forEach((button,i)=>button.onclick=()=>{
    selected=keys[i]===selected?'':keys[i];
    show(stage);
  });
  play.onclick=()=>{
    if(clock){stop();return}
    play.innerHTML='<svg class="i" aria-hidden="true"><use href="#pause"/></svg><span>Pause stages</span>';
    clock=setInterval(()=>{show(stage+1);if(stage===10)stop()},1400);
    show(stage===10?0:stage);
  };
  function point(event){
    const index=Math.max(0,Math.min(10,Math.round((event.clientX-plot.getBoundingClientRect().left-32)*10/(width-47))));
    if(index!==stage) show(index);
  }
  plot.onpointerdown=e=>{stop();point(e)};
  plot.onpointermove=e=>{if(!clock && (e.pointerType==='mouse'||e.buttons))point(e)};
  range.oninput=()=>{stop();show(Number(range.value))};
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
  new IntersectionObserver(([entry])=>{if(!entry.isIntersecting)stop()}).observe($('#stages'));
  new ResizeObserver(draw).observe(plot);
  show(10);
})();
