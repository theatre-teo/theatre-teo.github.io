/**
 * 극단 터 교육 프로그램 신청 설문지 만들기 (Google Apps Script)
 *
 * 쓰는 법
 * 1. https://script.google.com 에서 [새 프로젝트]를 누릅니다.
 * 2. 기본 코드를 모두 지우고 이 파일 내용을 붙여 넣은 뒤 저장합니다.
 * 3. 위쪽 함수 목록에서 createForms 를 고르고 [실행]을 누릅니다.
 *    처음 한 번은 Google 권한 허용 창이 뜹니다(내 설문지·시트를 만들 권한).
 * 4. 실행이 끝나면 [실행 로그]에 나온 내용을 통째로 복사해 Claude에게 보내 주세요.
 *    (설문지 주소와 홈페이지 연결에 필요한 번호가 들어 있습니다.)
 * 5. 만들어진 두 설문지 각각에서 [설정 > 응답 > 응답자에게 사본 보내기]를 '항상'으로 켜 주세요.
 */

var CONTACT = '문의: 010-9247-5147 · 010-2690-9219 / landtravel@hanmail.net';

// 홈페이지 신청서(js/apply.js)와 글자가 똑같아야 하는 선택지들
var C = {
  grade: ['5학년', '6학년', '5~6학년 혼합'],
  mode: [
    '기본형 (학급별 6차시 수업): 학급별 40분 수업으로 모둠별 쇼케이스 및 디롤링까지 진행',
    '연계형 (학급별 6차시 + 특별 공연일 성과공유회): 학급별 6차시 마무리 이후 별도 지정일에 학년 전체가 모여 전문 예술인(극단 터, 미술, 음악·작곡, 판소리 등)의 시연 공연과 관객과의 대화를 함께 진행 (약 60~90분 내외, 학교 일정에 맞춰 조정 가능)'
  ],
  av: ['예, 교실 내 화면 및 스피커 사용 가능합니다.', '별도 준비 또는 지원이 필요합니다.'],
  art: ['예, 환기 및 건조 보관이 가능한 교실/미술실이 있습니다.', '확인 후 별도 협의가 필요합니다.'],
  hall: ['학교 체육관 사용 가능', '소강당(강당) 사용 가능', '기본형(학급별 6차시)만 신청함'],
  photo: ['학교 자체 촬영 동의서 사전 배부 및 확인 가능', '촬영 없이 수업만 진행 희망'],
  type: ['학교', '회사·기관', '동호회·모임', '장애인 단체·기관(지적·발달장애 등)', '기타']
};

function createForms() {
  var ss = SpreadsheetApp.create('극단 터 교육 프로그램 신청 응답');
  var out = {
    sheet: ss.getUrl(),
    sumbi: buildSumbi_(ss),
    custom: buildCustom_(ss)
  };
  Logger.log('===== 아래를 모두 복사해 Claude에게 보내 주세요 =====');
  Logger.log(JSON.stringify(out, null, 1));
}

function buildSumbi_(ss) {
  var f = FormApp.create('[극단 터] <두모악, 슬도에 남은 숨비소리> 교육 프로그램 신청서');
  f.setDescription([
    '안녕하세요, 극단 터입니다. 본 프로그램은 울산 방어진·슬도와 제주 출가 해녀 ‘두모악’ 순이의 역사적 이야기를 바탕으로, 과거의 순이와 오늘날의 아이가 서로의 무게를 알아보고 공감과 위로를 나누는 초등 5~6학년군 교육연극·음악극·미술 융합 수업입니다.',
    '',
    '* 교육 대상: 초등학교 5~6학년군 (국어·체육·음악·미술 교과 성취기준 연계)',
    '* 교과 연계 도서: 5학년 『덕실이가 말을 해요』, 6학년 『우주 호텔』의 5단 구성 원리 활용',
    '* 수업 구성: 총 6차시 (학급별 40분 기준) + 특별 공연일 연계 가능',
    '   - 1차시: 질문으로 여는 연극적 사고와 나의 이야기 투영',
    '   - 2차시: 숨비소리와 파도 몸짓 만들기 (신체 연기 및 오브제 교환)',
    '   - 3차시: 우리 손으로 쓰는 두모악 장면 만들기 (릴레이 대본 및 치유의 합창 창작)',
    '   - 4차시: 우리 손으로 만드는 슬도의 바다와 바위 (무대 배경 채색 및 소품 제작)',
    '   - 5차시: 무대 위의 두모악 (테크니컬 리허설 및 런스루)',
    '   - 6차시: 쇼케이스와 디롤링(De-rolling) / 예술인과 함께하는 성과공유회',
    '* 제공 자료: 학생용 수업 자료, 학생용 학습지, 교사용 도움 자료',
    '* 신청 기한: 수업 희망일 1개월 전까지',
    '* 비용: 상담 후 안내',
    '* ' + CONTACT,
    '',
    '이메일은 수업 안내 자료 및 학습지 등 교사용 자료 전달에 사용됩니다.'
  ].join('\n'));
  collectEmail_(f);
  f.setConfirmationMessage('<두모악, 슬도에 남은 숨비소리> 교육 프로그램 신청이 접수되었습니다. 작성해 주신 내용을 바탕으로 극단 터 담당자가 확인 후 일정과 세부 운영 사항을 안내해 드리겠습니다.');

  var map = {};
  f.addSectionHeaderItem().setTitle('신청 학교 및 담당 선생님 정보');
  map.org = text_(f, '학교명', '', true);
  map.name = text_(f, '담당자 성함 및 직위', '', true);
  map.tel = text_(f, '담당자 연락처 (휴대전화)', '', true);

  f.addSectionHeaderItem().setTitle('참여 대상 및 수업 운영 형태 선택');
  map.grade = choice_(f, '참여 대상 학년을 선택해 주세요.', '본 수업은 5~6학년군 교과 수록 도서(5학년 『덕실이가 말을 해요』, 6학년 『우주 호텔』)의 5단 구성을 활용합니다.', C.grade, true);
  map.classes = text_(f, '참여 학급 수 및 총 예상 학생 수를 적어 주세요.', '예시: 6학년 4개 학급 / 총 100명', true);
  map.mode = choice_(f, '희망하는 수업 운영 형태를 선택해 주세요.', '', C.mode, true);
  map.when = para_(f, '수업 희망 기간 및 요일/교시를 적어 주세요.', '4차시(무대 배경 채색 및 질감 표현) 등 일부 활동은 학교 시간표에 맞춰 조정할 수 있습니다. 수업 희망일 1개월 전까지 신청해 주세요.', true);

  f.addSectionHeaderItem().setTitle('수업 공간 및 운영 환경 사전 확인');
  map.av = choice_(f, '교실 내 영상·음향(화면 및 스피커) 재생이 가능한가요?', '다큐멘터리·해녀 문화 영상 시청과 파도 소리·MR 음향 재생이 수업에 포함됩니다.', C.av, true);
  map.art = choice_(f, '4차시 미술 활동(대형 우드락 패널 공동 채색·아크릴 물감·접착제 사용)을 위한 환기 가능 공간이 확보되어 있나요?', '아크릴 물감과 접착제를 사용하므로 환기가 필수이며, 젖은 패널을 이동하지 않고 건조·보관할 공간이 필요합니다.', C.art, true);
  map.hall = choice_(f, '(특별 공연일 연계 신청 시) 학년 전체가 모일 수 있는 장소가 있나요?', '특별 공연일은 학교 체육관 또는 소강당에서 진행되며 음향·조명 장비 사전 점검이 필요합니다.', C.hall, false);
  map.photo = choice_(f, '수업 과정 사진·영상 촬영 및 활용 동의 여부 확인이 가능한가요?', '성과공유회 프로젝트 소개 등에 수업 과정 사진·영상이 활용될 수 있으며, 촬영은 사전에 배부한 동의서 결과에 따라 비동의 학생을 배려하여 진행합니다.', C.photo, true);
  map.msg = para_(f, '기타 요청 사항이나 학급별 특이사항(소음 민감 학생 배려 등)이 있다면 자유롭게 적어 주세요.', '음향 볼륨 조절이나 신체 접촉 없는 활동 대안 등 학생 특성에 맞춘 안전한 수업 운영을 위해 참고합니다.', false);

  f.setDestination(FormApp.DestinationType.SPREADSHEET, ss.getId());
  return describe_(f, map);
}

function buildCustom_(ss) {
  var f = FormApp.create('[극단 터] 맞춤형 교육 프로그램 신청서');
  f.setDescription([
    '안녕하세요, 극단 터입니다. 회사·기관, 동호회·모임, 장애인 단체·기관 등 단체가 원하는 목표에 맞춰 교육연극·음악극·미술 프로그램을 새로 개발해 진행합니다.',
    '',
    '* 신청 기한: 수업 희망일 1개월 전까지',
    '* 비용: 상담 후 안내',
    '* ' + CONTACT
  ].join('\n'));
  collectEmail_(f);
  f.setConfirmationMessage('맞춤형 교육 프로그램 신청이 접수되었습니다. 극단 터 담당자가 내용을 확인한 뒤 연락드려 프로그램과 일정을 함께 정하겠습니다.');

  var map = {};
  f.addSectionHeaderItem().setTitle('단체와 담당자 정보');
  map.type = choice_(f, '단체 유형', '', C.type, true);
  map.org = text_(f, '단체 이름', '', true);
  map.name = text_(f, '담당자 성함', '', true);
  map.tel = text_(f, '담당자 연락처 (휴대전화)', '', true);
  map.detail = para_(f, '단체 정보', '부서·참여 목적, 연령대, 장애 유형과 동행 인력 등 단체에 맞는 내용을 적어 주세요.', false);

  f.addSectionHeaderItem().setTitle('원하는 프로그램');
  map.goal = para_(f, '프로그램으로 이루고 싶은 것', '예: 팀워크 다지기, 연말 발표회, 표현력 키우기', true);
  map.topic = text_(f, '희망 주제나 활동', '', false);
  map.sessions = text_(f, '희망 횟수', '예: 1회, 4회, 8회', false);
  map.date = text_(f, '희망 시작일', '수업 희망일 1개월 전까지 신청해 주세요.', true);
  map.count = text_(f, '예상 인원', '', false);
  map.place = text_(f, '장소', '예: 우리 단체로 와 주세요 / 극단 공간에서', false);
  map.msg = para_(f, '하고 싶은 말', '', false);

  f.setDestination(FormApp.DestinationType.SPREADSHEET, ss.getId());
  return describe_(f, map);
}

function text_(f, t, h, req) { return f.addTextItem().setTitle(t).setHelpText(h).setRequired(req); }
function para_(f, t, h, req) { return f.addParagraphTextItem().setTitle(t).setHelpText(h).setRequired(req); }
function choice_(f, t, h, list, req) {
  var it = f.addMultipleChoiceItem().setTitle(t).setHelpText(h).setRequired(req);
  it.setChoiceValues(list);
  return it;
}

// 문항마다 미리 채운 링크를 만들어 홈페이지 연결에 쓰는 entry 번호를 알아냅니다.
function describe_(f, map) {
  var fields = {};
  Object.keys(map).forEach(function (k) {
    var it = map[k], typed, v;
    if (it.getType() === FormApp.ItemType.MULTIPLE_CHOICE) {
      typed = it.asMultipleChoiceItem(); v = typed.getChoices()[0].getValue();
    } else if (it.getType() === FormApp.ItemType.PARAGRAPH_TEXT) {
      typed = it.asParagraphTextItem(); v = 'x';
    } else { typed = it.asTextItem(); v = 'x'; }
    var url = f.createResponse().withItemResponse(typed.createResponse(v)).toPrefilledUrl();
    var m = url.match(/entry\.\d+/);
    fields[k] = m ? m[0] : '?';
  });
  fields.emailAddress = 'emailAddress';
  return {
    edit: f.getEditUrl(),
    view: f.getPublishedUrl(),
    action: f.getPublishedUrl().replace(/viewform.*$/, 'formResponse'),
    fields: fields
  };
}

function collectEmail_(f) {
  try { collectEmail_(f); }
  catch (e) { f.setCollectEmail(true); }
}
