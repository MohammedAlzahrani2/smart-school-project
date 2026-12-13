{
const $=s=>document.querySelector(s);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const DAY=864e5, SCHOOL_DAYS=60, KEY='riyada-smart-v1';
const LOCS=['فصل 1/1','فصل 1/2','فصل 2/1','فصل 2/2','فصل 3/1','فصل 3/2','معمل العلوم','معمل الحاسب','مصادر التعلم','دورات المياه – الدور الأرضي','المقصف','الملعب'];
const NAMES=['عبدالله سعد','فيصل ناصر','محمد علي','خالد سالم','سلطان فهد','عمر يوسف','تركي ماجد','يزيد حمد','نواف عادل','بندر صالح','راكان مشعل','ريان طلال','عبدالعزيز بدر','مازن هاني','حسام وليد','سعود ثامر','أنس زياد','إياد مهند','فارس عماد','مشاري رائد','زياد خليل','حمزة سامي','ماجد إبراهيم','ليث عمرو'];
const CLS=['1/1','1/2','2/1','2/2','3/1','3/2'];
const SKILLS={'رياضيات':['العمليات على الكسور','حل المعادلات الخطية'],'علوم':['قراءة الرسوم البيانية','المفاهيم الأساسية للطاقة'],'لغتي':['الفهم القرائي','الكتابة الوظيفية'],'English':['Reading comprehension','Basic grammar']};
let now=Date.now();
// مفتاح اليوم المحلي: تُفرَّغ قائمة «اليوم» عند تغيّره حتى لا يتراكم عدد المتأخرين من أيام سابقة
const dayKey=()=>{const d=new Date();return`${d.getFullYear()}-${d.getMonth()+1}-${d.getDate()}`};
function seed(){
  let r=7;const rnd=()=>(r=(r*9301+49297)%233280)/233280;
  const st=NAMES.map((n,i)=>{const weak=i%5===0||i===7;return{id:1001+i,name:n,cls:CLS[i%6],grade:Math.round(weak?48+rnd()*12:66+rnd()*30),hw:Math.round(weak?45+rnd()*25:75+rnd()*25),abs:weak?Math.round(4+rnd()*5):Math.round(rnd()*3),late:Math.round(rnd()*(weak?5:2)),subj:Object.keys(SKILLS)[i%4]}});
  const t=(loc,type,imp,desc,daysAgo,status)=>({loc,type,imp,desc,at:now-daysAgo*DAY,status});
  const tk=[t('فصل 2/1','تكييف','l','المكيف لا يبرد',5,'جديد'),t('دورات المياه – الدور الأرضي','سباكة ومياه','s','تسرب مياه على الأرضية',2,'قيد الإصلاح'),t('معمل الحاسب','أجهزة تقنية وعرض','l','جهاز العرض لا يعمل',1,'جديد'),t('فصل 2/1','كهرباء وإنارة','l','إنارة متقطعة',0.2,'جديد'),t('المقصف','أبواب ونوافذ','m','مقبض الباب مكسور',9,'مغلق'),t('فصل 3/2','أثاث','m','3 كراسي تالفة',3,'قيد الإصلاح')];
  tk.forEach((x,i)=>x.no=101+i);
  return{st,tk,next:107,today:[],day:dayKey()};
}
let S;try{S=JSON.parse(localStorage.getItem(KEY))}catch(e){}
if(!S||!S.st)S=seed();
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}};
const rollDay=()=>{if(S.day!==dayKey()){S.today=[];S.day=dayKey();save()}};

const PRI={s:['عاجل',1,'t-red'],l:['متوسط',3,'t-amb'],m:['عادي',7,'t-n']};
const pri=t=>(t.imp==='m'&&t.type==='كهرباء وإنارة')?PRI.l:PRI[t.imp];
const due=t=>t.at+pri(t)[1]*DAY;
const overdue=t=>t.status!=='مغلق'&&now>due(t);
const absRate=s=>Math.round(s.abs/SCHOOL_DAYS*1000)/10;
const risk=s=>Math.round(0.5*(100-s.grade)+0.3*Math.min(100,absRate(s)*5)+0.2*(100-s.hw));
const rLvl=v=>v>45?['تدخل عاجل','t-red','var(--red)']:v>=30?['متابعة','t-amb','var(--amb)']:['مستقر','t-g','var(--g)'];
const wLvl=s=>s.abs>=8?['أحمر','t-red','دراسة حالة وإحالة للجنة التوجيه']:s.abs>=5?['برتقالي','t-amb','استدعاء ولي الأمر – رابط حجز موعد']:(s.abs>=3||s.late>=3)?['أصفر','t-amb','رسالة تنبيه + إشعار الموجه']:['سليم','t-g','تعزيز إيجابي'];
const fmtDue=t=>{if(t.status==='مغلق')return'—';const h=Math.round((due(t)-now)/36e5);return h<0?`متأخر ${Math.ceil(-h/24)} يوم`:h<24?`باقي ${h} ساعة`:`باقي ${Math.round(h/24)} يوم`};

function dash(){
  const open=S.tk.filter(t=>t.status!=='مغلق'),od=open.filter(overdue);
  const lateToday=S.today.filter(e=>e.kind==='late').length;
  const avgAbs=(S.st.reduce((a,s)=>a+absRate(s),0)/S.st.length).toFixed(1);
  const hi=S.st.filter(s=>risk(s)>45);
  $('#dLead').textContent=`${od.length} بلاغات تجاوزت مهلتها و${hi.length} طلاب يحتاجون تدخلاً عاجلاً`;
  const k=[[open.length,'بلاغات مفتوحة'],[od.length,'تجاوزت المهلة',od.length>0],[lateToday,'متأخرون اليوم'],[avgAbs+'%','متوسط نسبة الغياب'],[hi.length,'طلاب بخطر مرتفع',hi.length>0]];
  $('#kpis').innerHTML=k.map(([v,l,h])=>`<div class="kpi${h?' hot':''}"><b>${esc(v)}</b><span>${l}</span></div>`).join('');
  const al=[];
  od.forEach(t=>al.push(['t-red','صيانة',`بلاغ #${t.no} في ${t.loc} (${t.type}) تجاوز المهلة – صُعِّد لقائد المدرسة`]));
  const roomF={};open.forEach(t=>{if(t.loc.startsWith('فصل'))roomF[t.loc]=(roomF[t.loc]||0)+1});
  Object.entries(roomF).filter(([,n])=>n>1).forEach(([l,n])=>al.push(['t-amb','بيئة التعلم',`${l} فيه ${n} أعطال مفتوحة تؤثر على التعلم – أولوية في جدول الفني`]));
  S.st.filter(s=>s.abs>=5&&risk(s)>45).forEach(s=>al.push(['t-red','غياب + تحصيل',`${s.name} (${s.cls}): ${s.abs} غيابات ومؤشر خطر ${risk(s)} – خطة علاجية ولقاء أسرة`]));
  S.today.slice(-3).reverse().forEach(e=>al.push(['t-n','حاضر',`${e.name}: ${e.kind==='late'?'تأخر صباحي':'غياب'} الساعة ${e.time} – أُشعرت الأسرة`]));
  $('#alerts').innerHTML=al.length?al.map(([c,t,x])=>`<li><span class="tag ${c}">${t}</span><span>${esc(x)}</span></li>`).join(''):'<li>لا تنبيهات.</li>';
  const by={};open.forEach(t=>by[t.loc]=(by[t.loc]||0)+1);
  const e=Object.entries(by).sort((a,b)=>b[1]-a[1]),mx=Math.max(1,...e.map(x=>x[1]));
  $('#locBars').innerHTML=e.map(([l,n])=>`<div class="bar${n>1?' hot':''}"><span>${esc(l)}</span><i style="width:${n/mx*100}%"></i><b>${n}</b></div>`).join('')||'<p class="mut">لا بلاغات مفتوحة.</p>';
  const g=[['تدخل عاجل',s=>risk(s)>45,'hot'],['متابعة',s=>risk(s)>=30&&risk(s)<=45,''],['مستقر',s=>risk(s)<30,'']];
  $('#riskBars').innerHTML=g.map(([l,f,c])=>{const n=S.st.filter(f).length;return`<div class="bar ${c}"><span>${l}</span><i style="width:${n/S.st.length*100}%"></i><b>${n}</b></div>`}).join('');
}

function fix(){
  $('#qrs').innerHTML=LOCS.map(l=>`<button type="button" data-loc="${esc(l)}">▦ ${esc(l)}</button>`).join('');
  if(!$('#fLoc').options.length)$('#fLoc').innerHTML=LOCS.map(l=>`<option>${esc(l)}</option>`).join('');
  const f=$('#fFilter').value;
  const rows=S.tk.filter(t=>f==='all'||t.status!=='مغلق').sort((a,b)=>(a.status==='مغلق')-(b.status==='مغلق')||due(a)-due(b));
  $('#fRows').innerHTML=rows.map(t=>{const p=pri(t);const st=t.status==='مغلق'?'t-g':overdue(t)?'t-red':'t-n';
    const act=t.status==='جديد'?`<button data-act="start" data-no="${t.no}">بدء الإصلاح</button>`:t.status==='قيد الإصلاح'?`<button data-act="close" data-no="${t.no}">إغلاق</button>`:'<span class="mut">تم</span>';
    return`<tr><td>#${t.no}</td><td>${esc(t.loc)}</td><td>${esc(t.type)}<br><span class="mut" style="font-size:14px">${esc(t.desc)}</span></td><td><span class="tag ${p[2]}">${p[0]}</span></td><td>${fmtDue(t)}</td><td><span class="tag ${st}">${esc(t.status)}${overdue(t)?' · متأخر':''}</span></td><td>${act}</td></tr>`}).join('')||'<tr><td colspan="7">لا بلاغات.</td></tr>';
}
$('#qrs').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;$('#fLoc').value=b.dataset.loc;$('#fDesc').focus();$('#fLog').textContent=`تم مسح باركود «${b.dataset.loc}» – الموقع معبأ تلقائياً.`});
$('#fForm').addEventListener('submit',e=>{e.preventDefault();
  const t={no:S.next++,loc:$('#fLoc').value,type:$('#fType').value,imp:$('#fImp').value,desc:$('#fDesc').value.trim(),at:Date.now(),status:'جديد'};
  S.tk.push(t);const p=pri(t);const rep=S.tk.filter(x=>x.loc===t.loc&&x.type===t.type).length;
  $('#fLog').innerHTML=`✓ البلاغ #${t.no} سُجّل بأولوية <b>${p[0]}</b> (مهلة ${p[1]===1?'24 ساعة':p[1]+' أيام'}). أُرسل بريد إلى وكيل الشؤون المدرسية ومسؤول الصيانة${p[0]==='عاجل'?' وقائد المدرسة':''}.${rep>1?` <br>تنبيه: هذا العطل تكرر ${rep} مرات في الموقع نفسه – مرشح للصيانة الوقائية.`:''}`;
  $('#fDesc').value='';save();render()});
$('#fFilter').addEventListener('change',fix);
$('#fRows').addEventListener('click',e=>{const b=e.target.closest('button[data-act]');if(!b)return;const t=S.tk.find(x=>x.no==b.dataset.no);
  t.status=b.dataset.act==='start'?'قيد الإصلاح':'مغلق';if(t.status==='مغلق')t.closed=Date.now();
  $('#fLog').textContent=`البلاغ #${t.no}: الحالة الآن «${t.status}»${t.status==='مغلق'?' – أُشعر المُبلِّغ بالإغلاق.':'.'}`;save();render()});

let lastMsg='';
function gate(){
  $('#gList').innerHTML=S.st.map(s=>`<option value="${s.id}">${esc(s.name)} – ${s.cls}</option>`).join('');
  const rows=[...S.st].sort((a,b)=>b.abs-a.abs||b.late-a.late);
  $('#gRows').innerHTML=rows.map(s=>{const w=wLvl(s);return`<tr><td>${esc(s.name)}<br><span class="mut" style="font-size:13px">${s.id}</span></td><td>${s.cls}</td><td>${s.abs}</td><td>${s.late}</td><td><span class="tag ${w[1]}">${w[0]}</span></td><td>${w[2]}</td></tr>`}).join('');
}
$('#gForm').addEventListener('submit',e=>{e.preventDefault();const s=S.st.find(x=>x.id==$('#gId').value.trim());
  if(!s){$('#gMsg').textContent='الرقم غير موجود. جرّب رقماً من 1001 إلى 1024.';return}
  const k=$('#gKind').value,d=new Date(),time=d.toLocaleTimeString('ar-SA',{hour:'2-digit',minute:'2-digit'});
  const before=wLvl(s)[0];if(k==='late')s.late++;else s.abs++;
  S.today.push({id:s.id,name:s.name,kind:k,time});const w=wLvl(s);
  lastMsg=k==='late'?`ولي أمر الطالب ${s.name} المحترم، نفيدكم بوصول ابنكم إلى المدرسة الساعة ${time} متأخراً عن بداية اليوم الدراسي. هذا التأخر رقم ${s.late} هذا الشهر. نقدّر حرصكم على حضوره مبكراً. متوسطة عكاظ.`:`ولي أمر الطالب ${s.name} المحترم، نفيدكم بغياب ابنكم اليوم. عدد أيام غيابه هذا الشهر ${s.abs}. نأمل التواصل مع الموجه الطلابي عند وجود عذر. متوسطة عكاظ.`;
  if(w[0]!==before)lastMsg+=`\n\n[تنبيه داخلي: انتقل الطالب إلى المستوى ${w[0]} – ${w[2]}]`;
  $('#gMsg').textContent=lastMsg;$('#gMsg').classList.remove('mut');$('#gId').value='';save();render()});
const copy=(t,b)=>{if(!t)return;navigator.clipboard.writeText(t).then(()=>{b.textContent='تم النسخ ✓';setTimeout(()=>b.textContent=b.dataset.l,1500)}).catch(()=>{b.textContent='النسخ غير متاح هنا'})};
$('#gCopy').dataset.l='نسخ الرسالة';$('#gCopy').addEventListener('click',e=>copy(lastMsg,e.target));

let sel=null,lastRep='';
function athar(){
  if(!$('#aCls').options.length)$('#aCls').innerHTML='<option value="">الكل</option>'+CLS.map(c=>`<option>${c}</option>`).join('');
  const c=$('#aCls').value;const rows=S.st.filter(s=>!c||s.cls===c).sort((a,b)=>risk(b)-risk(a));
  $('#aRows').innerHTML=rows.map(s=>{const v=risk(s),l=rLvl(v);return`<tr${sel===s.id?' style="background:var(--mist)"':''}><td>${esc(s.name)}<br><span class="mut" style="font-size:13px">${s.cls} · ${s.subj}</span></td><td><input type="number" min="0" max="100" value="${s.grade}" data-f="grade" data-id="${s.id}" style="width:5em;min-height:36px" aria-label="درجات ${esc(s.name)}"></td><td><input type="number" min="0" max="100" value="${s.hw}" data-f="hw" data-id="${s.id}" style="width:5em;min-height:36px" aria-label="واجبات ${esc(s.name)}"></td><td>${absRate(s)}%</td><td><div class="risk"><b>${v}</b><i style="--w:${Math.min(100,v)}%;--c:${l[2]}"></i><span class="tag ${l[1]}">${l[0]}</span></div></td><td><button data-sel="${s.id}">الخطة</button></td></tr>`}).join('');
  if(sel)plan(S.st.find(s=>s.id===sel));
}
function plan(s){const v=risk(s),l=rLvl(v),sk=SKILLS[s.subj];
  $('#pTitle').textContent=`الخطة العلاجية: ${s.name}`;
  $('#pBody').classList.remove('mut');
  $('#pBody').textContent=l[0]==='مستقر'?`المستوى مستقر (المؤشر ${v}). يُكتفى بالمتابعة الاعتيادية وأنشطة إثرائية.`:
`المادة: ${s.subj} · المؤشر ${v} (${l[0]})
المهارات المستهدفة: ${sk.join('، ')}
1. حصة علاجية أسبوعية في مجموعة صغيرة (4 أسابيع).
2. واجب متمايز على منصة مدرستي لكل مهارة، مع متابعة الإنجاز (الحالي ${s.hw}%).
3. درس مرئي من منصة عين لمهارة «${sk[0]}».
4. اختبار قصير بعد أسبوعين على Wayground.${s.abs>=3?`\n5. الغياب ${s.abs} أيام: تنسيق مع الموجه الطلابي ضمن مبادرة «حاضر».`:''}
المسؤول: معلم ${s.subj} · المتابعة: وكيل الشؤون التعليمية`;
  lastRep=`ولي أمر الطالب ${s.name} المحترم،
تقرير شهر ابنكم في مادة ${s.subj}:
• المستوى العام: ${s.grade}%${s.grade>=60?' – نقطة قوة نبني عليها':' – يحتاج دعماً'}
• إنجاز الواجبات: ${s.hw}%
• أيام الغياب: ${s.abs}
مهارة نعمل عليها معاً: ${sk[0]}.
نشاط منزلي مقترح: 15 دقيقة يومياً لمراجعة درس «${sk[0]}» على منصة عين.
لحجز لقاء مع المعلم: رابط جدول المواعيد في رسالة المدرسة.
متوسطة عكاظ`;
  $('#rBody').textContent=lastRep;$('#rBody').classList.remove('mut');
}
$('#aCls').addEventListener('change',athar);
$('#aRows').addEventListener('click',e=>{const b=e.target.closest('button[data-sel]');if(!b)return;sel=+b.dataset.sel;athar()});
$('#aRows').addEventListener('change',e=>{const i=e.target.closest('input[data-f]');if(!i)return;const s=S.st.find(x=>x.id==i.dataset.id);s[i.dataset.f]=Math.max(0,Math.min(100,+i.value||0));save();render()});
$('#rCopy').dataset.l='نسخ التقرير';$('#rCopy').addEventListener('click',e=>copy(lastRep,e.target));
$('#reset').addEventListener('click',()=>{S=seed();sel=null;save();render()});

// عند تضمين البوابة في التقرير: تُبلغ الصفحة الأم بارتفاعها ليتمدد الإطار بلا شريط تمرير داخلي
const embedded=window.parent!==window;
const postHeight=()=>{if(embedded)parent.postMessage({type:'proto-height',height:document.body.offsetHeight},'*')};
if(embedded){document.documentElement.classList.add('embedded');new ResizeObserver(postHeight).observe(document.body)}

function render(){now=Date.now();rollDay();dash();fix();gate();athar();postHeight()}

// التنقل بين الأقسام يتم بالشيفرة، ولا يعتمد على تحميل رابط #، فيعمل داخل الإطار وخارجه
const VIEWS=['dashboard','fix','gate','athar'];
let view=VIEWS.includes(location.hash.slice(1))?location.hash.slice(1):'dashboard';
function route(v,focus){
  if(VIEWS.includes(v))view=v;
  document.querySelectorAll('section[data-view]').forEach(s=>s.classList.toggle('on',s.dataset.view===view));
  document.querySelectorAll('nav a').forEach(a=>{if(a.getAttribute('href')==='#'+view)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')});
  if(focus)document.querySelector(`section[data-view="${view}"] h2`).focus({preventScroll:embedded});
  postHeight();
}
$('nav').addEventListener('click',e=>{const a=e.target.closest('a[href^="#"]');if(!a)return;const v=a.getAttribute('href').slice(1);if(!VIEWS.includes(v))return;
  e.preventDefault();
  try{history[embedded?'replaceState':'pushState'](null,'','#'+v)}catch(_){}
  route(v,true)});
addEventListener('popstate',()=>route(location.hash.slice(1)||'dashboard'));
addEventListener('hashchange',()=>route(location.hash.slice(1)));
render();route(view);
}
