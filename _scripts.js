const SCRIPTS = [
  ['첫 답장 · 정보 요청', `Hi! Thanks so much for reaching out 😊 To give you a quote, could you send me:
1. Your design idea or reference images
2. Size (in cm) and placement
3. Black or colour
4. Dates that work for you
5. Is this your first tattoo? Any skin conditions or allergies I should know about?`,
   `안녕하세요! 연락 주셔서 감사해요. 견적을 드리려면 아래 내용을 보내주세요.
1. 원하는 도안이나 레퍼런스 사진
2. 크기(cm)와 부위
3. 블랙 또는 컬러
4. 가능한 날짜
5. 첫 타투인지, 피부 질환이나 알레르기가 있는지`],
  ['가격 · 예약금 안내', `Thanks for the details! For this size and placement, the price would be around [$___ – $___]. To lock in your spot, I take a [$___] deposit, which comes off the final price. Deposits are non-refundable but can be moved once with [48] hours' notice.`,
   `알려주셔서 감사해요! 이 크기와 부위면 가격은 [___~___] 정도예요. 예약을 확정하려면 예약금 [___]을 받고, 최종 금액에서 빼드려요. 예약금은 환불되지 않지만 [48]시간 전에 말씀해주시면 한 번 날짜를 옮길 수 있어요.`],
  ['예약 확정', `You're booked in for [day, date] at [time] 🙌 Address: [studio address]. I'll send you a reminder the day before.`,
   `[요일, 날짜] [시간]으로 예약됐어요. 주소는 [샵 주소]예요. 전날 다시 알려드릴게요.`],
  ['전날 리마인드 · 시술 전 안내', `Hi! Just a reminder about your tattoo tomorrow at [time]. Please eat a proper meal beforehand, get a good sleep, avoid alcohol for 24 hours, wear comfy clothes that give easy access to the area, and bring your ID. See you tomorrow!`,
   `내일 [시간] 예약 다시 알려드려요. 시술 전에 식사를 꼭 하시고, 잘 주무시고, 24시간 동안은 술을 피해주세요. 부위가 잘 드러나는 편한 옷을 입고, 신분증을 챙겨 오세요.`],
  ['다른 작가 작업을 그대로 원할 때', `I love that you've found something you like! I can't copy another artist's work, but I'd be happy to draw you an original piece inspired by the parts you love most. Which elements are most important to you?`,
   `마음에 드는 걸 찾으셨네요! 다른 작가의 작업을 그대로 하기는 어렵지만, 가장 좋아하시는 부분을 살려서 새로 그려드릴 수 있어요. 어떤 요소가 제일 중요하세요?`],
  ['스타일이 맞지 않을 때', `Thank you for thinking of me! This one isn't quite my style, and I want you to get the best result. I'd recommend [artist] — their work would suit this perfectly.`,
   `저를 생각해주셔서 감사해요! 이건 제 스타일과 조금 달라서, 더 좋은 결과를 위해 [작가]를 추천드려요. 이 도안에 정말 잘 맞을 거예요.`],
  ['시술 후 · 힐드 사진 요청', `Thank you so much for today! Your aftercare sheet is here: [link]. Message me with a photo if anything worries you. And I'd love a healed photo in about 4–6 weeks 💛`,
   `오늘 감사했어요! 애프터케어 안내는 여기 있어요: [링크]. 걱정되는 게 있으면 사진과 함께 메시지 주세요. 4~6주 뒤에 아문 사진도 보내주시면 정말 좋아요.`],
];
const SCRIPT_TITLES_EN = ['First reply · asking for details', 'Price and deposit', 'Booking confirmed', 'Day-before reminder · prep', 'When they want another artist\'s exact work', 'When it isn\'t your style', 'After the session · asking for a healed photo'];
function renderScripts() {
  document.querySelectorAll('.scripts-box').forEach(box => {
    const lg = (box.closest('[data-lang]') || {}).dataset ? box.closest('[data-lang]').dataset.lang : 'ko';
    const ko = lg === 'ko', C = ko ? ['복사', '복사됨', '선택됨'] : ['Copy', 'Copied', 'Selected'];
    box.textContent = '';
    SCRIPTS.forEach(([title, en, kr], i) => {
      box.append(el('h4', { text: ko ? title : (SCRIPT_TITLES_EN[i] || title), style: 'margin:14px 0 4px;font-size:15px' }));
      for (const [lab, txt] of (ko ? [['English', en], ['한국어', kr]] : [['English', en]])) {
        const b = el('div', { class: 'script' }); const p = el('p', { text: txt });
        const btn = el('button', { class: 'btn copy', type: 'button', text: C[0] });
        btn.addEventListener('click', async () => { try { await navigator.clipboard.writeText(txt); btn.textContent = C[1]; setTimeout(() => btn.textContent = C[0], 1500); } catch (e) { const r = document.createRange(); r.selectNodeContents(p); const s = getSelection(); s.removeAllRanges(); s.addRange(r); btn.textContent = C[2]; } });
        b.append(el('span', { class: 'lab', text: lab }), btn, p); box.append(b);
      }
    });
  });
}
