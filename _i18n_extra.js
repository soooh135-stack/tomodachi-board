// Strings added for email sign-in, week-linked fees and the materials library.
Object.assign(I18N.ko, {
  notLinkedBody: e => `멘토에게 이 이메일(${e})을 알려주세요. 멘토가 등록하면 여기에 내 수업 일정과 수강료 안내가 보여요.`,
  signInBody: '멘토가 등록해 준 이메일로 로그인해요. 처음이면 "처음이에요"를 눌러 비밀번호를 만들어요.',
  lEmail: '이메일', lPw: '비밀번호 (6자 이상)', signInPw: '로그인', firstTime: '처음이에요 (비밀번호 만들기)', forgotPw: '비밀번호를 잊었어요', or: '또는', signInBtn: '구글 계정으로 로그인',
  needEmail: '이메일을 먼저 적어 주세요.', needPw: '비밀번호를 6자 이상 적어 주세요.', resetSent: e => `${e}로 비밀번호 재설정 메일을 보냈어요. 스팸함도 확인해 주세요.`,
  errWrong: '이메일이나 비밀번호가 맞지 않아요. 처음이면 "처음이에요"를 눌러요.', errExists: '이미 만든 계정이에요. 로그인하거나 "비밀번호를 잊었어요"를 눌러요.', errWeak: '비밀번호를 6자 이상으로 해 주세요.', errOther: m => `로그인하지 못했어요 (${m})`,
  verifyTitle: '메일함을 확인해 주세요', verifyBody: e => `${e}로 인증 메일을 보냈어요. 메일의 링크를 누른 다음 아래 "인증했어요"를 눌러요. 안 보이면 스팸함도 확인해 주세요.`,
  verifyDone: '인증했어요', verifyAgain: '메일 다시 보내기', verifySent: '다시 보냈어요.', verifyNot: '아직 인증이 안 됐어요. 메일의 링크를 눌렀는지 확인해 주세요.',
  accessHelp2: '수강생 이메일을 적으면, 그 수강생은 이 주소로 로그인해서 자기 이름, 수업 일정, 진행 주차, 5 · 9주차 수강료 안내와 자료실만 볼 수 있어요. 연락처, 특이사항, 받은 방법, 커미션, 커리큘럼, 진행 기록은 보이지 않아요.',
  lSEmail: '수강생 이메일 (구글 아니어도 돼요)', lDueWeek: '수업 주차', noWeek: '주차 없음',
  feeAtWeek: n => `${n}주차 수업 때 수강료`, feeBadge: '💰 수강료', feeNotice: '수강료 안내', feePaid: '납부 완료', feeDue: '이날 내요',
  mineSched: '내 수업 일정', mineProg: n => `${n}주차 진행 중`, mineNone: '아직 잡힌 수업이 없어요.',
  matLead: '수업 때 같이 보는 자료예요. 휴대폰에서도 볼 수 있어요.', matBack: '← 자료실',
  mBase: '기본 교재', mgPhoto: '사진 · SNS', mgWork: '시술', mgBiz: '손님 · 비즈니스', mgMentor: '멘토용',
  mPhoto: '타투 사진 잘 찍는 법', mPhotoS: '빛, 각도, 휴대폰 설정', mEdit: '보정 · 피드 · 게시', mEditS: '보정 5가지 직접 해보기', mUpload: '업로드 세팅', mUploadS: '계정, 비율, 캡션',
  mReels: '릴스 만들기', mReelsS: '7~15초 구성과 촬영', mTension: '부위별 텐션', mTensionS: '부위마다 당기는 법', mSkin: '스킨타입별 주의사항', mSkinS: '얇은 · 건조 · 흉터 피부',
  mAftercare: '애프터케어 안내', mAftercareS: '손님에게 보내는 안내문', mDm: 'DM 상담 매뉴얼', mDmS: '답장 스크립트', mConsult: '실제 상담', mConsultS: '상담 흐름과 건강 체크',
  mBooking: '부킹 페이지', mBookingS: '예약 오픈 공지 만들기', mPricing: '프라이싱', mPricingS: '가격을 정하는 법', mLinks: '다른 자료 (멘토)', mLinksS: '파일 위치와 남은 자료',
  filesEmpty: '아직 올린 파일이 없어요.', fileOpen: '열기', fileReady: '열기 ↗', fileLoading: '여는 중…', fileFail: '파일을 열지 못했어요.',
  upTitle: '파일 올리기 (PDF · 이미지, 10MB까지)', upName: '제목', upGo: '올리기', upBusy: '올리는 중…', upDone: '올렸어요.', upTooBig: '10MB보다 작은 파일만 올릴 수 있어요.', upDel: '삭제', upDelAsk: '정말 삭제',
});
Object.assign(I18N.en, {
  notLinkedBody: e => `Send this email (${e}) to your mentor. Once they add it, your class schedule and fee reminders show up here.`,
  signInBody: 'Sign in with the email your mentor registered. First time? Tap "First time" to create a password.',
  lEmail: 'Email', lPw: 'Password (6+ characters)', signInPw: 'Sign in', firstTime: 'First time (create a password)', forgotPw: 'Forgot password', or: 'or', signInBtn: 'Sign in with Google',
  needEmail: 'Enter your email first.', needPw: 'Use a password of 6 or more characters.', resetSent: e => `A password reset email is on its way to ${e}. Check spam too.`,
  errWrong: 'Wrong email or password. First time? Tap "First time".', errExists: 'This account already exists. Sign in, or tap "Forgot password".', errWeak: 'Use a password of 6 or more characters.', errOther: m => `Couldn't sign in (${m})`,
  verifyTitle: 'Check your inbox', verifyBody: e => `We sent a verification email to ${e}. Tap the link in it, then tap "I've verified" below. Check spam if you can't see it.`,
  verifyDone: "I've verified", verifyAgain: 'Send it again', verifySent: 'Sent again.', verifyNot: "Not verified yet. Make sure you tapped the link in the email.",
  accessHelp2: "Add the apprentice's email and they can sign in with it to see only their name, class schedule, current week, the week 5 and 9 fee reminders, and the materials. Contact details, notes, payment method, commission, curriculum and progress notes stay hidden.",
  lSEmail: "Apprentice's email (any provider)", lDueWeek: 'Class week', noWeek: 'No week',
  feeAtWeek: n => `Fee due at your week ${n} class`, feeBadge: '💰 Fee', feeNotice: 'Fee reminders', feePaid: 'Paid', feeDue: 'Due this day',
  mineSched: 'My classes', mineProg: n => `Week ${n} in progress`, mineNone: 'No classes scheduled yet.',
  matLead: 'Materials we use in class. They work on your phone too.', matBack: '← Materials',
  mBase: 'Core textbook', mgPhoto: 'Photos and social', mgWork: 'Tattooing', mgBiz: 'Clients and business', mgMentor: 'Mentors only',
  mPhoto: 'Taking great tattoo photos', mPhotoS: 'Light, angles, phone settings', mEdit: 'Editing, feed and posting', mEditS: 'Try the 5 editing controls', mUpload: 'Upload settings', mUploadS: 'Account, ratios, captions',
  mReels: 'Making Reels', mReelsS: '7–15 s structure and filming', mTension: 'Skin tension by area', mTensionS: 'How to stretch each area', mSkin: 'Different skin types', mSkinS: 'Thin, dry, scarred skin',
  mAftercare: 'Aftercare sheet', mAftercareS: 'What to send clients', mDm: 'DM consult manual', mDmS: 'Reply scripts', mConsult: 'In-person consults', mConsultS: 'Consult flow and health check',
  mBooking: 'Booking page', mBookingS: 'Announcing open books', mPricing: 'Pricing', mPricingS: 'How to set a price', mLinks: 'Other files (mentors)', mLinksS: 'File locations and to-dos',
  filesEmpty: 'No files yet.', fileOpen: 'Open', fileReady: 'Open ↗', fileLoading: 'Opening…', fileFail: "Couldn't open the file.",
  upTitle: 'Upload a file (PDF or image, up to 10MB)', upName: 'Title', upGo: 'Upload', upBusy: 'Uploading…', upDone: 'Uploaded.', upTooBig: 'Files must be under 10MB.', upDel: 'Delete', upDelAsk: 'Really delete',
});
// Redesign (12-class course, dots, notices, fee cards)
Object.assign(I18N.ko, {
  tabHome: '홈', tabStudents: '수강생', tabMoney: '수강료', tabCurr: '커리큘럼', tabMat: '자료실', fAll: '전체', addStudent: '+ 수강생',
  noticeT: '공지', noticeNew: '새 공지', toMuki: 'Muki 수강생 전체', toArthur: 'Arthur 수강생 전체', toAll: '모두', noticeSend: '보내기', noticeMail: '메일 앱으로도 보내기',
  noticeHelp: '보낸 공지는 해당 수강생들이 로그인하면 홈에 바로 보여요. "메일 앱으로도 보내기"는 등록된 이메일을 숨은참조로 넣어 메일 앱을 열어요.', noticeSent: '공지를 보냈어요.', noNotices: '아직 공지가 없어요.',
  otherDays: '다른 요일', arthurStudents: 'Arthur 수강생', classes: '수업 체크', classN: n => `${n}회차`, doneOf: n => `${n} / 12회 완료`, feeDots: '● 1 · 5 · 9회차 수강료',
  weekOf: n => `${n}주차`, notePh: '특이사항 (예: 12/18~1/3 여행으로 밀림)', savedOk: '저장됨', editStudent: '수강생 정보 수정', linkedShort: '본인 보기 연결됨',
  paidTotalK: '납부 금액', commK: '받은 커미션', payHist: '납부 기록', commHist: '커미션 기록', feeAllPaid: '✓ 완납',
  feeNext: (c, d, a) => `다음 납부: ${c}회차 수업 · ${d} 예상 · ${a}`, feeLate: (c, a) => `${c}회차 수강료 ${a} 아직 안 받음`, feeNotePh: '수강료 특이사항',
  lTotal: '총 수강료 ($)', accessHelp3: '이메일을 넣으면 그 수강생은 이 주소로 로그인해서 이름, 진행 주차, 수강료 안내, 공지, 자료실만 볼 수 있어요.', save: '저장', delStudent: '수강생 삭제',
  weekBig: n => `${n}주차`, ofTotal: n => `12회 중 ${n}회 완료`, myInfo: '수업 정보', regular: '정기 수업', feeAtClass: n => `${n}회차 수업 때`, currTitle: '커리큘럼 (멘토용)',
});
Object.assign(I18N.en, {
  tabHome: 'Home', tabStudents: 'Apprentices', tabMoney: 'Fees', tabCurr: 'Curriculum', tabMat: 'Materials', fAll: 'All', addStudent: '+ Apprentice',
  noticeT: 'Notices', noticeNew: 'New notice', toMuki: "All of Muki's", toArthur: "All of Arthur's", toAll: 'Everyone', noticeSend: 'Send', noticeMail: 'Also send by email',
  noticeHelp: 'Notices show on the home screen of those apprentices when they sign in. "Also send by email" opens your mail app with their emails in BCC.', noticeSent: 'Notice sent.', noNotices: 'No notices yet.',
  otherDays: 'Other days', arthurStudents: "Arthur's apprentices", classes: 'Classes', classN: n => `Class ${n}`, doneOf: n => `${n} / 12 done`, feeDots: '● Fees at classes 1 · 5 · 9',
  weekOf: n => `Week ${n}`, notePh: 'Notes (e.g. away 18 Dec – 3 Jan, pushed back)', savedOk: 'Saved', editStudent: 'Edit apprentice', linkedShort: 'access on',
  paidTotalK: 'Paid', commK: 'Commission received', payHist: 'Payments', commHist: 'Commission', feeAllPaid: '✓ Fully paid',
  feeNext: (c, d, a) => `Next: class ${c} · around ${d} · ${a}`, feeLate: (c, a) => `Class ${c} fee ${a} not received yet`, feeNotePh: 'Fee notes',
  lTotal: 'Total fee ($)', accessHelp3: 'Add their email and they can sign in to see only their name, current week, fee reminders, notices and materials.', save: 'Save', delStudent: 'Delete apprentice',
  weekBig: n => `Week ${n}`, ofTotal: n => `${n} of 12 classes done`, myInfo: 'My classes', regular: 'Regular class', feeAtClass: n => `At class ${n}`, currTitle: 'Curriculum (mentors)',
});
Object.assign(I18N.ko, { tapEdit: '눌러서 수정', autoDate: '자동 계산으로', dueDateFor: n => `${n}회차 수강료 납부일`, feeNextSet: (c, d, a) => `다음 납부: ${c}회차 · ${d} · ${a}`, previewBtn: '학생 화면 보기', previewT: n => `${n} 님 화면`, previewHelp: '이 수강생이 로그인하면 보는 화면이에요. 여기에 자료실 탭이 같이 있어요.' });
Object.assign(I18N.en, { tapEdit: 'Tap to edit', autoDate: 'Use auto date', dueDateFor: n => `Payment date for class ${n}`, feeNextSet: (c, d, a) => `Next: class ${c} · ${d} · ${a}`, previewBtn: 'View as apprentice', previewT: n => `${n}'s view`, previewHelp: 'This is what this apprentice sees after signing in, plus the Materials tab.' });
Object.assign(I18N.ko, { tabJourney: '나의 여정', noticeK: '공지', allNotices: '전체 공지 ›', youThere: p => `<b>${p}%</b> 왔어요`, journeyT: n => `<b>${n}의</b><br>타투 여정 ✦`, journeyDisc: '* 배우는 속도와 원하는 스타일에 따라 멘토의 재량으로 스케줄이 조금씩 달라질 수 있어요.', nextShort: '다음 수업', hwT: '이번 주 숙제', hwFor: n => `${n}주차 수업 전까지`, hwNone: '아직 숙제가 없어요.', nextFee: '다음 수강료',
  noticeT2: '공지 · 숙제', noticeNew: '새로 보내기', kNotice: '📢 공지', kHw: '📝 숙제', hwPh: '한 줄에 하나씩 적어요\n예) 진행하던 플래시 끝내기\n라이닝 연습 1시간', hwSent: n => `${n}명에게 숙제를 올렸어요.`, hwCount: n => `${n}개`, hwAdd: '숙제 올리기', hwClear: '숙제 비우기', hwWeek: '몇 주차 수업 전까지', hwLines: '숙제 (한 줄에 하나)' });
Object.assign(I18N.en, { tabJourney: 'Journey', noticeK: 'NOTICE', allNotices: 'All notices ›', youThere: p => `You are <b>${p}%</b> there`, journeyT: n => `<b>${n}'s</b><br>tattoo journey ✦`, journeyDisc: "* Your schedule may shift a little at your mentor's discretion, depending on your learning pace and the style you want.", nextShort: 'Next', hwT: "This week's homework", hwFor: n => `before week ${n}`, hwNone: 'No homework yet.', nextFee: 'Next fee',
  noticeT2: 'Notices · Homework', noticeNew: 'New', kNotice: '📢 Notice', kHw: '📝 Homework', hwPh: 'One per line\ne.g. Finish the flash in progress\nLining practice, 1 hour', hwSent: n => `Homework posted to ${n} apprentices.`, hwCount: n => `${n} items`, hwAdd: 'Add homework', hwClear: 'Clear homework', hwWeek: 'Due before week', hwLines: 'Homework (one per line)' });
Object.assign(I18N.ko, { fileDl: '다운로드', hwPhEn: 'English (같은 순서로, 한 줄에 하나)', hwLinesEn: '영어 (학생이 English로 볼 때)', hwFromCurr: '↓ 커리큘럼 숙제 불러오기', confT: '🔒 TOMODACHI 스튜디오 전용 자료', confB: '이 자료실의 모든 자료는 TOMODACHI 스튜디오가 수강생만을 위해 직접 만든 자료예요. 캡처, 복사, 공유 등 외부 유출을 절대 금지해요.' });
Object.assign(I18N.en, { fileDl: 'Download', hwPhEn: 'English, same order, one per line', hwLinesEn: 'English (shown when the apprentice uses English)', hwFromCurr: '↓ Load homework from the curriculum', confT: '🔒 For TOMODACHI apprentices only', confB: 'Everything here was created by TOMODACHI Studio exclusively for our apprentices. Do not screenshot, copy, share or distribute any of it.' });
