const $=s=>document.querySelector(s);
let step=0,petCount=0,escapeCount=0,lastEscape=0;
const answers={cravings:{},date:'',time:'',note:'',custom:'',surprise:false,moods:[]};
const names=['Una pregunta','Tus antojos','El ambiente','Cuándo','Un último detalle','Quedamos así'];
const foodGroups=[
 {id:'coffee',icon:'☕',name:'Café',mood:'wink',options:['Americano','Cappuccino','Latte','Mocaccino','Frío'],line:'Cafecito. Ese aroma sí me convence.'},
 {id:'chocolate',icon:'🍫',name:'Chocolate caliente',mood:'shy',options:["Con malvaviscos","Con leche"],line:'Calientito. Cuidado con el piquito.'},
 {id:'juice',icon:'🍹',name:'Jugos',mood:'happy',options:["Fresa","Mango","Maracuyá","Piña","Naranja","Surtido","Papaya","Especial"],line:'Algo fresquito. Buena idea.'},
 {id:'sandwich',icon:'🥪',name:'Sánguches',mood:'snack',options:["Pollo","Jamón y queso","Mixto","Vegetariano","Triples"],line:'Un mordisquito. Solo uno.'},
 {id:'shake',icon:'🥤',name:'Milkshakes',mood:'excited',options:['Oreo','Chocolate','Fresa','Vainilla','Lúcuma'],line:'Yo no sé usar cañita, pero aprendo.'},
 {id:'cake',icon:'🍰',name:'Tortas',mood:'snack',options:["Zanahoria","Tres leches","Chocolate","Selva negra"],line:'La parte de la torta me interesa mucho.'},
 {id:'dessert',icon:'🍮',name:'Postres',mood:'happy',options:["Cheesecake","Brownie","Pie de limón","Waffles","Crepes","Helado","Tiramisú","Crema volteada"],line:'Siempre hay sitio para algo dulce.'},
 {id:'wings',icon:'🍗',name:'Alitas',mood:'surprised',options:["BBQ","Acevichadas","Maracuyá","Sin salsa","Sin picante","Con picante"],line:'¡Alitas! Las mías son para volar, aviso.'},
 {id:'maki',icon:'🍣',name:'Makis',mood:'curious',options:["Acevichados","Crocante","California","Salmón tartar"],line:'¿Compartimos unos rollitos?'},
 {id:'sushi',icon:'🍱',name:'Sushi',mood:'nod',options:["Nigiri de salmón","Nigiri de atún","Nigiri de langostino"],line:'Anotado. Hoy se come rico.'},
 {id:'salty',icon:'🍟',name:'Algo más salado',mood:'snack',options:["Papas fritas","Hamburguesa","Pizza","Tequeños","Tacos"],line:'Dulce y salado. Me gusta cómo piensas.'},
 {id:'grill',icon:'🥩',name:'Parrillas',secondary:true,mood:'snack',options:["Carne","Pollo","Chorizo","Mixta"],line:'Parrillita. Esto ya se puso serio.'},
 {id:'chicken',icon:'🍗',name:'Pollo a la brasa',secondary:true,mood:'happy',options:['Con chimichurri'],line:'Con chimichurri. Anotadísimo.'}
];
function cravingsLabel(){if(answers.surprise)return 'Sorpréndeme. Lo dejo en tus manos.';const items=foodGroups.filter(g=>answers.cravings[g.id]).map(g=>g.name+(answers.cravings[g.id].length?' ('+answers.cravings[g.id].join(', ')+')':''));if(answers.custom.trim())items.push(answers.custom.trim());return items.join(' · ')}
function selectedGroups(){return foodGroups.filter(g=>answers.cravings[g.id])}
function foodReaction(group,option){const extra={'Con malvaviscos':'¡Con nubecitas! Yo quiero una.','Con leche':'Suavecito y con leche. Anotado.','Zanahoria':'Torta de zanahoria. Momo aprobaría.','Tres leches':'Tres leches. Ni una menos.','Con picante':'Voy buscando agua por si acaso.','Oreo':'Oreo. Aquí ya me convenciste.','Lúcuma':'Lúcuma. Ese sabor merece un aleteo.'};react(option==='Con picante'?'surprised':group.mood,extra[option]||(option?option+'. Va a la lista.':group.line));$('#bunny').dataset.plan=group.name;let prop=$('#plan-prop');if(!prop){prop=document.createElement('span');prop.id='plan-prop';prop.setAttribute('aria-hidden','true');$('.mascot-wrap').append(prop)}prop.hidden=false;prop.textContent=group.icon;prop.classList.remove('prop-enter');void prop.offsetWidth;prop.classList.add('prop-enter')}
const expandedFood=new Set();
function renderCravings(){
 const list=$('#food-list');list.replaceChildren();list.classList.toggle('surprise-selected',answers.surprise);
 const surprise=document.createElement('div');surprise.id='card-surprise';surprise.className='food-group surprise-craving'+(answers.surprise?' active':'');
 const surpriseButton=document.createElement('button');surpriseButton.type='button';surpriseButton.id='surprise-choice';surpriseButton.className='surprise-button';surpriseButton.setAttribute('aria-pressed',String(answers.surprise));surpriseButton.innerHTML='<span class="food-icon">🎁</span><span><strong>¿No te decides? Déjame sorprenderte</strong><small>'+(answers.surprise?'Confío en ti. Tú eliges.':'Lo dejo en tus manos.')+'</small></span><span class="surprise-check" aria-hidden="true">'+(answers.surprise?'✓':'+')+'</span>';
 surpriseButton.onclick=()=>{answers.surprise=!answers.surprise;$('#error').textContent='';renderCravings();perchOn('surprise');react(answers.surprise?'excited':'nod',answers.surprise?'¡Misión secreta! Yo guardo el secreto.':'Volvemos a tus antojos. No perdimos nada.');$('#surprise-choice').focus({preventScroll:true})};surprise.append(surpriseButton);
 if(answers.surprise){const edit=document.createElement('button');edit.type='button';edit.className='surprise-edit';edit.textContent='Mejor quiero elegir';edit.onclick=()=>surpriseButton.click();surprise.append(edit)}
 foodGroups.forEach(group=>{
  const active=Boolean(answers.cravings[group.id]),open=expandedFood.has(group.id),row=document.createElement('div');row.id='card-'+group.id;row.className='food-group'+(active?' active':'')+(group.secondary?' food-secondary':'');if(group.id==='grill'){const divider=document.createElement('p');divider.className='more-cravings';divider.textContent='O si se te antoja algo más…';list.append(divider)}
  const head=document.createElement('div');head.className='food-head';
  const label=document.createElement('label');label.className='food-select';const check=document.createElement('input');check.type='checkbox';check.checked=active;check.setAttribute('aria-label','Elegir '+group.name);label.append(check);const title=document.createElement('span');title.innerHTML='<span class="food-icon">'+group.icon+'</span><strong>'+group.name+'</strong>';label.append(title);
  check.onchange=()=>{if(check.checked){answers.cravings[group.id]=[];expandedFood.add(group.id);foodReaction(group)}else{delete answers.cravings[group.id];expandedFood.delete(group.id);react('nod','Listo, lo quitamos.')}$('#error').textContent='';renderCravings();perchOn(group.id);$('#card-'+group.id+' .food-select input').focus({preventScroll:true})};
  const expand=document.createElement('button');expand.type='button';expand.id='food-'+group.id;expand.className='food-expand';expand.setAttribute('aria-expanded',String(open));expand.setAttribute('aria-controls','options-'+group.id);expand.setAttribute('aria-label',(open?'Comprimir ':'Ver variedades de ')+group.name);expand.textContent=open?'Comprimir':'Ver variedades';
  expand.onclick=()=>{if(open)expandedFood.delete(group.id);else expandedFood.add(group.id);renderCravings();perchOn(group.id);if(!open)react('curious','A ver, ¿cómo te provoca '+group.name.toLowerCase()+'?');$('#food-'+group.id).focus({preventScroll:true})};
  head.append(label,expand);row.append(head);
  const picked=document.createElement('p');picked.className='food-picked';picked.hidden=!active||open;picked.textContent=active?(answers.cravings[group.id].join(' · ')||'Elegido · variedades a tu gusto'):'';row.append(picked);
  const options=document.createElement('fieldset');options.id='options-'+group.id;options.hidden=!open;options.className='food-options';const legend=document.createElement('legend');legend.textContent='Puedes marcar varias variedades.';options.append(legend);
  group.options.forEach(option=>{const optionLabel=document.createElement('label'),input=document.createElement('input');input.type='checkbox';input.checked=active&&answers.cravings[group.id].includes(option);input.onchange=()=>{if(!answers.cravings[group.id]){answers.cravings[group.id]=[];check.checked=true;row.classList.add('active')}const values=answers.cravings[group.id];if(input.checked){values.push(option);foodReaction(group,option)}else{values.splice(values.indexOf(option),1);react('nod','Ese lo quitamos.')}updateCravingsCount();perchOn(group.id)};optionLabel.append(input,document.createTextNode(option));options.append(optionLabel)});row.append(options);list.append(row);
 });
 list.append(surprise);
 const custom=document.createElement('div');custom.id='card-custom';custom.className='food-group custom-craving';
 const customLabel=document.createElement('label');customLabel.htmlFor='custom-craving';customLabel.innerHTML='¿Se me escapó tu antojo? <span class="optional">Opcional</span>';
 const customInput=document.createElement('textarea');customInput.id='custom-craving';customInput.rows=2;customInput.maxLength=200;customInput.placeholder='Escríbelo aquí…';customInput.value=answers.custom;customInput.oninput=()=>{answers.custom=customInput.value;$('#error').textContent='';updateCravingsCount()};customInput.onfocus=()=>perchOn('custom');customInput.onchange=()=>{if(answers.custom.trim())react('nod','Ese también va. Gracias por la pista.')};custom.append(customLabel,customInput);list.append(custom);
 updateCravingsCount();requestAnimationFrame(updateCompanion);
}
function updateCravingsCount(){const count=selectedGroups().length+(answers.custom.trim()?1:0);if(answers.surprise){$('#cravings-count').textContent='Listo. El plan queda en mis manos.';return}$('#cravings-count').textContent=count?count+' antojo'+(count===1?'':'s')+' en tu lista':'Puedes elegir varios. No hay que decidirse por uno.'}

let perchId=null,companion=null,companionFrame=0,travelTimer,speechTimer;
function makeCompanion(){if(companion)return;companion=document.createElement('div');companion.className='pipo-companion';companion.hidden=true;const speech=document.createElement('div');speech.className='companion-speech';speech.setAttribute('aria-hidden','true');companion.append(speech);document.body.append(companion)}
function perchOn(id){perchId=id;makeCompanion();requestAnimationFrame(updateCompanion)}
function homePipo(){if(!companion)return;clearTimeout(travelTimer);clearTimeout(speechTimer);const bird=$('#bunny');if(bird.parentElement===companion)$('#mascot-home').append(bird);companion.hidden=true;companion.classList.remove('speaking');delete bird.dataset.commuting;document.querySelectorAll('.is-perch').forEach(e=>e.classList.remove('is-perch'))}
function updateCompanion(){
 companionFrame=0;if(step!==1&&step!==2){homePipo();return}makeCompanion();
 const home=$('.mascot-wrap').getBoundingClientRect(),card=perchId?($('#card-'+perchId)||$('#'+perchId)):null,rect=card?.getBoundingClientRect();
 const canPerch=rect&&rect.top>=60&&rect.top<innerHeight-170;
 const inHome=$('#bunny').parentElement.id==='mascot-home';
 if(!canPerch&&(inHome?home.bottom>80:home.top>=20&&home.bottom<innerHeight-20)){homePipo();return}
 const bird=$('#bunny');if(tourLayer)stopTour();
 const width=canPerch?96:80,x=canPerch?Math.max(8,Math.min(innerWidth-width-8,rect.right-width-4)):innerWidth-width-14,y=canPerch?Math.max(8,rect.top-3):innerHeight-122;
 const wasHome=bird.parentElement!==companion;
 if(wasHome){const origin=bird.getBoundingClientRect();companion.style.transform='translate('+origin.left+'px,'+origin.top+'px)';companion.append(bird);companion.hidden=false;void companion.offsetWidth}
 const previous=companion.dataset.target,target=canPerch?perchId:'dock';companion.dataset.target=target;companion.dataset.mode=canPerch?'perch':'dock';companion.style.width=width+'px';companion.style.transform='translate('+x+'px,'+y+'px)';
 document.querySelectorAll('.is-perch').forEach(e=>e.classList.remove('is-perch'));if(canPerch)card.classList.add('is-perch');
 if(wasHome||previous!==target){clearTimeout(travelTimer);bird.dataset.commuting='true';travelTimer=setTimeout(()=>delete bird.dataset.commuting,750)}
}
function queueCompanion(){if(!companionFrame)companionFrame=requestAnimationFrame(updateCompanion)}
function companionSpeech(text){if(!companion||companion.hidden||text===undefined)return;const speech=companion.querySelector('.companion-speech');speech.textContent=text;clearTimeout(speechTimer);if(!text){companion.classList.remove('speaking');return}companion.classList.add('speaking');speechTimer=setTimeout(()=>companion.classList.remove('speaking'),3600)}
window.addEventListener('scroll',queueCompanion,{passive:true});window.addEventListener('resize',queueCompanion);window.visualViewport?.addEventListener('resize',queueCompanion);
let reactionTimer,flightTimer,idleTimer,groomTimer,reactionVersion=0,tourLayer=null,lastActivity=Date.now();
const IDLE_FLIGHT_DELAY=12000,IDLE_FLIGHT_DURATION=4200;
let groomIntroShown=false;
const GROOM_LINE='No es por meter presión, pero ya me peiné.';
const idleLines=['Yo solo vine a dar apoyo moral.','','Ya voy imaginando el ambiente.','Sin apuro. Estoy aquí.','¿Algún detalle más? Te escucho.','Ahora sí. La carta está lista.'];
const moodLabels={love:'sostiene una carta',happy:'sonríe',thinking:'inclina la cabeza pensativo',shy:'se tapa la carita con las alas',party:'vuela para celebrar',snack:'picotea buscando semillas',sleepy:'bosteza y cabecea',pet:'se acurruca al recibir una caricia',excited:'aletea emocionado',surprised:'da un saltito de sorpresa',innocent:'mira a un lado fingiendo inocencia',music:'baila al ritmo de la música',curious:'mira a ambos lados',wink:'guiña un ojo',stretch:'estira sus alas',nod:'asiente',swoop:'planea contento',oops:'se sorprende porque falta una respuesta'};
function stopTour(){tourLayer?.remove();tourLayer=null;delete $('#bunny').dataset.touring}
function cancelReaction(){clearTimeout(groomTimer);delete $('#bunny').dataset.grooming;clearTimeout(reactionTimer);clearTimeout(flightTimer);clearTimeout(idleTimer);stopTour();reactionVersion++}
function pose(mood,text){const bird=$('#bunny');bird.dataset.flight='rest';bird.dataset.mood='reset';bird.classList.remove('petted');void bird.offsetWidth;bird.dataset.mood=mood;bird.setAttribute('aria-label','Lati '+(moodLabels[mood]||'espera'));if(text!==undefined)$('#bubble').textContent=text;companionSpeech(text);if(text===GROOM_LINE){clearTimeout(groomTimer);bird.dataset.grooming='true';bird.setAttribute('aria-label','Lati se acomoda la crestita con un ala');groomTimer=setTimeout(()=>{delete bird.dataset.grooming;bird.setAttribute('aria-label','Lati '+(moodLabels[bird.dataset.mood]||'espera'))},2400)}}
function scheduleIdleFlight(){clearTimeout(idleTimer);if(document.hidden||matchMedia('(prefers-reduced-motion: reduce)').matches)return;const version=reactionVersion;idleTimer=setTimeout(()=>{if(version===reactionVersion&&!document.hidden&&$('#bunny').dataset.mood==='love')startIdleFlight()},Math.max(0,IDLE_FLIGHT_DELAY-(Date.now()-lastActivity)))}
function settle(){cancelReaction();pose('love',idleLines[step]);scheduleIdleFlight()}
function startIdleFlight(){
  if(companion&&!companion.hidden){lastActivity=Date.now();scheduleIdleFlight();return}
  const bird=$('#bunny'),rect=bird.getBoundingClientRect();
  // A small oval starts and ends at Lati's perch. Reserve space for wing tips
  // and banking so the entire bird stays inside the visible viewport.
  const radiusX=Math.max(0,Math.min(110,rect.left-35,innerWidth-rect.right-35));
  const radiusY=Math.max(0,Math.min(70,(rect.top-35)/2));
  if(radiusX<12||radiusY<12||rect.bottom>innerHeight-25){lastActivity=Date.now();scheduleIdleFlight();return}
  cancelReaction();
  const version=reactionVersion;
  tourLayer=document.createElement('div');tourLayer.className='pipo-tour';tourLayer.setAttribute('aria-hidden','true');
  const flying=bird.cloneNode(true);flying.removeAttribute('id');flying.removeAttribute('aria-label');flying.dataset.mood='happy';flying.dataset.flight='tour';flying.classList.remove('petted');
  flying.style.setProperty('--tour-x',rect.left+'px');flying.style.setProperty('--tour-y',rect.top+'px');flying.style.setProperty('--tour-rx',radiusX+'px');flying.style.setProperty('--tour-ry',radiusY+'px');
  tourLayer.append(flying);document.body.append(tourLayer);bird.dataset.touring='true';
  flightTimer=setTimeout(()=>{if(version!==reactionVersion)return;lastActivity=Date.now();settle()},IDLE_FLIGHT_DURATION);
}
function noteActivity(){lastActivity=Date.now();if(tourLayer){settle();return}if($('#bunny').dataset.mood==='love')scheduleIdleFlight()}
['pointermove','pointerdown','keydown','input','scroll'].forEach(name=>document.addEventListener(name,noteActivity,{passive:true}));
window.addEventListener('resize',noteActivity);
function react(mood,text,duration){cancelReaction();pose(mood,text);const version=reactionVersion;const flights={excited:'hover',surprised:'hop',party:'loop',swoop:'glide',stretch:'flutter'};if(flights[mood]){$('#bunny').dataset.flight=flights[mood];flightTimer=setTimeout(()=>{if(version===reactionVersion)$('#bunny').dataset.flight='rest'},mood==='party'?2400:mood==='swoop'?1600:900)}reactionTimer=setTimeout(()=>{if(version===reactionVersion)settle()},(duration??(mood==='party'?3100:mood==='sleepy'?2600:2200))+1000)}
document.addEventListener('visibilitychange',()=>{if(document.hidden)cancelReaction();else settle()});
function minDate(){const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')}
function dateLabel(){return new Date(answers.date+'T12:00:00').toLocaleDateString('es-PE',{weekday:'long',day:'numeric',month:'long'})}
function timeLabel(){const [h,m]=answers.time.split(':').map(Number);return (h%12||12)+':'+String(m).padStart(2,'0')+' '+(h<12?'a. m.':'p. m.')}
function summary(){return '¿Quedamos así? ♡\n\nMis antojos: '+cravingsLabel()+'\nAmbiente: '+ambienceLabel()+'\n'+dateLabel()+' a las '+timeLabel()+'\nEl lugar es sorpresa.'+(answers.note.trim()?'\nMi nota: '+answers.note.trim():'')+'\n\nEse café que tenemos pendiente…'}
function focusQuestion(){const h=$('#content h1');h.tabIndex=-1;h.focus({preventScroll:true})}
function celebrate(){if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;for(let i=0;i<18;i++){const e=document.createElement('span');e.className='confetto';e.textContent=i%2?'♥':'✦';e.style.left=Math.random()*100+'%';e.style.animationDelay=Math.random()*.7+'s';$('#confetti').append(e);setTimeout(()=>e.remove(),4500)}}


const ambienceOptions=[
 {id:'outdoors',icon:'🌿',label:'Al aire libre',detail:'Un poquito de aire y sin apuro.',mood:'swoop',line:'Ustedes pasean, yo voy por arriba.'},
 {id:'quiet',icon:'🕯️',label:'Un rincón tranquilo para conversar',detail:'Que podamos escucharnos bien.',mood:'pet',line:'Cerquita y sin gritar. Me gusta ese plan.'},
 {id:'dressy',icon:'✨',label:'Algo bonito para arreglarnos',detail:'Una excusa para ponernos guapos.',mood:'excited',line:'Dame un segundo. Me acomodo el copete.'},
 {id:'music',icon:'🎶',label:'Con musiquita de fondo',detail:'De esa que acompaña la conversación.',mood:'music',line:'Yo pongo el pasito. Ustedes no miren.'},
 {id:'trust',icon:'🎁',label:'Tú elige, confío en ti',detail:'El ambiente también puede ser sorpresa.',mood:'wink',line:'Confianza recibida. El secreto queda conmigo.'}
];
function ambienceLabel(){return answers.moods.join(' · ')}
function ambienceReaction(option){react(option.mood,option.line,2600);let prop=$('#plan-prop');if(!prop){prop=document.createElement('span');prop.id='plan-prop';prop.setAttribute('aria-hidden','true');$('.mascot-wrap').append(prop)}prop.hidden=false;prop.textContent=option.icon;prop.classList.remove('prop-enter');void prop.offsetWidth;prop.classList.add('prop-enter')}
function renderAmbience(){
 const list=$('#ambience-list');list.replaceChildren();
 ambienceOptions.forEach(option=>{
  const selected=answers.moods.includes(option.label),button=document.createElement('button');button.type='button';button.id='ambience-'+option.id;button.className='ambience-choice'+(selected?' selected':'');button.setAttribute('aria-pressed',String(selected));button.innerHTML='<span class="ambience-icon" aria-hidden="true">'+option.icon+'</span><span><strong>'+option.label+'</strong><small>'+option.detail+'</small></span><span class="ambience-check" aria-hidden="true">'+(selected?'✓':'+')+'</span>';
  button.onclick=()=>{if(selected){answers.moods=answers.moods.filter(value=>value!==option.label);react('nod','Listo, ese ambiente lo quitamos.')}else{if(option.id==='trust')answers.moods=[option.label];else{answers.moods=answers.moods.filter(value=>value!==ambienceOptions.find(o=>o.id==='trust').label);answers.moods.push(option.label)}ambienceReaction(option)}$('#error').textContent='';renderAmbience();perchOn('ambience-'+option.id);$('#ambience-'+option.id).focus({preventScroll:true})};list.append(button);
 });
 $('#ambience-count').textContent=answers.moods.length===0?'Puedes marcar varios.':answers.moods.includes(ambienceOptions[4].label)?'Listo. Yo me encargo del ambiente.':answers.moods.length+' ambiente'+(answers.moods.length===1?'':'s')+' para imaginar el plan.';
}

let changingStep=false;
function showPlanScene(){
 const groups=answers.surprise?[]:selectedGroups(),scene=groups[groups.length-1];
 let prop=$('#plan-prop');if(prop)prop.hidden=step<1||!scene;
 if(step===2)react('curious','Ya sé qué te provoca. ¿Cómo te imaginas el lugar?',2600);
 if(step===1){if(!groomIntroShown){groomIntroShown=true;react('love',GROOM_LINE,3400)}else react('excited','A ver esos antojos. Puedes elegir varios.',2400)}
 if(step===3&&answers.surprise)react('shy','El plan queda en secreto. Solo falta saber cuándo.',2600);
 if(step===3&&!answers.surprise&&!scene&&answers.custom.trim())react('nod','Tu antojo ya está anotado. ¿Qué día puedes?');
 if(step===3&&scene){foodReaction(scene);$('#bubble').textContent='Antojos y ambiente anotados. ¿Qué día puedes?'}
 if(step===3&&answers.moods.length){const option=ambienceOptions.find(o=>o.label===answers.moods.at(-1));ambienceReaction(option);$('#bubble').textContent=option.id==='trust'?'El ambiente queda de sorpresa. Pongámosle fecha.':'Ese ambiente ya lo voy imaginando. ¿Qué día puedes?'}
 if(step===4){const hour=Number(answers.time.split(':')[0]);react(hour>=22?'sleepy':'curious',hour>=22?'A esa hora yo llevo pijama. ¿Algo más que deba saber?':'Ya tenemos el día y la hora. ¿Algún detalle más?',2500)}
 if(step===5)react('shy','Yo ya tengo la carta lista. Falta tu sí.',2600);
}
let confirming=false,confirmedResult=null;
function invitationView(){return {cravings:cravingsLabel(),ambience:ambienceLabel(),day:dateLabel(),time:timeLabel(),note:answers.note.trim(),place:'Sorpresa'}}
function fillPlanSummary(){
 $('#sum-plan').textContent=cravingsLabel();$('#sum-mood').textContent=ambienceLabel();$('#sum-date').textContent=dateLabel()+', '+timeLabel();$('#sum-place').textContent='Sorpresa';
 if(answers.note.trim()){const row=document.createElement('div'),dt=document.createElement('dt'),dd=document.createElement('dd');dt.textContent='Tu nota';dd.textContent=answers.note.trim();row.append(dt,dd);$('.summary').append(row)}
}
function planSummaryMarkup(){return '<dl class="summary"><div><dt>Antojos</dt><dd id="sum-plan"></dd></div><div><dt>Ambiente</dt><dd id="sum-mood"></dd></div><div><dt>Cuándo</dt><dd id="sum-date"></dd></div><div><dt>Dónde</dt><dd id="sum-place"></dd></div></dl>'}
function renderFinalScreen(){
 const c=$('#content');c.innerHTML='<span class="handwritten">Bueno, entonces…</span><h1>¿Quedamos así?</h1>'+planSummaryMarkup()+'<p class="send-note">Si te gusta el plan, dame el sí.<br>Del lugar me encargo yo.</p>';
 fillPlanSummary();
}
async function downloadInvitation(){
 const b=$('#download-invitation');if(!confirmedResult)return;b.disabled=true;b.textContent='Preparando tu invitación…';
 try{const saved=await window.PipoInvitationStore.get(confirmedResult.plan.planId).catch(()=>null);await window.PipoInvitation.download(confirmedResult.plan,$('.pipo-art'),saved?.blob);react('wink','Una copia para ti. Guárdala bonito.')}catch{ $('#error').textContent='No pudimos descargar la imagen. Inténtalo de nuevo.' }finally{b.disabled=false;b.textContent='Descargar mi invitación'}
}
function showConfirmed(){
 const c=$('#content');c.innerHTML='<span class="handwritten">Lati volvió con buenas noticias.</span><h1>Tenemos un plan.</h1><p class="confirmation-check">♡ Confirmado por ti</p>'+planSummaryMarkup()+'<button type="button" class="download-invitation" id="download-invitation">Descargar mi invitación</button><p class="download-hint">Una imagen para guardar este plan.</p>';
 fillPlanSummary();$('#download-invitation').onclick=downloadInvitation;$('#next').hidden=true;$('#back').textContent='Ajustar el plan';$('.card-foot').textContent='P. D. Ahora sí me voy a poner nervioso.';
 react('happy','¡Listo! Yo guardo la carta. Tú guarda la fecha.',3000);celebrate();focusQuestion();
}
const pause=ms=>new Promise(resolve=>setTimeout(resolve,ms));
async function letterFlight(reduced){
 if(reduced){react('wink','La carta está lista.');await pause(250);return}
 const original=$('#bunny'),stage=$('.letter-stage'),target=$('.letter-envelope').getBoundingClientRect(),home=original.getBoundingClientRect(),layer=document.createElement('div'),copy=original.cloneNode(true);
 const homeX=Math.max(0,Math.min(innerWidth-180,home.left)),homeY=Math.max(20,Math.min(innerHeight-200,home.top));
 const pickX=Math.max(0,Math.min(innerWidth-180,target.left+target.width/2-90)),pickY=Math.max(10,target.top-95);
 layer.className='pipo-delivery';layer.setAttribute('aria-hidden','true');copy.removeAttribute('id');copy.removeAttribute('data-touring');copy.dataset.mood='happy';copy.dataset.flight='delivery';copy.classList.remove('petted');
 layer.style.setProperty('--delivery-x',pickX+'px');layer.style.setProperty('--delivery-y',pickY+'px');layer.style.setProperty('--pickup-x',(homeX-pickX)+'px');layer.style.setProperty('--pickup-y',(homeY-pickY)+'px');layer.style.setProperty('--delivery-right',(innerWidth+220)+'px');layer.style.setProperty('--delivery-left',(-innerWidth-220)+'px');
 layer.append(copy);document.body.append(layer);original.dataset.delivering='true';
 try{
  $('.letter-status').textContent='Lati viene a recoger nuestra carta…';await pause(1450);
  layer.classList.add('carrying');stage.classList.add('taken');react('shy','Bien guardadita. Vuelvo en un ratito.',4000);await pause(850);
  $('.letter-status').textContent='Lati lleva nuestra carta. Ya vuelve…';layer.classList.add('departing');await pause(5600);
 }finally{layer.remove();delete original.dataset.delivering}
}
async function confirmDate(){
 if(confirming||changingStep)return;confirming=true;cancelReaction();homePipo();const form=$('#form'),reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 form.inert=true;form.setAttribute('aria-busy','true');$('#next').disabled=true;
 try{
  window.PipoAnalytics.capture(answers,foodGroups,'confirmation');confirmedResult=window.PipoAnalytics.confirm(answers,invitationView());window.PipoAnalytics.flush();
  $('#content').innerHTML='<span class="handwritten">Lo dejamos por escrito.</span><h1 tabindex="-1">Una carta para nosotros.</h1><div class="letter-stage"><div class="letter-paper"><span class="letter-heading">Nuestro plan ♡</span><p class="letter-text" aria-hidden="true"></p></div><div class="letter-envelope" aria-hidden="true"><span class="envelope-fold"></span><span class="envelope-front"></span><span class="envelope-flap"></span><span class="envelope-heart">♥</span></div></div><p class="letter-status" role="status" aria-live="polite">Escribiendo nuestro plan…</p>';
  $('.navigation').hidden=true;$('.card-foot').textContent='P. D. Lati lleva el correo del corazón.';$('#content h1').focus({preventScroll:true});
  void window.PipoInvitationStore.get(confirmedResult.plan.planId).then(async saved=>{if(saved)return saved;const blob=await window.PipoInvitation.createBlob(confirmedResult.plan,$('.pipo-art'));return window.PipoInvitationStore.save(confirmedResult.plan,blob)}).then(()=>window.PipoInvitationStore.flush()).catch(()=>{});
  const text=summary(),output=$('.letter-text');react('thinking','Que no se me olvide ningún detalle.',2200);
  if(reduced)output.textContent=text;else await new Promise(resolve=>{const start=performance.now();function write(now){const progress=Math.min(1,(now-start)/2500);output.textContent=text.slice(0,Math.ceil(text.length*progress));output.scrollTop=output.scrollHeight;if(progress<1)requestAnimationFrame(write);else resolve()}requestAnimationFrame(write)});
  await pause(reduced?0:650);$('.letter-stage').classList.add('folding');$('.letter-status').textContent='Doblamos el plan y lo guardamos con cariño…';react('love','Una carta así se guarda bonito.',3800);await pause(reduced?100:2850);
  await letterFlight(reduced);
  showConfirmed();
 }catch{ $('#error').textContent='No pudimos confirmar el plan. Inténtalo otra vez.';renderFinalScreen();$('#next').hidden=false; }
 finally{form.inert=false;form.removeAttribute('aria-busy');$('#next').disabled=false;$('.navigation').hidden=false;confirming=false;focusQuestion();}
}

async function showPlanningMoment(){
  // A short visual interlude only: no lookup, booking, or extra collection.
  const form=$('#form'),panel=document.createElement('section');
  panel.id='planning-moment';panel.className='planning-moment';panel.setAttribute('aria-label','Preparando nuestra salida');
  panel.innerHTML='<span class="handwritten">Dame un momentito…</span><h1 tabindex="-1">Armando nuestro plan.</h1><div class="planning-icons" aria-hidden="true"></div><p class="planning-message" role="status" aria-live="polite"></p><div class="planning-track" role="progressbar" aria-label="Preparando el plan" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><span></span></div><p class="planning-secret">El lugar sigue siendo un secreto.</p>';
  const groups=selectedGroups(),icons=answers.surprise?['🎁','♡','✦']:groups.slice(0,3).map(g=>g.icon);
  if(!icons.length)icons.push('💌','♡');
  const iconBox=panel.querySelector('.planning-icons');icons.forEach(icon=>{const el=document.createElement('span');el.textContent=icon;iconBox.append(el)});
  const phases=answers.surprise?
    [['thinking','Preparando una pequeña sorpresa…'],['shy','Pensando en un plan para dos…'],['wink','Guardando el secreto…']]:
    [['thinking','Juntando tus antojos…'],['snack','Buscando cómo combinarlos…'],['shy','Imaginando el ambiente que elegiste…']];
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches,delay=reduced?300:1050;
  form.hidden=true;form.before(panel);$('#stepLabel').textContent='Un momentito';$('.card-foot').textContent='P. D. Lati se toma su trabajo muy en serio.';
  panel.querySelector('h1').focus({preventScroll:true});
  try{
    for(let i=0;i<phases.length;i++){
      const [mood,text]=phases[i];panel.querySelector('.planning-message').textContent=text;
      const amount=[12,48,83][i],track=panel.querySelector('.planning-track');track.setAttribute('aria-valuenow',String(amount));track.firstElementChild.style.width=amount+'%';
      react(mood,i===0?'Déjamelo a mí.':i===1?'Estoy haciendo cálculos de antojos.':'Ya casi. Me falta disimular los nervios.',delay);
      await new Promise(resolve=>setTimeout(resolve,delay));
    }
    const track=panel.querySelector('.planning-track');track.setAttribute('aria-valuenow','100');track.firstElementChild.style.width='100%';
    panel.querySelector('.planning-message').textContent='Listo. Tenemos un plan.';
    await new Promise(resolve=>setTimeout(resolve,reduced?100:250));
  }finally{panel.remove();form.hidden=false;}
}
async function changeStep(nextStep){
  if(confirming||changingStep||nextStep<0||nextStep>5)return;
  changingStep=true;cancelReaction();
  const form=$('#form'),direction=nextStep>step?1:-1,reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  form.inert=true;form.setAttribute('aria-busy','true');
  try{
    if(!reduced)await form.animate([{opacity:1,transform:'translateY(0)'},{opacity:0,transform:'translateY('+(-direction*10)+'px)'}],{duration:160,easing:'ease-in',fill:'forwards'}).finished;
    if(nextStep===5)await showPlanningMoment();
    step=nextStep;homePipo();render();showPlanScene();requestAnimationFrame(updateCompanion);if(step===5){window.PipoAnalytics?.capture(answers,foodGroups,'summary');window.PipoAnalytics?.complete(answers);}
    if(!reduced){form.getAnimations().forEach(a=>a.cancel());await form.animate([{opacity:0,transform:'translateY('+(direction*16)+'px)'},{opacity:1,transform:'translateY(0)'}],{duration:300,easing:'cubic-bezier(.2,.8,.2,1)'}).finished}
  }finally{form.getAnimations().forEach(a=>a.cancel());form.inert=false;form.removeAttribute('aria-busy');changingStep=false;focusQuestion()}
}

function render(){$('.card').dataset.step=String(step);if(step!==1&&step!==2)homePipo();escapeCount=0;lastEscape=0;$('#later').textContent='Otro día, ¿sí?';$('#later').style.left='';$('#later').style.top='';$('#button-game').hidden=step!==0;$('#error').textContent='';$('#stepLabel').textContent=names[step];$('#count').textContent=(step+1)+' de 6';$('#bar').style.width=((step+1)/6*100)+'%';$('#back').hidden=step===0;$('#back').textContent='Volver';$('#next').hidden=false;$('#next').textContent=['Sí, vamos','Estos son mis antojos','Así me provoca','Ese día puedo','Listo, seguimos','Confirmar nuestro plan'][step];$('.card-foot').textContent=step===0?'P. D. Sí, hice una página para preguntártelo.':step===5?'P. D. Lati quiere ir. Le hemos dicho que no.':'Puedes volver si cambias de idea.';const c=$('#content');
if(step===0){c.innerHTML='<span class="handwritten">Ese café que tenemos pendiente…</span><h1>¿Salimos?</h1><p>Yo pongo las ganas, tú te pones bonita.</p>';settle()}
if(step===1){c.innerHTML='<h1>¿Qué te provoca?</h1><p>Marca todo lo que se te antoje.<br>De eso me encargo yo después.</p><p id="cravings-count" role="status"></p><div id="food-list"></div>';renderCravings();react('thinking','Puedes pedir dulce y salado. Yo no juzgo.')}
if(step===2){c.innerHTML='<h1>¿Qué mood te provoca?</h1><p>El lugar sigue siendo sorpresa.<br>Pero el ambiente lo imaginamos juntos.</p><p>Puedes elegir varias opciones. Las combinamos a tu gusto.</p><p id="ambience-count" role="status"></p><div id="ambience-list"></div>';renderAmbience();react('curious','Un rincón tranquilo, musiquita… te escucho.')}
if(step===3){c.innerHTML='<h1>¿Cuándo puedes?</h1><p>Busca un día que te venga bien.</p><div class="date-fields"><div><label for="date">Día</label><input required type="date" id="date"></div><div><label for="time">Hora de inicio</label><input required type="time" id="time" aria-describedby="time-note"></div></div><p id="time-note" class="time-note">Tú pon la hora de inicio.<br>La de despedirnos… prefiero no pensarla.</p>';$('#date').min=minDate();['date','time'].forEach(k=>{$('#'+k).value=answers[k];$('#'+k).onchange=e=>{answers[k]=e.target.value;if(!answers[k]){settle();return}const late=k==='time'&&Number(answers.time.split(':')[0])>=22;react(late?'sleepy':k==='date'?'nod':'shy',late?'A esa hora yo ya estoy en pijama.':k==='date'?'Anotado: '+dateLabel()+'.':Number(answers.time.split(':')[0])<12?'Plan mañanero. Primero desayuno.':'Esa hora me gusta. Ya falta menos.')}});react('thinking','Déjame anotar. Con esta alita cuesta.')}
if(step===4){c.innerHTML='<h1>¿Algo más?</h1><p>¿Faltó algún antojo o hay algo que prefieras evitar?<br>El lugar lo dejo de sorpresa.</p><label for="note">Te leo <span class="optional">(opcional)</span></label><textarea id="note" maxlength="350" rows="3" placeholder="Algo que se me haya escapado…"></textarea>';$('#note').value=answers.note;$('#note').oninput=e=>{answers.note=e.target.value};$('#note').onchange=()=>{if(answers.note.trim())react('nod','Anotado. Lo voy a tener en cuenta.')};react('curious','Soy todo oídos. Bueno, casi todo plumas.')}
if(step===5)renderFinalScreen();
}
$('#form').onsubmit=e=>{e.preventDefault();if(changingStep||confirming)return;let error='',target;if(step===1&&!answers.surprise&&!selectedGroups().length&&!answers.custom.trim())error='Marca al menos un antojo para darme una pista.';if(step===2&&!answers.moods.length)error='Marca un ambiente o déjame sorprenderte.';if(step===3){if(!answers.date||answers.date<minDate()){error='Elige una fecha de hoy en adelante.';target=$('#date')}else if(!answers.time){error='Falta la hora.';target=$('#time')}}if(error){$('#error').textContent=error;react('oops','Espera, falta un detallito.');target?.focus();return}if(step===5){confirmDate();return}changeStep(step+1)};
$('#back').onclick=()=>changeStep(step-1);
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
  b.textContent=escapeCount>=3?'¿Y si mejor decimos que sí?':'Otro día, ¿sí?';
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
const mascotHome=document.createElement('div');mascotHome.id='mascot-home';$('#bunny').before(mascotHome);mascotHome.append($('#bunny'));
$('#pet').onclick=()=>{petCount++;react(petCount%3===0?'stretch':'pet',petCount%3===0?'Una estiradita y seguimos.':petCount%2?'Bueno, una caricia sí acepto.':'Así no puedo hacerme el serio.');$('#bunny').classList.remove('petted');void $('#bunny').offsetWidth;$('#bunny').classList.add('petted')};$('#bunny').onclick=()=>$('#pet').click();render();

$('#next').addEventListener('pointerenter',event=>{
  if(step!==0||event.pointerType!=='mouse')return;
  react('excited','Ese, ese. Ese botón me gusta.');
});
$('#next').addEventListener('pointerleave',()=>{
  if(step===0&&$('#bunny').dataset.mood==='excited')settle();
});




// Compare committed state, so rendering and compressing cards never count as selections.
let trackingTextTimer;
function captureChoices(reason){window.PipoAnalytics?.capture(answers,foodGroups,reason)}
captureChoices('initial');
document.addEventListener('change',()=>{clearTimeout(trackingTextTimer);queueMicrotask(()=>captureChoices('change'))});
document.addEventListener('click',()=>queueMicrotask(()=>captureChoices('click')));
document.addEventListener('input',event=>{if(event.target.matches('#date,#time')){answers[event.target.id]=event.target.value;captureChoices('input')}else if(event.target.matches('textarea')){clearTimeout(trackingTextTimer);trackingTextTimer=setTimeout(()=>captureChoices('text_commit'),400)}});
document.addEventListener('visibilitychange',()=>{if(document.hidden){clearTimeout(trackingTextTimer);captureChoices('hidden');window.PipoAnalytics?.flush(true)}});
window.addEventListener('pagehide',()=>{clearTimeout(trackingTextTimer);captureChoices('pagehide');window.PipoAnalytics?.flush(true)});

