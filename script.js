"use strict";
const $=s=>document.querySelector(s), page=document.body.dataset.page;
const out=h=>{$("#out").innerHTML=h}, bad=m=>out(`<p class="err">⚠ ${m}</p>`);
/* ---------- input helpers ---------- */
const inp=$("#formula");
if(inp){
  const norm=s=>s.replace(/<->/g,"↔").replace(/->/g,"→").replace(/~|!/g,"¬").replace(/&/g,"∧").replace(/\|/g,"∨").replace(/'/g,"′");
  const upd=()=>{inp.value=norm(inp.value).slice(0,20);$("#cnt").textContent=inp.value.length};
  inp.addEventListener("input",upd);
  document.querySelectorAll("[data-ins]").forEach(b=>b.onclick=()=>{
    const s=inp.selectionStart??inp.value.length,e=inp.selectionEnd??s,v=b.dataset.ins;
    if(inp.value.length-(e-s)+v.length>20)return;
    inp.value=inp.value.slice(0,s)+v+inp.value.slice(e);inp.focus();inp.setSelectionRange(s+v.length,s+v.length);upd()});
  $("#back").onclick=()=>{const s=inp.selectionStart;if(s>0){inp.value=inp.value.slice(0,s-1)+inp.value.slice(inp.selectionEnd);inp.setSelectionRange(s-1,s-1)}inp.focus();upd()};
  $("#clear").onclick=()=>{inp.value="";out("");upd();inp.focus()};
  const run=()=>{try{({tt,fol,venn,kripke})[page]()}catch(e){bad(e.message)}};
  $("#go").onclick=run;inp.addEventListener("keydown",e=>{if(e.key==="Enter")run()});
}
/* ---------- parser (propositional, first-order, modal) ---------- */
function parse(s){
  s=s.replace(/\s+/g,"");if(!s)throw new Error("Please write a formula.");
  let i=0;const eat=c=>s[i]===c?(i++,true):false,err=m=>{throw new Error(m)};
  const iff=()=>{let l=imp();while(eat("↔"))l={t:"bin",op:"↔",l,r:imp()};return l};
  const imp=()=>{const l=or();return eat("→")?{t:"bin",op:"→",l,r:imp()}:l};
  const or=()=>{let l=and();while(eat("∨"))l={t:"bin",op:"∨",l,r:and()};return l};
  const and=()=>{let l=un();while(eat("∧"))l={t:"bin",op:"∧",l,r:un()};return l};
  function un(){const c=s[i];
    if(c==="¬"){i++;return{t:"not",a:un()}}
    if(c==="□"||c==="◇"){i++;return{t:c==="□"?"box":"dia",a:un()}}
    if(c==="∀"||c==="∃"){i++;const v=s[i++];if(!/[a-z]/.test(v||""))err("A quantifier must be followed by a variable, e.g. ∀x");return{t:"q",q:c,v,f:un()}}
    if(c==="("){i++;const f=iff();if(!eat(")"))err('Missing ")"');return f}
    if(/[A-Za-z]/.test(c||"")){i++;const a=[];
      if(s[i]==="("&&/[A-Z]/.test(c)){i++;do{const v=s[i++];if(!/[a-z]/.test(v||""))err("Arguments must be lowercase variables");a.push(v)}while(eat(","));if(!eat(")"))err('Missing ")"')}
      return{t:"atom",n:c,a}}
    err(c?`Unexpected symbol "${c}"`:"The formula ends unexpectedly")}
  const f=iff();if(i<s.length)err(/[(A-Za-z¬□◇∀∃]/.test(s[i])?`A connective (∧ ∨ → ↔) is missing before "${s[i]}" (position ${i+1}). Check your parentheses.`:`Unexpected symbol "${s[i]}"`);return f}
function T(f){switch(f.t){case"atom":return f.n+(f.a.length?"("+f.a.join(",")+")":"");case"not":return"¬"+T(f.a);case"box":return"□"+T(f.a);case"dia":return"◇"+T(f.a);case"bin":return"("+T(f.l)+" "+f.op+" "+T(f.r)+")";case"q":return f.q+f.v+T(f.f)}}
const show=f=>{const s=T(f);return f.t==="bin"?s.slice(1,-1):s};
const kids=f=>f.t==="bin"?[f.l,f.r]:["not","box","dia"].includes(f.t)?[f.a]:f.t==="q"?[f.f]:[];
function subs(f,o=[]){kids(f).forEach(k=>subs(k,o));if(!o.some(x=>T(x)===T(f)))o.push(f);return o}
const atoms=f=>[...new Set(subs(f).filter(x=>x.t==="atom").map(x=>x.n))].sort();
const bin=(op,a,b)=>op==="∧"?a&&b:op==="∨"?a||b:op==="→"?!a||b:a===b;
/* ---------- verdict box ---------- */
const concl=(t,x)=>`<div class="concl"><b>Conclusion:</b> ${t}${x?"<br>"+x:""}</div>`;
/* ---------- 1. Truth tables ---------- */
function tt(){
  const f=parse(inp.value),at=atoms(f);if(at.length>10)throw new Error("Too many different letters (max. 10).");
  let cols=subs(f).filter(x=>x.t!=="atom");if(!cols.length)cols=[f];
  const ev=(g,e)=>g.t==="atom"?e[g.n]:g.t==="not"?!ev(g.a,e):bin(g.op,ev(g.l,e),ev(g.r,e));
  let h='<table class="tt"><tr>'+at.map(a=>`<th>${a}</th>`).join("")+cols.map((c,i)=>`<th${i===cols.length-1?' class="fin"':""}>${show(c)}</th>`).join("")+"</tr>",ones=0,n=1<<at.length;
  for(let r=0;r<n;r++){const e={};at.forEach((a,i)=>e[a]=!!((r>>(at.length-1-i))&1^1));
    h+="<tr>"+at.map(a=>`<td>${+e[a]}</td>`).join("")+cols.map((c,i)=>{const v=+ev(c,e);if(i===cols.length-1)ones+=v;return`<td${i===cols.length-1?' class="fin"':""}>${v}</td>`}).join("")+"</tr>"}
  h+="</table>";
  const k=ones===n?"a <b>tautology</b> (true in every row): it is valid and satisfiable.":ones===0?"a <b>contradiction</b> (false in every row): it is unsatisfiable.":"<b>contingent</b>: it is true in some rows (satisfiable) and false in others (falsifiable).";
  out(h+concl(`${show(f)} is ${k}`,`True in ${ones} of ${n} rows.`))}
/* ---------- 2. Tableaux (first-order) ---------- */
const N=f=>({t:"not",a:f}),AND=(a,b)=>({t:"bin",op:"∧",l:a,r:b});
function subst(f,v,c){switch(f.t){case"atom":return{...f,a:f.a.map(x=>x===v?c:x)};case"not":return N(subst(f.a,v,c));case"bin":return{...f,l:subst(f.l,v,c),r:subst(f.r,v,c)};case"q":return f.v===v?f:{...f,f:subst(f.f,v,c)}}return f}
const isLit=f=>f.t==="atom"||(f.t==="not"&&f.a.t==="atom");
function rule(f){
  if(isLit(f))return null;
  if(f.t==="not"){const g=f.a;
    if(g.t==="not")return{k:"a",n:"¬¬",o:[g.a]};
    if(g.t==="bin"){const{l,r}=g;
      if(g.op==="∧")return{k:"b",n:"¬∧",o:[N(l),N(r)]};
      if(g.op==="∨")return{k:"a",n:"¬∨",o:[N(l),N(r)]};
      if(g.op==="→")return{k:"a",n:"¬→",o:[l,N(r)]};
      return{k:"b",n:"¬↔",o:[AND(l,N(r)),AND(N(l),r)]}}
    if(g.t==="q")return{k:"a",n:"¬"+g.q,o:[{t:"q",q:g.q==="∀"?"∃":"∀",v:g.v,f:N(g.f)}]}}
  if(f.t==="bin"){const{l,r}=f;
    if(f.op==="∧")return{k:"a",n:"∧",o:[l,r]};
    if(f.op==="∨")return{k:"b",n:"∨",o:[l,r]};
    if(f.op==="→")return{k:"b",n:"→",o:[N(l),r]};
    return{k:"b",n:"↔",o:[AND(l,r),AND(N(l),N(r))]}}
  if(f.t==="q")return{k:f.q==="∃"?"d":"g",f}
  return null}
const mk=f=>({f,done:false,used:[]});
const li=(n,f,o)=>`<li><b>${n}</b>: ${show(f)} ⟹ ${o.map(show).join(" , ")}</li>`;
function branch(b,c){let h="<ol>";
  for(;;){
    const L=new Set(b.fs.map(x=>x.f).filter(isLit).map(T));
    for(const s of L)if(L.has("¬"+s))return{c:true,h:h+`</ol><p class="close">✖ Branch closes: ${s} and ¬${s} appear together.</p>`};
    if(++c.n>c.max)return{c:null,h:h+"</ol><p>Step limit reached: the tableau may be infinite.</p>"};
    let pick=null,best=9;
    for(const x of b.fs){if(x.done)continue;const r=rule(x.f);if(!r){x.done=true;continue}
      if(r.k==="g"&&b.consts.length&&b.consts.every(k=>x.used.includes(k)))continue;
      const p=r.k==="a"||r.k==="d"?0:r.k==="b"?1:2;if(p<best){best=p;pick=[x,r]}}
    if(!pick)return{c:false,h:h+'</ol><p class="open">○ Branch stays open: no rule can be applied, so it describes a countermodel.</p>'};
    const[x,r]=pick;
    if(r.k==="a"){x.done=true;b.fs.push(...r.o.map(mk));h+=li(r.n,x.f,r.o)}
    else if(r.k==="d"){x.done=true;const k="a"+(++c.k);b.consts.push(k);const o=[subst(r.f.f,r.f.v,k)];b.fs.push(mk(o[0]));h+=li(`∃ (new constant ${k})`,x.f,o)}
    else if(r.k==="g"){if(!b.consts.length)b.consts.push("a"+(++c.k));const o=[];
      for(const k of b.consts)if(!x.used.includes(k)){x.used.push(k);o.push(subst(r.f.f,r.f.v,k))}
      b.fs.push(...o.map(mk));h+=li("∀ (instantiate with known constants)",x.f,o)}
    else{x.done=true;h+=`<li><b>${r.n}</b>: ${show(x.f)} splits the branch</li></ol><div class="branches">`;
      const rs=r.o.map((o,j)=>{const nb={fs:b.fs.map(y=>({...y,used:[...y.used]})),consts:[...b.consts]};nb.fs.push(mk(o));return{...branch(nb,c),lab:`Branch ${j+1}: ${show(o)}`}});
      return{c:rs.some(q=>q.c===false)?false:rs.every(q=>q.c===true)?true:null,h:h+rs.map(q=>`<div class="branch"><h4>${q.lab}</h4>${q.h}</div>`).join("")+"</div>"}}}}
const tableau=f=>{const c={n:0,k:0,max:70};return branch({fs:[mk(f)],consts:[]},c)};
function fol(){
  const f=parse(inp.value),t1=tableau(N(f)),t2=tableau(f);
  let v;
  if(t1.c===true)v=`${show(f)} is <b>logically valid</b> (a tautology of first-order logic): its negation closes every branch. It is also satisfiable.`;
  else if(t2.c===true)v=`${show(f)} is a <b>contradiction</b> (unsatisfiable): the tableau of the formula itself closes.`;
  else if(t1.c===false&&t2.c===false)v=`${show(f)} is <b>contingent</b>: it is satisfiable (open tableau for the formula) and falsifiable (open tableau for its negation), so it is not valid.`;
  else if(t1.c===false)v=`${show(f)} is <b>not valid</b>: the negation has an open branch (a countermodel).`;
  else v=`<b>Undetermined</b> within the step limit (first-order logic is only semi-decidable).`;
  out(`<h3>Step 1 – Tableau for the negation ¬(${show(f)})</h3><p>If every branch closes, the formula is valid.</p>${t1.h}<details><summary>Step 2 – Tableau for the formula itself (tests satisfiability)</summary>${t2.h}</details>`+concl(v))}
/* ---------- 3. Venn diagrams (class logic) ---------- */
function venn(){
  const src=inp.value.replace(/\s+/g,"");if(!src)throw new Error("Please write an expression.");
  const vars=[...new Set(src.match(/[A-Z]/g)||[])].sort();if(!vars.length||vars.length>3)throw new Error("Use between 1 and 3 sets (capital letters A, B, C).");
  const n=vars.length,M=1<<n,all=[...Array(M).keys()];
  const sym=src.match(/[⊆=∈]/g)||[];if(sym.length>1)throw new Error("Use only one of ⊆, = or ∈.");
  const term=s=>{let i=0;
    const un=()=>{let r;if(s[i]==="("){i++;r=ex();if(s[i++]!==")")throw new Error('Missing ")"')}
      else if(s[i]==="∅"){i++;r=new Set}
      else if(/[A-Z]/.test(s[i]||"")){const b=1<<vars.indexOf(s[i++]);r=new Set(all.filter(m=>m&b))}
      else throw new Error(s[i]?`Unexpected symbol "${s[i]}"`:"Incomplete expression");
      while(s[i]==="′"){i++;r=new Set(all.filter(m=>!r.has(m)))}return r};
    const it=()=>{let r=un();while(s[i]==="∩"){i++;const q=un();r=new Set([...r].filter(m=>q.has(m)))}return r};
    const ex=()=>{let r=it();while(s[i]==="∪"||s[i]==="∖"){const o=s[i++],q=it();r=o==="∪"?new Set([...r,...q]):new Set([...r].filter(m=>!q.has(m)))}return r};
    const r=ex();if(i<s.length)throw new Error(`Unexpected symbol "${s[i]}"`);return r};
  const name=m=>m===0?"outside all sets":vars.map((v,i)=>m&(1<<i)?v:v+"′").join("∩");
  const list=S=>[...S].map(name).join("; ")||"none";
  let blue=new Set,red=new Set,dot=null,v,info="";
  if(sym[0]==="∈"){const[e,t]=src.split("∈");if(!/^[a-z]$/.test(e))throw new Error("Write a lowercase element, e.g. x ∈ A∩B");
    const S=term(t);blue=S;dot=[...S][0]??null;
    v=S.size===0?`${e} ∈ ${t} is a <b>contradiction</b>: the class is empty.`:S.size===M?`${e} ∈ ${t} is a <b>tautology</b>: the class is the whole universe.`:`${e} ∈ ${t} is <b>contingent</b> (satisfiable): it is true when ${e} lies in ${list(S)}.`;
    info=dot===null?"":`The dot marks one possible position of ${e}.`}
  else if(sym[0]){const[a,b]=src.split(sym[0]),A=term(a),B=term(b);
    if(sym[0]==="⊆"){blue=A;red=new Set([...A].filter(m=>!B.has(m)));
      v=red.size?`${a} ⊆ ${b} is <b>contingent</b> (satisfiable, not valid): it holds only if the regions ${list(red)} are empty.`:`${a} ⊆ ${b} is <b>valid</b> (a tautology of class logic): it holds for every choice of sets.`}
    else{blue=new Set([...A].filter(m=>B.has(m)));red=new Set(all.filter(m=>A.has(m)!==B.has(m)));
      v=red.size?`${a} = ${b} is <b>contingent</b> (satisfiable, not valid): it holds only if the regions ${list(red)} are empty.`:`${a} = ${b} is <b>valid</b> (an identity of class logic): both sides denote exactly the same regions.`}
    info=`Blue: ${sym[0]==="⊆"?"left-hand class":"regions shared by both sides"}. Red: regions that would have to be empty.`}
  else{blue=term(src);v=blue.size===0?`The class ${src} is <b>empty</b> (the empty set for any sets).`:blue.size===M?`The class ${src} is the <b>universe</b>.`:`The class ${src} covers: ${list(blue)}.`}
  out(`<canvas id="cv" width="380" height="320"></canvas><p>${info}</p>`+concl(v));
  const cv=$("#cv"),g=cv.getContext("2d"),C=n===1?[[190,160]]:n===2?[[145,160],[235,160]]:[[150,125],[230,125],[190,200]],R=n===3?85:95;
  const id=g.createImageData(380,320),pts={};
  for(let y=0;y<320;y++)for(let x=0;x<380;x++){let m=0;C.forEach(([cx,cy],i)=>{if((x-cx)**2+(y-cy)**2<R*R)m|=1<<i});
    const o=(y*380+x)*4;let c=null;if(red.has(m)&&m)c=[220,50,50];else if(blue.has(m))c=[70,110,220];
    if(c){id.data.set([...c,m?150:90],o)}(pts[m]=pts[m]||[]).push([x,y])}
  g.fillStyle="#fff";g.fillRect(0,0,380,320);g.putImageData(id,0,0);
  g.strokeStyle="#111";g.lineWidth=2;g.font="bold 20px Times New Roman";g.fillStyle="#111";
  g.strokeRect(1,1,378,318);C.forEach(([cx,cy],i)=>{g.beginPath();g.arc(cx,cy,R,0,7);g.stroke();g.fillText(vars[i],cx+(i===1?R-14:i===0?-R+2:0),cy+(i===2?R+16:-R+8))});
  if(dot!==null&&pts[dot]){const P=pts[dot],mx=P.reduce((s,p)=>s+p[0],0)/P.length,my=P.reduce((s,p)=>s+p[1],0)/P.length,q=P.reduce((a,p)=>(p[0]-mx)**2+(p[1]-my)**2<a.d?{p,d:(p[0]-mx)**2+(p[1]-my)**2}:a,{d:1e9}).p;
    g.beginPath();g.arc(q[0],q[1],6,0,7);g.fill()}}
/* ---------- 4. Kripke models (modal logic) ---------- */
function kripke(){
  const f=parse(inp.value),W=$("#worlds").value.split(",").map(s=>s.trim()).filter(Boolean);
  if(!W.length||W.length>8)throw new Error("Define between 1 and 8 worlds, separated by commas.");
  const R={};W.forEach(w=>R[w]=[]);
  $("#rel").value.split(",").map(s=>s.trim()).filter(Boolean).forEach(p=>{const[a,b]=p.split(">").map(s=>s.trim());if(!W.includes(a)||!W.includes(b))throw new Error(`Bad pair "${p}": use known worlds, e.g. w1>w2`);R[a].push(b)});
  const V={};$("#val").value.split(";").map(s=>s.trim()).filter(Boolean).forEach(p=>{const[a,b]=p.split(":");V[a.trim()]=(b||"").split(",").map(s=>s.trim()).filter(Boolean)});
  const ev=(g,w)=>{switch(g.t){case"atom":return(V[g.n]||[]).includes(w);case"not":return!ev(g.a,w);case"box":return R[w].every(u=>ev(g.a,u));case"dia":return R[w].some(u=>ev(g.a,u));case"bin":return bin(g.op,ev(g.l,w),ev(g.r,w))}throw new Error("Quantifiers are not allowed in modal logic.")};
  const S=subs(f);let h='<h3>Step-by-step evaluation (1 = true, 0 = false)</h3><table class="tt"><tr><th>Subformula</th>'+W.map(w=>`<th>${w}</th>`).join("")+"</tr>";
  S.forEach((g,i)=>{h+=`<tr><td${i===S.length-1?' class="fin"':""}>${show(g)}</td>`+W.map(w=>`<td${i===S.length-1?' class="fin"':""}>${+ev(g,w)}</td>`).join("")+"</tr>"});h+="</table>";
  const tv=W.map(w=>ev(f,w)),k=tv.filter(Boolean).length;
  const refl=W.every(w=>R[w].includes(w)),ser=W.every(w=>R[w].length),sym=W.every(a=>R[a].every(b=>R[b].includes(a))),tr=W.every(a=>R[a].every(b=>R[b].every(c=>R[a].includes(c))));
  const yn=b=>b?"yes":"no";
  const v=k===W.length?`${show(f)} is <b>true at every world</b>: valid in this model (and therefore satisfiable).`:k===0?`${show(f)} is <b>false at every world</b>: unsatisfiable in this model.`:`${show(f)} is <b>contingent</b> in this model: true at ${W.filter((w,i)=>tv[i]).join(", ")}; false at ${W.filter((w,i)=>!tv[i]).join(", ")}.`;
  out(`<svg id="kg" viewBox="0 0 440 340" width="440"></svg>`+h+concl(v,`Frame properties — reflexive: ${yn(refl)}; serial: ${yn(ser)}; symmetric: ${yn(sym)}; transitive: ${yn(tr)}. (This verdict is relative to the model above, not to all Kripke models.)`));
  const P={};W.forEach((w,i)=>{const a=2*Math.PI*i/W.length-Math.PI/2;P[w]=[220+(W.length>1?120:0)*Math.cos(a),175+(W.length>1?115:0)*Math.sin(a),Math.cos(a),Math.sin(a)]});
  let s='<defs><marker id="ar" markerWidth="9" markerHeight="9" refX="8" refY="4" orient="auto"><path d="M0,0 L8,4 L0,8 z" fill="#111"/></marker></defs>';
  W.forEach(a=>R[a].forEach(b=>{const[x1,y1,ux,uy]=P[a],[x2,y2]=P[b];
    if(a===b){const cx=x1+ux*36,cy=y1+uy*36;s+=`<circle cx="${cx}" cy="${cy}" r="13" fill="none" stroke="#111" stroke-width="1.5"/>`;return}
    const dx=x2-x1,dy=y2-y1,L=Math.hypot(dx,dy),nx=-dy/L,ny=dx/L,sx=x1+dx/L*26+nx*8,sy=y1+dy/L*26+ny*8,ex=x2-dx/L*28+nx*8,ey=y2-dy/L*28+ny*8;
    s+=`<path d="M${sx},${sy} Q${(x1+x2)/2+nx*26},${(y1+y2)/2+ny*26} ${ex},${ey}" fill="none" stroke="#111" stroke-width="1.5" marker-end="url(#ar)"/>`}));
  W.forEach((w,i)=>{const[x,y]=P[w];s+=`<circle cx="${x}" cy="${y}" r="24" fill="${tv[i]?"#cfe8cf":"#f1c9c9"}" stroke="#111" stroke-width="2"/><text x="${x}" y="${y+5}" text-anchor="middle" font-family="Times New Roman" font-size="16" font-weight="bold">${w}</text><text x="${x}" y="${y+40}" text-anchor="middle" font-size="13" font-family="Times New Roman">${(Object.keys(V).filter(a=>V[a].includes(w)).join(", "))||"∅"}</text>`});
  $("#kg").innerHTML=s+`<text x="8" y="330" font-size="12" font-family="Times New Roman">Green: formula true · Red: false · Letters under each world: true atoms · Loop: reflexive</text>`}
