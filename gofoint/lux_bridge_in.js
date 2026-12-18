/* lux-terminal → gofoint LUX 받기 (한 방향, 시험용).
   lux-terminal 저장 자료(localStorage 'lux_terminal_v1')를 "읽기만" 한다. lux_ 자료는 쓰거나 지우지 않는다.
   lux-terminal에서 끝난 외부 출금(회원 출금은 승인된 것, 회사 지갑 출금은 바로 끝난 것) 중
   받는 주소가 gofoint 회원 주소인 건을, gofoint에 외부 입금(kind:'in', from:null)으로 넣는다.
   gofoint 회사 지갑 주소로 온 건은 넣지 않고 표시만 한다. 같은 건은 고유번호(ref)로 한 번만 넣는다.
   같은 브라우저·같은 사이트 주소에서 열어야 읽힌다. gofoint 엔진(Plan)의 공개 함수만 쓴다. */
const GfLuxIn=(()=>{
const LX_KEY='lux_terminal_v1',MEMO='lux-terminal에서 받음';
const pad=n=>String(n).padStart(2,'0'),now=()=>{const d=new Date();return`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`};
/* lux-terminal 자료 읽기. 문제가 있으면 null */
function read(raw){try{if(raw===undefined)raw=localStorage.getItem(LX_KEY);if(!raw)return null;const j=JSON.parse(raw);return j&&j.lux&&Array.isArray(j.lux.tx)?j:null}catch{return null}}
/* 고유번호: lux-terminal 기록 번호·시각·승인 시각·주소·수량을 묶는다 */
const refOf=t=>`lx|${t.id}|${t.at}|${t.done||''}|${String(t.addr).toLowerCase()}|${t.amt}`;
const lxWho=(X,x)=>{if(x===0)return'lux-terminal 회사 지갑';const m=(X.members||[]).find(y=>y.id===x);return m?`lux-terminal ${m.code||''} ${m.name||''}`.trim():'lux-terminal'};
/* 목록. st: ready(넣을 수 있음) | done(이미 넣음) | corp(회사 지갑 주소, 넣지 않음) */
function list(S,X){if(!X)return[];const have=new Set((S.lux?.tx||[]).map(t=>t.ref).filter(Boolean)),out=[];
 for(const t of X.lux.tx){if(!t||t.kind!=='out'||t.st!=='done'||!Plan.isAddr(t.addr)||!Number.isInteger(t.amt)||t.amt<1||t.amt>Plan.MAXLUX)continue;
  const o=Plan.owner(S,t.addr);if(o===null||o===undefined)continue;const ref=refOf(t);
  out.push({ref,at:t.done||t.at,from:lxWho(X,t.from),fromId:t.from,to:o,amt:t.amt,st:have.has(ref)?'done':o===Plan.CORP?'corp':'ready'})}
 return out.sort((a,b)=>a.at<b.at?1:a.at>b.at?-1:0)}
/* 넣을 수 있는 건을 모두 넣는다. 하나라도 문제가 있으면 예외로 끝나고(화면은 run으로 부르므로) 아무것도 바뀌지 않는다 */
function receive(S,X){const r=list(S,X).filter(x=>x.st==='ready');if(!r.length)throw new Error('새로 넣을 LUX가 없습니다.');
 S.lux??={tx:[]};let n=0;
 for(const x of r){if(x.amt>Plan.corpBal(S))throw new Error('회사 지갑 LUX가 부족해 넣지 못했습니다.');
  const a=Plan.get(S,x.to),id=S.lux.tx.reduce((m,t)=>Math.max(m,t.id),0)+1;
  S.lux.tx.push({id,day:Plan.today(),at:now(),kind:'in',from:null,to:x.to,addr:Plan.addr(x.to),amt:x.amt,st:'done',memo:MEMO,ref:x.ref,src:x.from});
  Plan.log(S,`lux-terminal에서 받음: T${String(x.to).padStart(3,'0')} ${a.name}에게 ${x.amt.toLocaleString()} LUX`);n+=x.amt}
 if(!Plan.check(S))throw new Error('자료 검사에 걸려 넣지 않았습니다.');
 return{count:r.length,amt:n}}
return{LX_KEY,MEMO,read,refOf,list,receive}})();
if(typeof module!=='undefined')module.exports=GfLuxIn;
