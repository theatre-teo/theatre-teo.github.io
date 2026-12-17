// 단체 신청서 브라우저 테스트 (Playwright)
// 실행: 저장소 폴더에서  python3 -m http.server 8765  을 켠 뒤  node tests/apply-flow.js
// 학교·회사·동호회 세 유형으로 신청서를 채워 제출하고, 구글 설문지로 가는 값을 확인한 뒤
// 결과 화면을 tests/shots/ 에 저장합니다. 실제 설문지에는 보내지 않습니다(요청을 가로챔).
const {chromium}=require('playwright');
const path=require('path');
const fs=require('fs');

const BASE=process.env.BASE||'http://localhost:8765/education.html';
const OUT=path.join(__dirname,'shots');
// 가짜 설문지 두 개: 숨비소리(학교) / 맞춤형
const mk=keys=>Object.fromEntries(keys.map((k,i)=>[k,k==='emailAddress'?'emailAddress':'entry.'+(i+1)]));
const FORMS={
  sumbi:{action:'https://docs.google.com/forms/d/e/TEST_SUMBI/formResponse',fields:mk(['org','name','tel','grade','classes','mode','when','av','art','hall','photo','msg','emailAddress'])},
  custom:{action:'https://docs.google.com/forms/d/e/TEST_CUSTOM/formResponse',fields:mk(['type','org','name','tel','detail','goal','topic','sessions','date','count','place','msg','emailAddress'])}
};

const day=n=>{const d=new Date();d.setMonth(d.getMonth()+1);d.setDate(d.getDate()+n);return d.toISOString().slice(0,10);};

const CASES=[
  {key:'school',label:'학교',org:'테스트초등학교',fill:async p=>{
    await p.selectOption('#f-level','초등학교');await p.fill('#f-grade','5학년');await p.fill('#f-classes','4');await p.fill('#f-perclass','24');
    await p.check('input[name=program][value="두모악, 슬도에 남은 숨비소리"]');
    await p.selectOption('#s-grade','5학년');await p.selectOption('#s-mode',{index:2});await p.fill('#s-when','매주 화요일 3~4교시');
    await p.selectOption('#s-av',{index:1});await p.selectOption('#s-art',{index:1});await p.selectOption('#s-hall','학교 체육관 사용 가능');await p.selectOption('#s-photo',{index:1});},
    form:'sumbi',expect:{org:'테스트초등학교',grade:'5학년',classes:'4개 학급',mode:'연계형 (학급별 6차시',when:'매주 화요일',av:'예, 교실 내 화면',hall:'학교 체육관',photo:'학교 자체 촬영 동의서'}},
  {key:'company',label:'회사·기관',org:'테스트주식회사',fill:async p=>{
    await p.fill('#f-dept','인사팀');await p.selectOption('#f-purpose','직원 연수');
    await p.check('input[name=program][value="맞춤형 프로그램"]');
    await p.fill('#f-goal','신입 직원끼리 친해지기');await p.fill('#f-sessions','2회');},
    form:'custom',expect:{type:'회사·기관',detail:'목적: 직원 연수',goal:'신입 직원끼리 친해지기',sessions:'2회'}},
  {key:'club',label:'동호회·모임',org:'테스트 합창 동호회',fill:async p=>{
    await p.selectOption('#f-age','40~50대');await p.fill('#f-kind','합창단');
    await p.check('input[name=program][value="맞춤형 프로그램"]');await p.fill('#f-goal','연말 발표회 무대');},
    form:'custom',expect:{type:'동호회·모임',detail:'연령대: 40~50대',goal:'연말 발표회 무대'}}
];

(async()=>{
  fs.mkdirSync(OUT,{recursive:true});
  const b=await chromium.launch();
  let fail=0;
  for(const c of CASES){
    const p=await b.newPage({viewport:{width:390,height:844}});
    const errors=[];p.on('pageerror',e=>errors.push(e.message));
    const posts={};
    await p.route('https://docs.google.com/**',async r=>{const k=r.request().url().includes('TEST_SUMBI')?'sumbi':'custom';posts[k]=new URLSearchParams(r.request().postData()||'');await r.fulfill({status:200,contentType:'text/html',body:'ok'});});
    await p.addInitScript(f=>{window.APPLY_OVERRIDE={forms:f};},FORMS);
    await p.goto(BASE);

    // 1) 빈칸 제출 → 오류 안내
    await p.click('#submitBtn');
    const emptyErr=await p.textContent('#formErr');
    // 2) 유형 고르기 → 그 유형 칸만 보이는지
    await p.click(`#typeChoices input[value=${c.key}]`,{force:true});
    const shown=await p.$$eval('.by-type',fs=>fs.filter(f=>!f.hidden).map(f=>f.dataset.type));
    // 3) 1개월 안의 날짜 → 막히는지
    await p.fill('#f-org',c.org);await p.fill('#f-name','홍길동');await p.fill('#f-tel','010-1234-5678');await p.fill('#f-email','test@example.com');
    await c.fill(p);
    await p.fill('#f-count','20');await p.selectOption('#f-place','우리 단체로 와 주세요');
    await p.check('#f-agree');
    await p.fill('#f-date',day(-5));
    await p.click('#submitBtn');
    const dateErr=await p.textContent('#formErr');
    // 4) 1개월 뒤 날짜로 제출
    await p.fill('#f-date',day(3));
    await p.click('#submitBtn');
    await p.waitForSelector('#result:not([hidden])');
    await p.waitForTimeout(300);
    await p.locator('#apply').screenshot({path:path.join(OUT,`result-${c.key}.png`)});
    const resultTitle=await p.textContent('#result h3');

    const posted=posts[c.form], other=posts[c.form==='sumbi'?'custom':'sumbi'];
    const got=k=>posted?posted.get(FORMS[c.form].fields[k]):null;
    const checks=[
      ['빈칸 오류 안내',emptyErr.includes('단체 유형')],
      ['유형별 칸',shown.length===1&&shown[0]===c.key],
      ['1개월 안 날짜 막힘',dateErr.includes('1개월')],
      [`${c.form==='sumbi'?'숨비소리':'맞춤형'} 설문지로 전송`,!!posted],
      ['다른 설문지로는 안 보냄',!other],
      ...Object.entries(c.expect).map(([k,v])=>[`값 ${k}`,(got(k)||'').includes(v)]),
      ['확인 메일 주소',got('emailAddress')==='test@example.com'],
      ['결과 화면',resultTitle.includes('접수')],
      ['스크립트 오류 없음',errors.length===0]
    ];
    console.log(`\n[${c.label}] ${c.org}`);
    checks.forEach(([n,ok])=>{console.log(`  ${ok?'통과':'실패'}  ${n}`);if(!ok)fail++;});
    await p.close();
  }
  await b.close();
  console.log(fail?`\n실패 ${fail}건`:'\n모두 통과');
  process.exit(fail?1:0);
})();
