import { addDays, validDate } from './dates.js';

// Shared by server-side Google Sheets preview and browser CSV import.
// Two-digit years in the source sheet are explicitly interpreted as 2000–2099.
export function parseSheetDate(value) {
  const text=String(value??'').trim().replace(/\s/g,'').replace(/[./]/g,'-').replace(/-$/,'');
  if(!text) return '';
  const match=text.match(/^(\d{2}|\d{4})-(\d{1,2})-(\d{1,2})$/);
  if(!match) throw new Error('날짜는 YY.M.D 또는 YYYY-MM-DD 형식이어야 합니다.');
  const year=match[1].length===2?`20${match[1]}`:match[1];
  const date=`${year}-${match[2].padStart(2,'0')}-${match[3].padStart(2,'0')}`;
  if(!validDate(date)) throw new Error('존재하지 않는 날짜입니다.');
  return date;
}

// Only the "플레이스 등 진행" block of 현재진행업체NEW is managed. Google's CSV
// export may merge the title into the header row; otherwise the title is its
// own row. The block ends at the next title-only row (e.g. "플레이스 작업만").
export const SHEET_SECTION='플레이스 등 진행';
export const MAX_SHEET_COMPANIES=200;
const sectionTitle=/플레이스\s*등\s*진행/;
const filled=v=>String(v??'').trim()!=='';
const titleOnly=row=>filled(row[0])&&row.slice(1,7).every(v=>!filled(v));
export function placeSectionRows(input) {
  const rows=(Array.isArray(input)?input:[]).map(row=>(Array.isArray(row)?row:[]).slice(0,7).map(v=>String(v??'')));
  if(!rows.length)return rows;
  const header=[...rows[0]];while(header.length<7)header.push('');
  let start=sectionTitle.test(header[0])?1:rows.findIndex((row,i)=>i>0&&titleOnly(row)&&sectionTitle.test(row[0]))+1;
  if(start<=0)start=1;
  if(!filled(header[0]))header[0]=SHEET_SECTION;
  let end=rows.length;
  for(let i=start;i<rows.length;i++){
    const previousBlank=!rows[i-1]?.some(filled);
    if(titleOnly(rows[i])&&!sectionTitle.test(rows[i][0])&&(previousBlank||/진행|작업|별도|종료|SNS|대기/.test(rows[i][0]))){end=i;break;}
  }
  return [header,...rows.slice(start,end)];
}

export function sanitizeSheetRows(input) {
  const rows=placeSectionRows(input);
  const body=rows.slice(1).filter(row=>row.some(filled)).slice(0,MAX_SHEET_COMPANIES);
  const result=[rows[0]||[],...body];
  const notes=(result[0]||[]).map((h,i)=>/특이|비고|메모/.test(h)?i:-1).filter(i=>i>=0);
  for(const row of result.slice(1)) for(const i of notes) row[i]='';
  return result;
}

export function inferSheetMapping(rows) {
  const headers=rows[0]||[];
  const find=pattern=>{const i=headers.findIndex(h=>pattern.test(h));return i<0?'':String(i);};
  return {
    name:find(/업체|상호|회사|플레이스\s*등\s*진행/)||'0',
    category:find(/상품|유형|카테고리|서비스|매체/),
    mainKeyword:find(/키워드/),
    manager:find(/담당/),contact:find(/연락|전화/),startDate:find(/시작|개시/),existingEndDate:find(/종료/)
  };
}

export function companiesFromRows(input,mapping) {
  const rows=sanitizeSheetRows(input);
  if(mapping.name===''||mapping.name===undefined) throw new Error('업체명 열을 선택해 주세요.');
  const indexes=Object.values(mapping).filter(x=>x!=='');
  if(new Set(indexes).size!==indexes.length) throw new Error('하나의 열을 여러 항목에 중복으로 연결할 수 없습니다.');
  for(const i of indexes) {
    if(!/^[0-6]$/.test(String(i)) || /특이|비고|메모/.test(rows[0]?.[Number(i)]||'')) throw new Error('연결할 수 없는 열입니다.');
  }
  return rows.slice(1).map((row,index)=>({row,index})).filter(({row})=>row.some(v=>v.trim())).map(({row,index})=>{
    const c=Object.fromEntries(['name','category','mainKeyword','manager','contact','startDate','existingEndDate'].map(key=>[key,mapping[key]===''||mapping[key]===undefined?'':String(row[Number(mapping[key])]||'').trim()]));
    if(!c.name) throw new Error(`${index+1}번째 업체의 업체명이 없습니다.`);
    try {c.startDate=parseSheetDate(c.startDate);} catch(e) {throw new Error(`${c.name} 시작일: ${e.message}`);}
    return {...c,endDate:c.startDate?addDays(c.startDate,30):'',notes:''};
  });
}
