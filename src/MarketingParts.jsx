import React,{useRef,useState} from 'react';
import {CalendarDays,Check,Pencil,Plus,ReceiptText,Repeat,Trash2,X} from 'lucide-react';
import {addDays,daysLeft} from '../server/dates.js';

export const dateText=d=>d?.replaceAll('-','.')||'—';
export const digits=value=>String(value??'').replace(/[^\d]/g,'').slice(0,12);
export const moneyInput=value=>{const d=digits(value);return d?Number(d).toLocaleString('ko-KR'):'';};
export const won=value=>Number(value)>0?Number(value).toLocaleString('ko-KR')+'원':'—';
export const newPaymentId=()=>(globalThis.crypto?.randomUUID?.()||String(Date.now())+Math.random().toString(36).slice(2)).replace(/[^A-Za-z0-9_-]/g,'').slice(0,80);

// Category of a company in the marketing list. "7일 이하" and "3일 이하" do not
// overlap: 4–7 days left vs. 0–3 days left. Waiting companies sit only in 연장대기.
export function bucketOf(c,today){
  if(c.waiting)return 'waiting';
  const d=daysLeft(c.endDate,today);
  if(d===null)return 'unset';
  if(d<0)return 'ended';
  if(d<=3)return 'd3';
  if(d<=7)return 'd7';
  return 'active';
}
export const bucketLabels={active:'진행 중',d7:'7일 이하',d3:'3일 이하',ended:'종료 지남',waiting:'연장대기',unset:'날짜 미정'};

const stop=e=>e.stopPropagation();

// Click the text to edit in place. Enter saves (Shift+Enter adds a line in the
// product field), Esc cancels, leaving the field saves.
export function InlineEdit({value,display,onSave,multiline=false,money=false,label,disabled}){
  const [editing,setEditing]=useState(false),[draft,setDraft]=useState(''),[busy,setBusy]=useState(false),[error,setError]=useState('');
  const done=useRef(false);
  if(!editing)return <button type="button" className="inline-edit" disabled={disabled} title={`${label} 수정`} aria-label={`${label} 수정`} onClick={e=>{stop(e);done.current=false;setError('');setDraft(money?moneyInput(value):String(value||''));setEditing(true);}}><span>{display}</span><Pencil size={12}/></button>;
  async function commit(){
    if(done.current)return;done.current=true;
    const next=money?digits(draft):draft.trim();
    if(next===(money?digits(value):String(value||'').trim())){setEditing(false);return;}
    setBusy(true);
    try{await onSave(next);setEditing(false);}catch(e){done.current=false;setError(e.message);}finally{setBusy(false);}
  }
  const props={autoFocus:true,value:draft,disabled:busy,'aria-label':label,onClick:stop,onBlur:commit,
    onChange:e=>setDraft(money?moneyInput(e.target.value):e.target.value),
    onKeyDown:e=>{if(e.key==='Escape'){e.preventDefault();done.current=true;setEditing(false);}else if(e.key==='Enter'&&!(multiline&&e.shiftKey)){e.preventDefault();e.currentTarget.blur();}}};
  return <span className="inline-editor" onClick={stop}>{multiline?<textarea rows={3} maxLength={5000} {...props}/>:<input inputMode={money?'numeric':undefined} maxLength={money?16:5000} {...props}/>}{money&&<small>원</small>}{error&&<em role="alert">{error}</em>}</span>;
}

// A date shown as text; clicking it opens the calendar.
export function DateCell({value,onChange,label,className='',disabled}){
  const input=useRef(null),[busy,setBusy]=useState(false);
  function open(e){stop(e);const el=input.current;if(!el)return;try{el.showPicker();}catch{el.focus();el.click();}}
  return <span className={'date-cell '+className} onClick={stop}>
    <button type="button" disabled={disabled||busy} onClick={open} title={`${label} · 클릭하면 달력이 열립니다`}>{dateText(value)}<CalendarDays size={12}/></button>
    <input ref={input} type="date" tabIndex={-1} aria-label={label} value={value||''} disabled={disabled||busy} onChange={async e=>{const next=e.target.value;if(next===(value||''))return;setBusy(true);try{await onChange(next);}finally{setBusy(false);}}}/>
  </span>;
}

function PaymentForm({initial,onSubmit,onCancel,busy}){
  const [p,setP]=useState(initial);
  const set=(key,value)=>setP(prev=>({...prev,[key]:value}));
  return <form className="payment-form" onSubmit={e=>{e.preventDefault();onSubmit({...p,amount:digits(p.amount)});}}>
    <div className="form-grid three"><label>입금일<input type="date" value={p.paidAt} onChange={e=>set('paidAt',e.target.value)}/></label><label>입금 금액<span className="money-input"><input inputMode="numeric" value={moneyInput(p.amount)} onChange={e=>set('amount',e.target.value)} placeholder="0"/><small>원</small></span></label><label>메모<input value={p.note} maxLength={500} onChange={e=>set('note',e.target.value)} placeholder="선택 입력"/></label></div>
    <label>진행 상품<textarea rows={2} value={p.product} maxLength={2000} onChange={e=>set('product',e.target.value)}/></label>
    <div className="form-grid"><label>진행 시작일<input type="date" value={p.startDate} onChange={e=>set('startDate',e.target.value)}/></label><label>진행 종료일<input type="date" value={p.endDate} onChange={e=>set('endDate',e.target.value)}/></label></div>
    <div className="payment-form-actions"><button type="button" className="btn secondary" onClick={onCancel} disabled={busy}>취소</button><button className="btn primary" disabled={busy}><Check size={15}/>{busy?'저장 중…':'기록 저장'}</button></div>
  </form>;
}

// Payment and product history of one company, newest first. Each change is saved immediately.
export function PaymentHistory({company,today,onSave,disabled}){
  const [adding,setAdding]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState('');
  const payments=[...(company.payments||[])].sort((a,b)=>(b.paidAt||b.startDate||'').localeCompare(a.paidAt||a.startDate||''));
  const total=payments.reduce((sum,p)=>sum+(Number(p.amount)||0),0);
  async function save(next,message){setBusy(true);setError('');try{await onSave(next,message);setAdding(false);}catch(e){setError(e.message);}finally{setBusy(false);}}
  return <section className="payment-history">
    <div className="payment-history-top"><div><h3><ReceiptText size={16}/>입금 · 진행 이력 <span>{payments.length}건</span></h3><p>누적 입금 <b>{won(total)}</b> · 기록은 바로 저장됩니다.</p></div>{!adding&&<button type="button" className="btn secondary" disabled={disabled||busy} onClick={()=>setAdding(true)}><Plus size={15}/>입금 기록 추가</button>}</div>
    {adding&&<PaymentForm busy={busy} initial={{paidAt:today,amount:company.amount||'',product:company.category||'',startDate:company.startDate||'',endDate:company.endDate||'',note:''}} onCancel={()=>setAdding(false)} onSubmit={p=>save([...(company.payments||[]),{...p,id:newPaymentId()}],'입금 기록을 추가했습니다.')}/>}
    {payments.length?<div className="payment-list">{payments.map(p=><article key={p.id}><div className="payment-main"><b>{won(p.amount)}</b><span>{p.paidAt?`${dateText(p.paidAt)} 입금`:'입금일 미기록'}</span></div><div className="payment-product">{p.product||'상품 미기록'}</div><div className="payment-meta"><span>{dateText(p.startDate)} → {dateText(p.endDate)}</span>{p.note&&<span>{p.note}</span>}</div><button type="button" className="icon-button" title="이 기록 삭제" aria-label={`${dateText(p.paidAt)} 입금 기록 삭제`} disabled={disabled||busy} onClick={()=>{if(window.confirm('이 입금 기록을 삭제할까요?'))save((company.payments||[]).filter(x=>x.id!==p.id),'입금 기록을 삭제했습니다.');}}><Trash2 size={15}/></button></article>)}</div>:<p className="muted payment-empty">아직 입금 기록이 없습니다. ‘연장 처리’를 하면 이전 진행 내역이 자동으로 보관됩니다.</p>}
    {error&&<div role="alert" className="error-banner">{error}</div>}
  </section>;
}

export function renewalDefaults(c,today){
  const end=c.endDate&&daysLeft(c.endDate,today)>=-7?c.endDate:today;
  return {paidAt:today,amount:moneyInput(c.amount),product:c.category||'',startDate:end,endDate:addDays(end,30),note:''};
}

// 연장 처리: archives the finished cycle if it was never recorded, records the
// new payment, and moves the company to the new period.
export function renewedCompany(c,r){
  const payments=[...(c.payments||[])];
  const recorded=payments.some(p=>p.startDate===(c.startDate||'')&&p.endDate===(c.endDate||''));
  if(!recorded&&(c.startDate||c.amount||c.category))payments.push({id:newPaymentId(),paidAt:'',amount:Number(c.amount)||0,product:c.category||'',startDate:c.startDate||'',endDate:c.endDate||'',note:'연장 전 진행 내역 (자동 보관)'});
  payments.push({id:newPaymentId(),paidAt:r.paidAt,amount:Number(digits(r.amount))||0,product:r.product,startDate:r.startDate,endDate:r.endDate,note:r.note});
  return {...c,category:r.product,amount:digits(r.amount),startDate:r.startDate,endDate:r.endDate,endDateEdited:true,waiting:false,payments:payments.slice(-100)};
}

export function RenewForm({company,today,onSubmit,onCancel,busy,error,offline}){
  const [r,setR]=useState(()=>renewalDefaults(company,today));
  const set=(key,value)=>setR(prev=>({...prev,[key]:value}));
  return <form onSubmit={e=>{e.preventDefault();onSubmit(r);}}><div className="form-body">
    <div className="renew-summary"><b>{company.name}</b><span>현재 {dateText(company.startDate)} → {dateText(company.endDate)} · {won(company.amount)}</span><small>{company.category||'상품 미입력'}</small></div>
    <div className="form-grid"><label>입금일<input type="date" value={r.paidAt} onChange={e=>set('paidAt',e.target.value)}/></label><label>입금 금액 (새 마케팅 금액)<span className="money-input"><input inputMode="numeric" value={moneyInput(r.amount)} onChange={e=>set('amount',e.target.value)} placeholder="0" autoFocus/><small>원</small></span></label></div>
    <label>새 진행 상품<textarea rows={3} value={r.product} maxLength={5000} onChange={e=>set('product',e.target.value)}/></label>
    <div className="form-grid"><label>새 시작일<input type="date" value={r.startDate} required onChange={e=>{const startDate=e.target.value;setR(prev=>({...prev,startDate,endDate:startDate?addDays(startDate,30):''}));}}/><small>기본: 기존 종료일부터 이어서</small></label><label>새 종료일<input type="date" value={r.endDate} required onChange={e=>set('endDate',e.target.value)}/><small>기본: 시작일 +30일 · 직접 수정 가능</small></label></div>
    <label>메모<input value={r.note} maxLength={500} onChange={e=>set('note',e.target.value)} placeholder="선택 입력"/></label>
    <div className="notice-info"><Repeat size={16}/><span>저장하면 지금까지의 진행 내역과 이번 입금이 입금 · 진행 이력에 남고, 연장대기에서 해제됩니다.</span></div>
    {error&&<div role="alert" className="error-banner">{error}</div>}
  </div><div className="modal-footer"><div className="spacer"/><button type="button" className="btn secondary" onClick={onCancel} disabled={busy}><X size={15}/>취소</button><button className="btn primary" disabled={busy||offline||!r.startDate||!r.endDate}>{busy?'저장 중…':<><Check size={16}/>연장 저장</>}</button></div></form>;
}
