import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {spawn} from 'node:child_process';
import {DatabaseSync} from 'node:sqlite';
import {openStore} from '../server/store.js';
import {sanitizeSheetRows,inferSheetMapping,companiesFromRows,placeSectionRows} from '../server/sheet-data.js';
import {cleanCompany,cleanAmount,changedCompany} from '../server/company-data.js';
import {applySheetRows} from '../server/auto-sheet.js';

// Layout of 현재진행업체NEW as the Sheets API returns it: header without a
// company title, a blank row, the "플레이스 등 진행" title row, then other sections.
const sheet=[
  ['','연락처','시작날짜','종료날짜','마케팅 진행 상품','메인키워드','특이사항','플레이스 진행'],
  [],
  ['플레이스 등 진행'],
  ['아베베제주','','26.11.26','26. 12. 25','플레이스 + 큐레이션4~5','제주 맛집','자동연장'],
  ['창원 에비뉴호텔','','26.12.17','27. 1. 16','스마트블록 상위노출','창원 호텔'],
  ['화육계','','','','플레이스+저인망 90 / 방문자 60'],
  [],[],
  ['플레이스 작업만 (별도)'],
  ['밀곳 양주','','26.7.20','26. 7. 27','플레이스 작업 (일주일씩 진행)'],
  [],
  ['SNS 진행'],
  ['베르데 문래','','26.9.30','26. 12. 10','진행중'],
];

test('only the 플레이스 등 진행 section is read from the full sheet layout',()=>{
  const rows=sanitizeSheetRows(sheet),companies=companiesFromRows(rows,inferSheetMapping(rows));
  assert.deepEqual(companies.map(c=>c.name),['아베베제주','창원 에비뉴호텔','화육계']);
  assert.equal(companies[0].startDate,'2026-11-26');assert.equal(companies[0].endDate,'2026-12-26');
  assert.equal(companies[0].notes,'');assert.equal(companies[2].startDate,'');
  // Google's CSV export can merge the title into the header row.
  const merged=[[' 플레이스 등 진행','연락처','시작날짜','종료날짜','마케팅 진행 상품','메인키워드','특이사항'],...sheet.slice(3)];
  assert.deepEqual(companiesFromRows(sanitizeSheetRows(merged),inferSheetMapping(sanitizeSheetRows(merged))).map(c=>c.name),['아베베제주','창원 에비뉴호텔','화육계']);
  // Applying twice is idempotent.
  assert.deepEqual(placeSectionRows(placeSectionRows(sheet)),placeSectionRows(sheet));
  const db=openStore(':memory:');assert.equal(applySheetRows(db,sheet).added,3);assert.equal(applySheetRows(db,sheet).added,0);db.close();
});

test('marketing amount, waiting state and payment history are validated',()=>{
  assert.equal(cleanAmount('1,650,000원'),1650000);assert.equal(cleanAmount(''),0);assert.equal(cleanAmount(3300000),3300000);
  assert.throws(()=>cleanAmount('165만'));assert.throws(()=>cleanAmount('-1'));assert.throws(()=>cleanAmount('1.5'));
  const c=cleanCompany({name:'업체',startDate:'2026-12-01',amount:'2,200,000',waiting:true,payments:[{id:'a',paidAt:'2026-11-01',amount:'1,000,000',product:'저인망 90',startDate:'2026-11-01',endDate:'2026-12-01'}]});
  assert.equal(c.amount,2200000);assert.equal(c.waiting,true);assert.equal(c.payments[0].amount,1000000);assert.equal(c.endDate,'2026-12-31');
  assert.throws(()=>cleanCompany({name:'업체',payments:[{paidAt:'2026-02-30'}]}));
  assert.throws(()=>cleanCompany({name:'업체',payments:Array.from({length:101},()=>({}))}));
  assert.throws(()=>cleanCompany({name:'업체',payments:[{id:'x'},{id:'x'}]}));
  // Editing the product or amount keeps dates; changing the start resets the end to +30.
  const edited=changedCompany(c,{category:'새 상품',amount:'3,300,000'});assert.equal(edited.endDate,'2026-12-31');assert.equal(edited.payments.length,1);
  assert.equal(changedCompany(c,{startDate:'2027-01-01'}).endDate,'2027-01-31');
});

test('old SQLite databases gain amount, waiting and payment columns without losing data',()=>{
  const dir=mkdtempSync(join(tmpdir(),'flow-marketing-')),path=join(dir,'old.sqlite');
  try{
    let db=openStore(path);db.exec('ALTER TABLE companies DROP COLUMN amount;ALTER TABLE companies DROP COLUMN waiting;ALTER TABLE companies DROP COLUMN payments');
    db.prepare("INSERT INTO companies(id,name,startDate,endDate,notes,createdAt,updatedAt) VALUES('x','기존 업체','2026-12-01','2026-12-31','메모','now','now')").run();db.close();
    db=openStore(path);const row=db.prepare('SELECT * FROM companies').get();
    assert.equal(row.amount,0);assert.equal(row.waiting,0);assert.equal(row.payments,'[]');assert.equal(row.notes,'메모');db.close();
    const raw=new DatabaseSync(path);assert.ok(raw.prepare('PRAGMA table_info(companies)').all().some(c=>c.name==='payments'));raw.close();
  }finally{rmSync(dir,{recursive:true,force:true});}
});

test('HTTP workflow stores amount, waiting and renewal history',async t=>{
  const dir=mkdtempSync(join(tmpdir(),'flow-marketing-http-'));
  const child=spawn(process.execPath,['server/index.js'],{env:{...process.env,WAITINGLIST_AUTO_SHEET:'0',PORT:'3198',DATABASE_PATH:join(dir,'test.sqlite'),APP_PASSWORD:'',NODE_ENV:'test'},stdio:['ignore','pipe','pipe']});
  t.after(()=>{child.kill();rmSync(dir,{recursive:true,force:true,maxRetries:5,retryDelay:50});});
  await new Promise((resolve,reject)=>{child.stdout.on('data',d=>{if(String(d).includes('listening'))resolve();});child.on('exit',c=>reject(new Error(`server exit ${c}`)));setTimeout(()=>reject(new Error('startup timeout')),10000).unref();});
  const request=async(path,method='GET',data)=>{const r=await fetch('http://127.0.0.1:3198/api'+path,{method,headers:{'Content-Type':'application/json'},...(data?{body:JSON.stringify(data)}:{})});return {status:r.status,body:await r.json()};};
  assert.equal((await request('/companies','POST',{name:'연장 업체',startDate:'2026-11-01',category:'저인망 90',amount:'1,100,000'})).status,201);
  let c=(await request('/companies')).body.companies[0];
  assert.equal(c.amount,1100000);assert.equal(c.waiting,false);assert.deepEqual(c.payments,[]);
  assert.equal((await request('/companies/'+c.id,'PUT',{...c,waiting:true})).status,200);
  c=(await request('/companies')).body.companies[0];assert.equal(c.waiting,true);
  const history={id:'r1',paidAt:'2026-12-01',amount:c.amount,product:c.category,startDate:c.startDate,endDate:c.endDate,note:''};
  assert.equal((await request('/companies/'+c.id,'PUT',{...c,waiting:false,payments:[history],startDate:'2026-12-01',endDate:'2026-12-31',endDateEdited:true,category:'저인망 120',amount:1650000})).status,200);
  c=(await request('/companies')).body.companies[0];
  assert.equal(c.waiting,false);assert.equal(c.amount,1650000);assert.equal(c.category,'저인망 120');assert.equal(c.startDate,'2026-12-01');assert.deepEqual(c.payments,[history]);
  assert.equal((await request('/companies/'+c.id,'PUT',{...c,amount:'abc'})).status,400);
});
