import {randomUUID} from 'node:crypto';
import {validDate,addDays} from './dates.js';

export const MAX_AMOUNT=100000000000;
export const MAX_PAYMENTS=100;

// Amounts are whole Korean won. "1,650,000", "165만" style input is not guessed;
// only digits (with optional commas, spaces or 원) are accepted.
export function cleanAmount(value) {
  if(value===undefined||value===null||value==='')return 0;
  const text=typeof value==='number'?String(value):String(value).replace(/[,\s원]/g,'');
  if(!/^\d{1,12}$/.test(text))throw new Error('마케팅 금액은 숫자(원)로 입력해 주세요.');
  const amount=Number(text);
  if(!Number.isSafeInteger(amount)||amount>MAX_AMOUNT)throw new Error('마케팅 금액을 확인해 주세요.');
  return amount;
}

function cleanPayment(input) {
  if(!input||typeof input!=='object')throw new Error('입금 기록 형식을 확인해 주세요.');
  const text=(key,max)=>{const value=String(input[key]??'').trim();if(value.length>max)throw new Error('입금 기록 내용이 너무 깁니다.');return value;};
  const id=String(input.id||randomUUID());
  if(!/^[A-Za-z0-9_-]{1,80}$/.test(id))throw new Error('입금 기록 형식을 확인해 주세요.');
  const entry={id,paidAt:text('paidAt',10),amount:cleanAmount(input.amount),product:text('product',2000),startDate:text('startDate',10),endDate:text('endDate',10),note:text('note',500)};
  for(const key of ['paidAt','startDate','endDate'])if(entry[key]&&!validDate(entry[key]))throw new Error('입금 기록의 날짜를 확인해 주세요.');
  return entry;
}

export function cleanPayments(value) {
  let list=value;
  if(typeof list==='string'){try{list=list?JSON.parse(list):[];}catch{throw new Error('입금 기록 형식을 확인해 주세요.');}}
  if(list===undefined||list===null)list=[];
  if(!Array.isArray(list))throw new Error('입금 기록 형식을 확인해 주세요.');
  if(list.length>MAX_PAYMENTS)throw new Error(`입금 기록은 업체당 최대 ${MAX_PAYMENTS}건까지 저장할 수 있습니다.`);
  const payments=list.map(cleanPayment);
  if(new Set(payments.map(p=>p.id)).size!==payments.length)throw new Error('입금 기록이 중복되었습니다.');
  return payments;
}

export function cleanCompany(input) {
  const name=String(input.name||'').trim();
  if(!name||name.length>150)throw new Error('업체명은 1~150자로 입력해 주세요.');
  const startDate=String(input.startDate||'').trim();
  if(startDate&&!validDate(startDate))throw new Error('시작일을 확인해 주세요.');
  const fields=Object.fromEntries(['category','mainKeyword','manager','contact','notes','existingEndDate'].map(key=>[key,String(input[key]||'').trim()]));
  if(Object.values(fields).some(value=>value.length>5000))throw new Error('입력값은 5,000자 이내로 작성해 주세요.');
  const endDate=Object.hasOwn(input,'endDate')?String(input.endDate??'').trim():startDate?addDays(startDate,30):'';
  if(endDate&&!validDate(endDate))throw new Error('종료일을 확인해 주세요.');
  const waiting=input.waiting===true||input.waiting===1||input.waiting==='1';
  return {name,startDate,endDate,...fields,amount:cleanAmount(input.amount),waiting,payments:cleanPayments(input.payments)};
}

export function changedCompany(previous,changes){
  const input={...previous,...changes};
  if(Object.hasOwn(changes,'startDate')&&changes.startDate!==previous.startDate&&!changes.endDateEdited&&(!Object.hasOwn(changes,'endDate')||changes.endDate===cleanCompany(previous).endDate))delete input.endDate;
  return cleanCompany(input);
}

// SQLite keeps payments as JSON text and waiting as 0/1.
export function companyRow(row) {
  if(!row)return row;
  let payments=[];try{payments=cleanPayments(row.payments);}catch{payments=[];}
  return {...row,amount:Number(row.amount)||0,waiting:Boolean(row.waiting),payments};
}

export function insertCompany(db,c) {
  const id=randomUUID(),now=new Date().toISOString();
  db.prepare('INSERT INTO companies(id,name,category,mainKeyword,manager,contact,startDate,endDate,notes,existingEndDate,amount,waiting,payments,createdAt,updatedAt) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)').run(id,c.name,c.category,c.mainKeyword,c.manager,c.contact,c.startDate,c.endDate,c.notes,c.existingEndDate,c.amount||0,c.waiting?1:0,JSON.stringify(c.payments||[]),now,now);
  return id;
}
