import React,{useEffect,useState} from 'react';
import {Users,Plus,Trash2,RefreshCw,ShieldCheck,DatabaseBackup} from 'lucide-react';
// Visible only to the workspace owner. The server and Firestore rules enforce the same restriction.
export default function AdminPanel({cloud,api}){
  const [members,setMembers]=useState([]),[email,setEmail]=useState(''),[busy,setBusy]=useState(false),[message,setMessage]=useState(''),[legacy,setLegacy]=useState(null),[confirmLegacy,setConfirmLegacy]=useState(false);
  async function load(){try{setMembers((await api('/members')).members);}catch(e){setMessage(e.message);}}
  useEffect(()=>{void load();api('/legacy/preview').then(setLegacy).catch(()=>{});},[]);
  async function add(e){e.preventDefault();setBusy(true);setMessage('');try{const result=await api('/members',{method:'POST',body:JSON.stringify({email})});setEmail('');await load();setMessage((result.alreadyRegistered?'이미 등록된 계정입니다. ':'로그인 가능한 계정을 등록했습니다. ')+'상대 PC에서 ‘접속 권한 다시 확인’을 누르세요. Google 화면에서 403이 나오면 Google Cloud 테스트 사용자 등록도 필요합니다.');}catch(e){setMessage(e.message);}finally{setBusy(false);}}
  async function remove(value){if(!window.confirm(`${value} 계정의 로그인 권한을 해제할까요?`))return;setBusy(true);try{await api('/members/'+encodeURIComponent(value),{method:'DELETE'});await load();setMessage('접속 권한을 해제했습니다. 해당 계정은 즉시 업체 목록에서 로그아웃됩니다.');}catch(e){setMessage(e.message);}finally{setBusy(false);}}
  async function publishRules(){setBusy(true);try{await window.waitingListDesktop.copyAccessRules(cloud.user.email);setMessage('최신 규칙을 복사했습니다. 열린 Firebase 규칙 입력칸에서 전체 선택 → 붙여넣기 → 게시를 누르세요. 게시 후 마케팅 금액·연장대기·입금 기록·종료일 수정이 모든 PC에 공유됩니다.');}catch(e){setMessage(e.message);}finally{setBusy(false);}}
  async function migrate(){setBusy(true);try{const r=await api('/legacy/import',{method:'POST',body:JSON.stringify({confirm:true})});setConfirmLegacy(false);setMessage(`기존 PC 데이터 공유: 추가 ${r.added}건, 이전 ${r.updated}건, 최신 공유 내용 유지 ${r.skipped}건`);}catch(e){setMessage(e.message);}finally{setBusy(false);}}
  return <div className="settings-grid admin-grid">
    <section className="panel settings-card admin-members"><div className="setting-icon"><Users/></div><h2>로그인 가능한 Google 계정</h2><p>여기에 등록한 Google 계정만 로그인해 업체 목록을 볼 수 있습니다. 등록되지 않은 계정은 Google 인증을 마쳐도 차단됩니다.</p>
      <form className="member-add" onSubmit={add}><label>등록할 Google 이메일<input type="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="team@gmail.com" required disabled={busy||!cloud.online}/></label><button className="btn primary" disabled={busy||!cloud.online}><Plus size={16}/>등록</button></form>
      <div className="member-list">{members.map(m=><div key={m.email}><span><b>{m.email}</b><small>{m.role==='owner'?'관리자':'업체 정보 편집'}</small></span>{m.role!=='owner'&&<button className="icon-button" title={`${m.email} 접속 권한 해제`} onClick={()=>remove(m.email)} disabled={busy||!cloud.online}><Trash2 size={16}/></button>}</div>)}</div>
      <button className="text-button" onClick={load} disabled={busy}><RefreshCw size={14}/>계정 목록 새로고침</button>
    </section>
    <section className="panel settings-card"><div className="setting-icon green"><ShieldCheck/></div><h2>서버 규칙 업데이트</h2><p>이번 버전의 마케팅 금액·연장대기·입금 기록과 종료일 직접 수정을 다른 PC와 공유하려면, 최신 Firebase 규칙을 <b>한 번</b> 게시해야 합니다.</p><ol className="admin-steps"><li>아래 버튼을 누르면 규칙이 복사되고 Firebase 규칙 화면이 열립니다.</li><li>규칙 입력칸에서 전체 선택 → 붙여넣기 → <b>게시</b>를 누릅니다.</li><li>이미 이 버전의 규칙을 게시했다면 다시 할 필요가 없습니다.</li></ol><button className="btn secondary" disabled={busy||!window.waitingListDesktop?.copyAccessRules} onClick={publishRules}>규칙 복사 · Firebase 열기</button><p className="setting-footnote">게시 전에도 업체명·상품·날짜 수정은 계속할 수 있습니다. 금액·대기·입금 기록 저장은 게시 후에 가능합니다.</p></section>
    {legacy?.count>0&&<section className="panel settings-card"><div className="setting-icon"><DatabaseBackup/></div><h2>이 PC의 기존 데이터 공유</h2><p>기존 업체 {legacy.count}개 · 직접 작성한 메모 {legacy.withNotes}개가 있습니다. 원본 PC 데이터는 보존하고, 다른 PC에서 이미 수정한 공유 내용은 덮어쓰지 않습니다.</p><label className="legacy-consent"><input type="checkbox" checked={confirmLegacy} onChange={e=>setConfirmLegacy(e.target.checked)}/>기존 업체 정보와 메모를 이 공유 공간에 복사합니다.</label><button className="btn secondary" disabled={!confirmLegacy||busy||!cloud.online} onClick={migrate}>확인한 기존 데이터 공유하기</button></section>}
    {message&&<p role="status" className="admin-message">{message}</p>}
  </div>;
}
