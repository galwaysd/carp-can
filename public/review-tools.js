const keys=['reset','locate','locationError','more','estimate','google','hours','phone','website','loadingMap','densityLegend','pending','verify','verifyError','near','seedStats','unknownArea','rateLimit'];
const rows={
en:['Reset city','Near me','Location unavailable.','Load more','Estimated experience · not a user review','Open in Google Maps','OSM opening hours','Phone','Website','Loading map…','Restaurants per grid: light → dense','Submitted for review.','Human verification','Verification unavailable. Please retry.','Near','Estimated tags (not votes)','Area near','Too many requests. Try again later.'],
'zh-Hans':['回到全城','我的位置','无法获取位置。','加载更多','体验参考推断 · 非网友评价','在 Google Maps 打开','OSM 营业时间','电话','网站','地图加载中…','每格餐厅数：浅色 → 密集','已提交，等待审核。','人机验证','验证未完成，请重试。','附近','参考标签（非投票）','区域附近','提交过于频繁，请稍后重试。'],
'zh-Hant':['回到全城','我的位置','無法取得位置。','載入更多','體驗參考推斷 · 非網友評價','在 Google Maps 開啟','OSM 營業時間','電話','網站','地圖載入中…','每格餐廳數：淺色 → 密集','已提交，等待審核。','人機驗證','驗證未完成，請重試。','附近','參考標籤（非投票）','區域附近','提交過於頻繁，請稍後重試。'],
ja:['全域に戻る','現在地','位置を取得できません。','もっと表示','推定タグ · 口コミではありません','Google Maps で開く','OSM 営業時間','電話','ウェブサイト','地図を読み込み中…','グリッド内店舗数：薄い → 密集','審査待ちです。','人間確認','認証できません。再試行してください。','周辺','推定タグ（投票ではない）','周辺エリア','送信回数の上限です。'],
ko:['전체 지역','내 위치','위치를 가져올 수 없습니다.','더 보기','추정 태그 · 사용자 리뷰 아님','Google Maps에서 열기','OSM 영업시간','전화','웹사이트','지도 불러오는 중…','격자 내 식당 수: 옅음 → 밀집','검토 대기 중입니다.','사람 인증','인증을 완료하지 못했습니다.','주변','추정 태그(투표 아님)','인근 지역','요청이 너무 많습니다.'],
es:['Restablecer zona','Mi ubicación','Ubicación no disponible.','Ver más','Experiencia estimada · no es una reseña','Abrir en Google Maps','Horario de OSM','Teléfono','Sitio web','Cargando mapa…','Restaurantes por celda: claro → denso','Enviado para revisión.','Verificación humana','No se pudo verificar. Inténtalo otra vez.','Cerca de','Etiquetas estimadas (no votos)','Zona cercana','Demasiadas solicitudes.'],
vi:['Về toàn khu vực','Vị trí của tôi','Không lấy được vị trí.','Xem thêm','Trải nghiệm ước tính · không phải đánh giá','Mở trong Google Maps','Giờ mở cửa OSM','Điện thoại','Trang web','Đang tải bản đồ…','Nhà hàng mỗi ô: nhạt → dày','Đã gửi chờ duyệt.','Xác minh người dùng','Chưa xác minh. Thử lại.','Gần','Nhãn ước tính (không phải bình chọn)','Khu vực gần','Quá nhiều yêu cầu.'],
th:['กลับสู่พื้นที่ทั้งหมด','ตำแหน่งของฉัน','ไม่สามารถระบุตำแหน่งได้','ดูเพิ่มเติม','ป้ายกำกับโดยประมาณ · ไม่ใช่รีวิว','เปิดใน Google Maps','เวลาเปิดจาก OSM','โทรศัพท์','เว็บไซต์','กำลังโหลดแผนที่…','ร้านต่อช่อง: อ่อน → หนาแน่น','ส่งแล้ว รอตรวจสอบ','ยืนยันว่าเป็นมนุษย์','ยืนยันไม่สำเร็จ โปรดลองอีกครั้ง','ใกล้','ป้ายประมาณการ (ไม่ใช่คะแนน)','พื้นที่ใกล้','ส่งคำขอบ่อยเกินไป']
};
export const reviewT=(lang,k)=>(rows[lang]||rows.en)[keys.indexOf(k)]||k;
export const colors={chinese:'#a44e33',japanese:'#486a93',korean:'#865a91',southeast:'#377f69',dessert:'#b37d20',asian:'#666d76'};
export function km(a,b){const rad=Math.PI/180;const x=Math.sin((b[0]-a[0])*rad/2)**2+Math.cos(a[0]*rad)*Math.cos(b[0]*rad)*Math.sin((b[1]-a[1])*rad/2)**2;return 6371*2*Math.asin(Math.min(1,Math.sqrt(x)))}
export function clusterRows(rows,project,grid=52){const bins=new Map();for(const r of rows){const p=project(r);const key=Math.floor(p.x/grid)+','+Math.floor(p.y/grid);if(!bins.has(key))bins.set(key,[]);bins.get(key).push(r)}return [...bins.values()]}
export function densityCells(rows,a){const latStep=1/111.32,lonStep=1/(111.32*Math.cos(a.center[0]*Math.PI/180));const cells=new Map();for(const r of rows){const i=Math.floor((r.lat-a.bbox[0])/latStep),j=Math.floor((r.lon-a.bbox[1])/lonStep),key=i+','+j;if(!cells.has(key)){const lat=a.bbox[0]+i*latStep,lon=a.bbox[1]+j*lonStep;cells.set(key,{bounds:[[lat,lon],[lat+latStep,lon+lonStep]],rows:[]})}cells.get(key).rows.push(r)}return [...cells.values()].sort((a,b)=>b.rows.length-a.rows.length)}

const reviewNotices={
 en:'Submissions are displayed only after review and approval.',
 'zh-Hans':'提交后经审核才会显示。',
 'zh-Hant':'提交後經審核才會顯示。',
 ja:'投稿は審査・承認後に表示されます。',
 ko:'제출한 식당은 검토 및 승인 후 표시됩니다.',
 es:'Los envíos se muestran solo después de su revisión y aprobación.',
 vi:'Thông tin chỉ hiển thị sau khi được xét duyệt.',
 th:'ข้อมูลจะแสดงหลังจากตรวจสอบและอนุมัติแล้ว'
};
export const reviewNotice=lang=>reviewNotices[lang]||reviewNotices.en;
export function densityName(cell){
 const streets=new Map();
 const center=cell.bounds[0].map((x,i)=>(x+cell.bounds[1][i])/2);
 for(const r of cell.rows){
  const street=(r.street||'').trim();
  if(!street)continue;
  const entry=streets.get(street)||{count:0,dist:Infinity};
  entry.count++;entry.dist=Math.min(entry.dist,km(center,[r.lat,r.lon]));streets.set(street,entry);
 }
 const ranked=[...streets.entries()].sort((a,b)=>b[1].count-a[1].count||a[1].dist-b[1].dist||a[0].localeCompare(b[0]));
 if(ranked.length)return ranked[0][0];
 const addressed=cell.rows.find(r=>r.address&&!r.address_approx);
 return addressed?.address||cell.rows[0]?.name||center.map(n=>n.toFixed(3)).join(', ');
}

const retryLabels={en:'Retry','zh-Hans':'重试','zh-Hant':'重試',ja:'再試行',ko:'다시 시도',es:'Reintentar',vi:'Thử lại',th:'ลองอีกครั้ง'};
export const retryLabel=lang=>retryLabels[lang]||retryLabels.en;

const matchWords={
 en:['Match','Community votes','Estimated experience','Ranked by distance','Community evidence first; then address availability'],
 'zh-Hans':['匹配理由','网友投票','体验参考','按距离排序','网友投票优先，其次有地址优先'],
 'zh-Hant':['符合原因','網友投票','體驗參考','按距離排序','網友投票優先，其次有地址優先'],
 ja:['一致理由','ユーザー投票','推定体験','距離順','投票を優先、次に住所あり'],
 ko:['일치 이유','사용자 투표','추정 경험','거리순','투표 우선, 주소 정보 우선'],
 es:['Coincidencia','Votos de la comunidad','Experiencia estimada','Por distancia','Primero votos, luego disponibilidad de dirección'],
 vi:['Lý do phù hợp','Bình chọn cộng đồng','Trải nghiệm ước tính','Theo khoảng cách','Ưu tiên bình chọn, sau đó địa chỉ'],
 th:['เหตุผลที่ตรงกัน','คะแนนชุมชน','ประสบการณ์โดยประมาณ','เรียงตามระยะทาง','ให้คะแนนชุมชนก่อน แล้วจึงข้อมูลที่อยู่']
};
export const matchText=(lang,i)=>(matchWords[lang]||matchWords.en)[i];
const opposite={'安静':'热闹','热闹':'安静','不用等':'要排队','要排队':'不用等'};
// Explicit community evidence overrides conflicting reference estimates.
export function matchEvidence(r,k,votes={}){
 if(!k)return null;
 const positive=Number(votes[k]||0),negative=Number(votes[opposite[k]]||0);
 if(positive>0&&positive>negative)return 'community';
 if(negative>0)return null;
 if(r.seed_tags?.includes(k)&&!r.seed_tags.includes(opposite[k]))return 'seed';
 return null;
}

// A restaurant can remain in the list even if it cannot be plotted.
export function validMapPoint(r,area){
 if(!r||!area||!Array.isArray(area.bbox))return false;
 const {lat,lon}=r,[south,west,north,east]=area.bbox;
 return Number.isFinite(lat)&&Number.isFinite(lon)&&lat!==0&&lon!==0&&lat>=south&&lat<=north&&lon>=west&&lon<=east;
}
