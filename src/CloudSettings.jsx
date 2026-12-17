import React from 'react';
import {Cloud} from 'lucide-react';
export default function CloudSettings({cloud,openAdmin}){
  const owner=cloud.user?.role==='owner';
  return <section className="panel settings-card cloud-settings"><div className="setting-icon"><Cloud/></div><h2>Google 계정과 PC 동기화</h2><p>등록된 계정은 같은 업체 정보·일정·금액·입금 기록·메모를 공유합니다.</p><dl><div><dt>로그인 계정</dt><dd>{cloud.user?.email}</dd></div><div><dt>공유 공간</dt><dd>{cloud.workspaceId}</dd></div><div><dt>연결 상태</dt><dd>{cloud.online?'실시간 연결됨':'연결 확인 중 · 수정 대기'}</dd></div><div><dt>내 권한</dt><dd>{owner?'관리자':'업체 정보 편집'}</dd></div></dl><p className="setting-footnote">알림 명단은 공유하며, 읽음 상태는 Google 계정별로 동기화됩니다. 인터넷이 끊기면 재연결될 때까지 수정을 제한합니다.{owner?' 로그인 가능한 Google 계정은 관리자 메뉴에서 등록합니다.':' 로그인 가능한 계정 등록은 관리자만 할 수 있습니다.'}</p>{owner&&openAdmin&&<button className="btn secondary" onClick={openAdmin}>관리자 메뉴 열기</button>}</section>;
}
