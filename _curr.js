// Curriculum: drives the curriculum tab and every weekly checklist. Items are [key, ko, en].
const LINE = [
  ['line1', '쉐이딩을 쌓아서 라이닝하는 기법', 'Lining by building up shading'],
  ['line2', '한 번에 라인을 풀링하는 기법', 'Pulling the line in one pass'],
  ['line3', '얇은 라이너로 동글동글 또는 사선으로 움직여 두꺼운 라인 만들기', 'Building a thick line with a thin liner in small circles or diagonals'],
];
const SHADE = [
  ['shade1', '짧게 쳐서 한 번에 밀도 있게 올리는 쉐이딩', 'Short strokes to lay dense shading in one go'],
  ['shade2', '처음 또는 마무리를 더 깊고 천천히 하는 쉐이딩', 'Going deeper and slower at the start or end'],
  ['shade3', '처음과 마무리를 얕게 해서 쌓아가는 쉐이딩', 'Shallow start and finish, building it up'],
];
const PACK = [
  ['pack1', '쉐이딩을 겹쳐서 하는 패킹', 'Packing by layering shading'],
  ['pack2', '쉐이더나 매그넘 같은 큰 니들로 동글동글 빡세게 하는 패킹', 'Solid packing in small circles with a shader or magnum'],
  ['pack3', '쉐이더나 매그넘 같은 큰 니들로 쉐이딩을 쌓아서 하는 패킹', 'Packing by building shading with a shader or magnum'],
];
const P9_ITEMS = [
  ['booking', '부킹 오픈 페이지 만들기 · 업로드', 'Make and post a booking page'],
  ['clients', '손님 응대 매뉴얼 (DM 상담, 실제 상담)', 'Client handling (DM and in-person consults)'],
  ['pricing', '프라이싱 교육', 'Pricing'],
  ['reels', '릴스 업로드 관련 교육', 'Posting Reels'],
  ['aftercare', '애프터케어 안내 교육', 'Explaining aftercare'],
  ['skintype', '스킨타입별 시술 주의사항', 'Working on different skin types'],
  ['tension', '부위별 텐션 잡는 법', 'Skin tension by body area'],
];
const G = (ko, en, items, req) => [{ ko, en }, items, !!req];
const WEEKS = [
  { n: 1, title: { ko: '이론과 위생, 전체 커리큘럼', en: 'Theory, hygiene and the full curriculum' }, time: { ko: '이론 교육 2시간 · 스타일 피드백과 소통 1시간', en: 'Theory 2 h · style feedback and chat 1 h' },
    groups: [G('교육', 'Teaching', [['curr', '전체 커리큘럼 안내', 'Walk through the full curriculum'], ['theory', '이론 교육 (교재 수업 1~8, PPT)', 'Theory (handbook lessons 1–8, slides)'], ['wrap', '머신 랩핑하는 법', 'Wrapping the machine'], ['bed', '베드 세팅하는 법', 'Setting up the bed'], ['hygiene', '위생 관련 사항', 'Hygiene'], ['fb', '스타일 피드백 (1시간)', 'Style feedback (1 h)']]),
             G('숙제', 'Homework', [['hw-fb', '스타일 피드백 받은 것 수정해 오기', 'Revise your work from the style feedback'], ['hw-flash', '새로운 플래시 그려 오기', 'Draw a new flash']])] },
  { n: 2, title: { ko: '머신 시작 · 라이닝과 쉐이딩', en: 'Starting the machine · lining and shading' }, time: { ko: '스킬 교육 2시간 30분 · 스타일 피드백과 소통 최소 30분', en: 'Skills 2.5 h · style feedback and chat at least 30 min' },
    groups: [G('교육', 'Teaching', [['machine', '머신 시작', 'Starting the machine'], ['basic', '선과 기본 도형 위주 기본기', 'Basics: lines and simple shapes'], ['fb', '스타일 피드백과 소통 (30분 이상)', 'Style feedback and chat (30 min+)']]),
             G('라이닝 3종 (필수)', 'Lining: 3 methods (required)', LINE, true), G('쉐이딩 3종 (필수)', 'Shading: 3 methods (required)', SHADE, true),
             G('숙제', 'Homework', [['hw-practice', '라인 · 쉐이딩 연습 최소 3시간', 'Line and shading practice, at least 3 h'], ['hw-plate', '피드백 반영해서 업로드용 플래시 플레이트 그려 오기', 'Draw a flash sheet to post, using the feedback'], ['hw-insta', '타투 인스타 계정 만들기', 'Create your tattoo Instagram']])] },
  { n: 3, title: { ko: '라이닝 · 쉐이딩 재학습, 패킹', en: 'Lining and shading review · packing' }, time: { ko: '스킬 교육 최소 2시간 · 인스타 세팅과 업로드 30분 · 스타일 피드백 최소 30분', en: 'Skills at least 2 h · Instagram setup 30 min · style feedback at least 30 min' },
    groups: [G('교육', 'Teaching', [['review', '라이닝과 쉐이딩 재학습', 'Review lining and shading'], ['basic', '선과 기본 도형 위주 기본기', 'Basics: lines and simple shapes'], ['insta', '인스타 기본 세팅 · 업로드 봐주기 (30분)', 'Instagram setup and first post review (30 min)'], ['fb', '스타일 피드백 (30분 이상)', 'Style feedback (30 min+)']]),
             G('패킹 3종 (필수)', 'Packing: 3 methods (required)', PACK, true),
             G('숙제', 'Homework', [['hw-practice', '라이닝 · 패킹 · 쉐이딩 연습 (부족한 부분 위주)', 'Practise lining, packing, shading (focus on weak spots)'], ['hw-insta', '인스타 첫 업로드', 'First Instagram post'], ['hw-flash', '새로운 플래시 그려 오기', 'Draw a new flash']])] },
  { n: 4, title: { ko: '스텐실 · 개인 스텐실 연습', en: 'Stencils · practising with your own stencils' }, time: { ko: '스킬 교육 2시간 30분 · 스타일 피드백 30분', en: 'Skills 2.5 h · style feedback 30 min' },
    groups: [G('교육', 'Teaching', [['stencil-line', '스텐실 만드는 법: 선 따는 법', 'Making stencils: tracing lines'], ['stencil-shade', '스텐실 만드는 법: 쉐이딩 영역 구분하는 법', 'Making stencils: marking shading areas'], ['stencil-practice', '개인 스텐실로 연습 시작', 'Start practising with your own stencils'], ['fb', '스타일 피드백 (30분)', 'Style feedback (30 min)']]),
             G('숙제', 'Homework', [['hw-flash', '진행하던 플래시 끝내기', 'Finish the flash in progress'], ['hw-practice', '라이닝 · 쉐이딩 · 패킹 중 부족한 부분 연습', 'Practise your weakest of lining, shading, packing'], ['hw-insta', '인스타 업로드', 'Instagram post']])] },
  { n: 5, title: { ko: '개인 플래시 연습', en: 'Personal flash practice' }, time: { ko: '완벽에 가깝게 진행해요', en: 'Aim for near-perfect' },
    groups: [G('이번 주', 'This week', [['flash', '개인 플래시 연습', 'Personal flash practice'], ['fb', '스타일 피드백 (필수)', 'Style feedback (required)'], ['insta', '인스타 업로드 (필수)', 'Instagram post (required)']])] },
  { n: 6, title: { ko: '개인 플래시 연습', en: 'Personal flash practice' }, time: { ko: '완벽에 가깝게 진행해요', en: 'Aim for near-perfect' },
    groups: [G('이번 주', 'This week', [['flash', '개인 플래시 연습', 'Personal flash practice'], ['fb', '스타일 피드백 (필수)', 'Style feedback (required)'], ['insta', '인스타 업로드 (필수)', 'Instagram post (required)']])] },
  { n: 7, title: { ko: '개인 플래시 · 셀프 타투 준비', en: 'Personal flash · self-tattoo prep' }, time: { ko: '별다른 일 없으면 다음 주에 셀프 타투를 해요', en: 'If all goes well, next week is your self-tattoo' },
    groups: [G('이번 주', 'This week', [['flash', '개인 플래시 연습', 'Personal flash practice'], ['fb', '스타일 피드백 (필수)', 'Style feedback (required)'], ['insta', '인스타 업로드 (필수)', 'Instagram post (required)'], ['self-plan', '셀프 타투 도안 · 사이즈 · 위치를 멘토와 정하기', 'Choose self-tattoo design, size and placement with your mentor']])] },
  { n: 8, title: { ko: '셀프 타투 · 테스트', en: 'Self-tattoo · test' }, time: { ko: '셀프 타투 당일 교육과 테스트', en: 'Teaching and test on self-tattoo day' },
    groups: [G('교육', 'Teaching', [['transfer', '전사할 때 주의사항 · 위생 교육', 'Stencil transfer and hygiene'], ['photo', '타투 사진 찍는 법과 유의사항', 'Photographing tattoos'], ['aftercare', '애프터케어 교육', 'Aftercare'], ['reels', '릴스 제작 (시작, 스텐실 과정, 완성 촬영을 멘토가 도와주기)', 'Make a Reel (mentor helps film start, stencil, finish)'], ['self', '셀프 타투', 'Self-tattoo']]),
             G('테스트', 'Test', [['test-bed', '베드 세팅을 올바르게 할 수 있는가 (위생)', 'Can set up the bed correctly (hygiene)'], ['test-transfer', '전사를 깔끔하게 찍을 수 있는가 (위생, 스킬)', 'Can transfer a stencil cleanly (hygiene, skill)']])] },
];
for (let n = 9; n <= 15; n++) WEEKS.push({ n, phase: true, title: { ko: '추가 교육 · 손님 받기', en: 'Further training · taking clients' }, time: { ko: '9~15주차 동안 아래 필수 교육을 모두 끝내요. 체크는 9~15주차가 같이 써요.', en: 'Finish all of the training below during weeks 9–15. Weeks 9–15 share one checklist.' },
  groups: [G('9~15주차 필수 교육', 'Required in weeks 9–15', P9_ITEMS)] });
