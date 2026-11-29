const $=s=>document.querySelector(s);
let step=0,petCount=0,escapeCount=0,lastEscape=0;
const answers={plan:'',date:'',time:'',place:''};
const names=['Una pregunta','El plan','Cuándo','Dónde','Quedamos así'];
const plans=[['☕','Un café','y nos ponemos al día'],['🍜','Algo de comer','con postre, por favor'],['🎬','Una película','tú eliges cuál'],['🌿','Salir a caminar','sin apuro']];
function react(mood,text){$('#bunny').dataset.mood=mood;$('#bunny').setAttribute('aria-label','Momo '+({happy:'sonríe',thinking:'piensa',shy:'se sonroja',party:'celebra',love:'abraza un corazón',snack:'tiene hambre',sleepy:'tiene sueño',pet:'disfruta una caricia',excited:'sonríe emocionado con las patitas levantadas',surprised:'abre los ojos de sorpresa',innocent:'mira a un lado fingiendo inocencia'}[mood]));$('#bubble').textContent=text}
function minDate(){const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')}
function dateLabel(){return new Date(answers.date+'T12:00:00').toLocaleDateString('es-PE',{weekday:'long',day:'numeric',month:'long'})}
function timeLabel(){const [h,m]=answers.time.split(':').map(Number);return (h%12||12)+':'+String(m).padStart(2,'0')+' '+(h<12?'a. m.':'p. m.')}
function summary(){return '¿Quedamos así? ♡\n\n'+answers.plan+'\n'+dateLabel()+' a las '+timeLabel()+'\n'+answers.place.trim()+'\n\nTengo ganas de verte.'}
function focusQuestion(){const h=$('#content h1');h.tabIndex=-1;h.focus({preventScroll:true})}
function celebrate(){if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;for(let i=0;i<18;i++){const e=document.createElement('span');e.className='confetto';e.textContent=i%2?'♥':'✦';e.style.left=Math.random()*100+'%';e.style.animationDelay=Math.random()*.7+'s';$('#confetti').append(e);setTimeout(()=>e.remove(),4500)}}
function render(){escapeCount=0;lastEscape=0;$('#later').textContent='Otro día, ¿sí?';$('#later').style.left='';$('#later').style.top='';$('#button-game').hidden=step!==0;$('#error').textContent='';$('#stepLabel').textContent=names[step];$('#count').textContent=(step+1)+' de 5';$('#bar').style.width=((step+1)*20)+'%';$('#back').hidden=step===0;$('#next').textContent=['Sí, vamos','Este plan me gusta','Ese día puedo','Ya está','Enviar el plan por WhatsApp'][step];$('.card-foot').textContent=step===0?'P. D. Sí, hice una página para preguntártelo.':step===4?'P. D. Momo quiere ir. Le hemos dicho que no.':'Puedes volver si cambias de idea.';const c=$('#content');
if(step===0){c.innerHTML='<span class="handwritten">Tengo ganas de verte.</span><h1>¿Salimos?</h1><p>Elegimos qué hacer, cuándo y dónde.<br>Yo pongo las ganas.</p>';react('love','Yo solo vine a dar apoyo moral.')}
if(step===1){c.innerHTML='<h1>¿Qué te provoca?</h1><p>Podemos empezar por aquí.</p><div class="choices"></div>';plans.forEach(([icon,name,sub])=>{const b=document.createElement('button');b.type='button';b.className='choice';b.setAttribute('aria-pressed',String(answers.plan===name));b.innerHTML='<span class="choice-icon">'+icon+'</span><span><strong>'+name+'</strong><small>'+sub+'</small></span><span class="choice-check" aria-hidden="true">✓</span>';b.classList.toggle('selected',answers.plan===name);b.onclick=()=>{answers.plan=name;c.querySelectorAll('.choice').forEach(x=>{x.classList.toggle('selected',x===b);x.setAttribute('aria-pressed',String(x===b))});const reactions={'Un café':['happy','Bien. Tiempo para hablar de todo.'],'Algo de comer':['snack','¿Y una zanahoria para mí?'],'Una película':['shy','No voy a interrumpir. Creo.'],'Salir a caminar':['happy','Voy. Ah, ¿era solo para ustedes?']};react(...reactions[name])};$('.choices').append(b)});react('thinking','Decisión difícil. Yo elegiría comida.')}
if(step===2){c.innerHTML='<h1>¿Cuándo puedes?</h1><p>Busca un día que te venga bien.</p><div class="date-fields"><div><label for="date">Día</label><input required type="date" id="date"></div><div><label for="time">Hora</label><input required type="time" id="time"></div></div>';$('#date').min=minDate();['date','time'].forEach(k=>{$('#'+k).value=answers[k];$('#'+k).oninput=e=>{answers[k]=e.target.value;const late=k==='time'&&Number(answers.time.split(':')[0])>=22;react(late?'sleepy':'shy',late?'A esa hora yo ya estoy en pijama.':'Ya se está poniendo serio esto.')}});react('thinking','Déjame anotar. Con esta patita cuesta.')}
if(step===3){c.innerHTML='<h1>¿Dónde nos vemos?</h1><p>El nombre del lugar está bien.<br>Los detalles los arreglamos después.</p><label for="place">Lugar</label><input id="place" required maxlength="180" placeholder="Ese café que tienes pendiente…" autocomplete="off">';$('#place').value=answers.place;$('#place').oninput=e=>{answers.place=e.target.value;if(e.target.value.trim())react('happy','Listo. Yo les guardo el secreto.')};react('thinking','¿Uno nuevo o el de siempre?')}
if(step===4){c.innerHTML='<span class="handwritten">Bueno, entonces…</span><h1>Tenemos una cita.</h1><dl class="summary"><div><dt>Qué</dt><dd id="sum-plan"></dd></div><div><dt>Cuándo</dt><dd id="sum-date"></dd></div><div><dt>Dónde</dt><dd id="sum-place"></dd></div></dl><p class="send-note">Mándame el plan y lo dejamos acordado.</p><button type="button" class="copy" id="copy">Copiar el plan</button>';$('#sum-plan').textContent=answers.plan;$('#sum-date').textContent=dateLabel()+', '+timeLabel();$('#sum-place').textContent=answers.place.trim();$('#copy').onclick=async()=>{try{await navigator.clipboard.writeText(summary());$('#copy').textContent='Copiado'}catch{$('#error').textContent='No se pudo copiar. Puedes enviarlo por WhatsApp.'}};react('party','Estoy tranquilo. TRANQUILÍSIMO.');celebrate()}
}
$('#form').onsubmit=e=>{e.preventDefault();let error='',target;if(step===1&&!answers.plan)error='Elige uno para seguir.';if(step===2){if(!answers.date||answers.date<minDate()){error='Elige una fecha de hoy en adelante.';target=$('#date')}else if(!answers.time){error='Falta la hora.';target=$('#time')}}if(step===3&&!answers.place.trim()){error='Falta el lugar.';target=$('#place')}if(error){$('#error').textContent=error;target?.focus();return}if(step===4){window.open('https://wa.me/?text='+encodeURIComponent(summary()),'_blank','noopener,noreferrer');return}step++;render();focusQuestion()};
$('#back').onclick=()=>{step--;render();focusQuestion()};
function escapeButton(event){
  if(step!==0)return;
  event?.preventDefault();
  // A touch can produce a following click. Count that gesture only once.
  const now=performance.now();if(now-lastEscape<180)return;lastEscape=now;
  escapeCount++;
  const b=$('#later'),zone=$('#escape-zone');
  const reactions=[['surprised','Uy, se movió.'],['innocent','No fui yo.'],['shy','¿Qué? Yo no estoy haciendo nada.'],['innocent','Qué raro funciona este botón.'],['happy','El otro se está portando mejor.']];
  const [mood,line]=reactions[escapeCount<=3?escapeCount-1:3+(escapeCount%2)];
  react(mood,line);
  b.textContent=escapeCount>=3?'¿Y si mejor un café?':'Otro día, ¿sí?';
  const maxX=Math.max(0,zone.clientWidth-b.offsetWidth),maxY=Math.max(0,zone.clientHeight-b.offsetHeight);
  const oldX=b.offsetLeft,oldY=b.offsetTop;
  let x,y;
  if(escapeCount===1){x=Math.max(0,Math.min(maxX,oldX+(oldX>maxX/2?-55:55)));y=Math.min(maxY,oldY+24)}
  else {x=oldX>maxX/2?Math.random()*maxX*.22:maxX*(.78+Math.random()*.22);y=oldY>maxY/2?4:maxY-4}
  b.style.left=x+'px';b.style.top=y+'px';
}
$('#later').addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')escapeButton(e)});
$('#later').addEventListener('pointerdown',escapeButton);
$('#later').addEventListener('click',escapeButton);
window.addEventListener('resize',()=>{const b=$('#later'),z=$('#escape-zone');if(step===0&&escapeCount){b.style.left=Math.max(0,Math.min(b.offsetLeft,z.clientWidth-b.offsetWidth))+'px';b.style.top=Math.max(0,Math.min(b.offsetTop,z.clientHeight-b.offsetHeight))+'px'}});
$('#pet').onclick=()=>{petCount++;react('pet',petCount%2?'Bueno, una caricia sí acepto.':'Así no puedo hacerme el serio.');$('#bunny').classList.remove('petted');void $('#bunny').offsetWidth;$('#bunny').classList.add('petted')};$('#bunny').onclick=()=>$('#pet').click();render();

let beforeYesHover=null;
$('#next').addEventListener('pointerenter',event=>{
  if(step!==0||event.pointerType!=='mouse')return;
  beforeYesHover={mood:$('#bunny').dataset.mood,text:$('#bubble').textContent};
  react('excited','Ese, ese. Ese botón me gusta.');
});
$('#next').addEventListener('pointerleave',()=>{
  if(step===0&&beforeYesHover&&$('#bunny').dataset.mood==='excited')react(beforeYesHover.mood,beforeYesHover.text);
  beforeYesHover=null;
});
