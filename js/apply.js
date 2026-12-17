// 교육 프로그램 단체 신청서
//
// ▶ 프로그램 목록·정원·모집 기간 (새 프로그램이 열리면 여기에 한 줄 추가)
//   id        : 영어 이름 (education.html 의 data-status="..." 와 같게)
//   name      : 신청서에 보이는 이름
//   types     : 신청할 수 있는 단체 유형 (school, company, club, disability, other)
//   capacity  : 정원 안내 문구 ('' 이면 '상담 후 안내')
//   open/close: 모집 시작일·마감일 'YYYY-MM-DD' (비우면 period 문구, period 도 없으면 '상시 접수')
//   period    : 날짜 없이 보여 줄 모집 안내 (예: '학기별 모집')
//   custom    : true 면 고를 때 '맞춤형 요청' 칸이 나옴
const PROGRAMS=[
  {id:'sumbi', name:'두모악, 슬도에 남은 숨비소리', types:['school'], capacity:'학급당 25명 이내', open:'', close:'', period:'학기별 모집'},
  {id:'custom', name:'맞춤형 프로그램', types:['school','company','club','disability','other'], capacity:'', open:'', close:'', custom:true}
];

// ▶ 신청 기한: 수업 희망일 며칠 전까지 받을지 (1개월)
const LEAD_MONTHS=1;

// ▶ 받는 방법: 구글 설문지 두 개
//  sumbi  = 〈숨비소리〉 학교 신청서,  custom = 맞춤형 프로그램 신청서
//  action 이 비어 있으면 신청 내용이 채워진 메일 창이 열립니다 (받는 사람 = email).
//  설문지를 만드는 스크립트(create-forms.gs)를 실행하면 action 과 entry 번호가 나옵니다. 그대로 붙여 넣으세요.
//  emailAddress: 설문지의 '응답자에게 사본 보내기'를 켜 두면 신청자에게 접수 확인 메일이 갑니다.
const APPLY=Object.assign({
  email:'landtravel@hanmail.net',
  forms:{
    sumbi:{ // [극단 터] <두모악, 슬도에 남은 숨비소리> 교육 프로그램 신청서
      action:'https://docs.google.com/forms/d/e/1FAIpQLSdAvwEMDXpnCro07HC2yOl8t2oWP3KI7ltK50N7Yni8XpTjiw/formResponse',
      fields:{org:'entry.904330882',name:'entry.229499314',tel:'entry.1229917194',grade:'entry.30641237',classes:'entry.1371922111',
        mode:'entry.1312420021',when:'entry.1521511781',av:'entry.599931180',art:'entry.21094443',hall:'entry.799131176',
        photo:'entry.1080493188',msg:'entry.2014717681',emailAddress:'emailAddress'}
    },
    custom:{ // [극단 터] 맞춤형 교육 프로그램 신청서
      action:'https://docs.google.com/forms/d/e/1FAIpQLSfqDhXy3oxSWOuVn28vKFFAa-exppD4DhRHeryREQFibLKK7A/formResponse',
      fields:{type:'entry.1445600064',org:'entry.840880591',name:'entry.1896753596',tel:'entry.2114149541',detail:'entry.866551819',
        goal:'entry.1123291932',topic:'entry.909641638',sessions:'entry.1341114497',date:'entry.1850967610',count:'entry.952361435',
        place:'entry.1912290615',msg:'entry.2104018074',emailAddress:'emailAddress'}
    }
  }
},window.APPLY_OVERRIDE||{});

(function(){
  const form=document.getElementById('applyForm');
  const today=new Date(); today.setHours(0,0,0,0);
  const ymd=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
  const parse=s=>{const [y,m,d]=s.split('-').map(Number);return new Date(y,m-1,d);};
  const statusOf=p=>{
    if(p.open&&today<parse(p.open)) return {key:'soon',label:'모집 예정 · '+p.open.slice(5).replace('-','.')+'부터'};
    if(p.close&&today>parse(p.close)) return {key:'closed',label:'모집 마감'};
    return {key:'open',label:p.close?'모집 중 · '+p.close.slice(5).replace('-','.')+'까지':(p.period||'상시 접수')};
  };

  // 프로그램 소개의 모집 상태·정원 표시
  PROGRAMS.forEach(p=>{
    const st=statusOf(p);
    document.querySelectorAll('[data-status="'+p.id+'"]').forEach(e=>{e.textContent=st.label;e.dataset.state=st.key;});
    document.querySelectorAll('[data-capacity="'+p.id+'"]').forEach(e=>{if(p.capacity)e.textContent=p.capacity;});
  });
  if(!form) return;

  const TYPE_LABEL={school:'학교',company:'회사·기관',club:'동호회·모임',disability:'장애인 단체·기관',other:'기타'};
  const err=document.getElementById('formErr');
  const result=document.getElementById('result');
  const btn=document.getElementById('submitBtn');
  const box=document.getElementById('progChoices');
  const customBox=form.querySelector('.by-custom');
  const sumbiBox=form.querySelector('.by-sumbi');
  const SUMBI=PROGRAMS[0].name;
  // 맞춤형 설문지의 '단체 유형' 선택지와 같은 글자
  const FORM_TYPE={school:'학교',company:'회사·기관',club:'동호회·모임',disability:'장애인 단체·기관(지적·발달장애 등)',other:'기타'};

  // 희망 시작일: 오늘부터 1개월 뒤부터 고를 수 있음
  const minDate=new Date(today); minDate.setMonth(minDate.getMonth()+LEAD_MONTHS);
  const dateEl=form.elements.date;
  dateEl.min=ymd(minDate);
  document.getElementById('dateHint').textContent=ymd(minDate).replace(/-/g,'.')+' 이후';

  // 유형에 따라 프로그램 선택지와 유형별 칸 바꾸기
  const renderPrograms=type=>{
    const keep=new Set([...box.querySelectorAll('input:checked')].map(i=>i.value));
    box.innerHTML='';
    PROGRAMS.filter(p=>!type||p.types.includes(type)).forEach(p=>{
      const st=statusOf(p), closed=st.key!=='open';
      const l=document.createElement('label');
      if(closed) l.className='off';
      const i=document.createElement('input');
      i.type='checkbox';i.name='program';i.value=p.name;i.disabled=closed;i.checked=!closed&&keep.has(p.name);
      if(p.custom) i.dataset.custom='1';
      l.append(i,document.createTextNode(p.name+(closed?' ('+st.label+')':'')));
      box.appendChild(l);
    });
    if(!type){const n=document.createElement('span');n.className='hint';n.textContent='단체 유형을 먼저 골라 주세요.';box.appendChild(n);}
    syncCustom();
  };
  const syncCustom=()=>{
    customBox.hidden=!box.querySelector('input[data-custom]:checked');
    sumbiBox.hidden=!box.querySelector('input[value="'+SUMBI+'"]:checked');
  };
  const syncType=()=>{
    const type=form.elements.type.value;
    form.querySelectorAll('.by-type').forEach(f=>f.hidden=f.dataset.type!==type);
    renderPrograms(type);
  };
  form.addEventListener('change',e=>{
    if(e.target.name==='type') syncType();
    if(e.target.name==='program') syncCustom();
  });
  syncType();

  const val=n=>{const e=form.elements[n];return e?String(e.value||'').trim():'';};
  const visible=el=>!el.closest('[hidden]');

  const read=()=>{
    const type=form.elements.type.value;
    const d={type:TYPE_LABEL[type]||'',org:val('org'),name:val('name'),tel:val('tel'),email:val('email'),
      program:[...box.querySelectorAll('input:checked')].map(i=>i.value).join(', '),
      date:val('date'),count:val('count'),place:val('place'),msg:val('msg'),detail:'',custom:''};
    const sec=form.querySelector('.by-type[data-type="'+type+'"]');
    if(sec){
      d.detail=[...sec.querySelectorAll('input,select,textarea')].filter(e=>e.value.trim())
        .map(e=>sec.querySelector('label[for="'+e.id+'"]').firstChild.textContent.trim()+': '+e.value.trim()).join(' / ');
    }
    if(!customBox.hidden){
      d.custom=[['목적',val('goal')],['주제',val('topic')],['회차',val('sessions')]].filter(x=>x[1]).map(x=>x.join(': ')).join(' / ');
    }
    d.picks=[...box.querySelectorAll('input:checked')].map(i=>i.value);
    if(!sumbiBox.hidden){
      const sel=n=>{const e=form.elements[n];return e.value?e.options[e.selectedIndex].text:'';};
      d.sumbi={grade:val('sGrade'),mode:val('sMode'),when:val('sWhen'),av:val('sAv'),art:val('sArt'),hall:val('sHall'),photo:val('sPhoto')};
      d.sumbiText=[['학년',val('sGrade')],['운영 형태',sel('sMode')],['희망 기간·교시',val('sWhen')],['화면·스피커',sel('sAv')],['미술 공간',sel('sArt')],['공연일 장소',val('sHall')],['촬영',val('sPhoto')]].filter(x=>x[1]).map(x=>x.join(': ')).join(' / ');
    }
    return d;
  };

  // 설문지별로 보낼 값 만들기
  const payloads=d=>{
    const out=[], f=APPLY.forms;
    const typeKey=form.elements.type.value;
    if(d.sumbi){
      const classes=[val('classes')&&val('classes')+'개 학급',val('perClass')&&'학급당 '+val('perClass')+'명',d.count&&'총 '+d.count+'명'].filter(Boolean).join(' / ');
      out.push({key:'sumbi',form:f.sumbi,data:Object.assign({org:d.org,name:d.name,tel:d.tel,classes,
        msg:[d.msg,d.place&&'장소: '+d.place].filter(Boolean).join('\n'),emailAddress:d.email},d.sumbi,{when:'희망 시작일 '+d.date+' / '+d.sumbi.when})});
    }
    if(!customBox.hidden){
      out.push({key:'custom',form:f.custom,data:{type:FORM_TYPE[typeKey],org:d.org,name:d.name,tel:d.tel,detail:d.detail,
        goal:val('goal'),topic:val('topic'),sessions:val('sessions'),date:d.date,count:d.count,place:d.place,msg:d.msg,emailAddress:d.email}});
    }
    return out;
  };

  const LABELS={type:'단체 유형',org:'단체 이름',name:'담당자',tel:'연락처',email:'이메일',program:'희망 프로그램',date:'희망 시작일',count:'예상 인원',place:'장소',detail:'유형별 내용',sumbiText:'숨비소리 수업',custom:'맞춤형 요청',msg:'하고 싶은 말'};
  const summary=d=>Object.keys(LABELS).filter(k=>d[k]).map(k=>LABELS[k]+': '+d[k]).join('\n');

  const check=d=>{
    const bad=[];
    form.querySelectorAll('[aria-invalid]').forEach(e=>e.removeAttribute('aria-invalid'));
    const mark=(label,el)=>{bad.push(label);if(el)el.setAttribute('aria-invalid','true');};
    if(!d.type) mark('단체 유형',null);
    [['org','단체 이름'],['name','담당자 이름'],['tel','연락처']].forEach(([k,l])=>{if(!d[k])mark(l,form.elements[k]);});
    if(d.tel&&d.tel.replace(/\D/g,'').length<9) mark('연락처 형식',form.elements.tel);
    if(d.email&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.email)) mark('이메일 형식',form.elements.email);
    form.querySelectorAll('[data-req],[data-req-custom],[data-req-sumbi]').forEach(e=>{
      if(visible(e)&&!e.value.trim()) mark(form.querySelector('label[for="'+e.id+'"]').firstChild.textContent.trim(),e);
    });
    if(!d.program) mark('희망 프로그램',null);
    if(!d.date) mark('희망 시작일',dateEl);
    else if(d.date<dateEl.min) mark('희망 시작일(1개월 뒤부터)',dateEl);
    if(!form.elements.agree.checked) mark('개인정보 동의',form.elements.agree);
    return bad;
  };

  const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const showResult=html=>{result.innerHTML=html;result.hidden=false;result.focus({preventScroll:true});result.scrollIntoView({block:'start',behavior:'instant'});};

  // 구글 설문지로 보내기: 숨긴 iframe 으로 보내서 페이지가 바뀌지 않습니다.
  const sendGoogle=(g,data)=>new Promise(res=>{
    let frame=document.getElementById('gf-frame');
    if(!frame){frame=document.createElement('iframe');frame.name=frame.id='gf-frame';frame.hidden=true;document.body.appendChild(frame);}
    const f=document.createElement('form');f.action=g.action;f.method='POST';f.target='gf-frame';f.hidden=true;
    Object.entries(g.fields).forEach(([k,entry])=>{
      if(!entry||!data[k]) return;
      const i=document.createElement('input');i.type='hidden';i.name=entry;i.value=data[k];f.appendChild(i);
    });
    document.body.appendChild(f);
    let done=false;const fin=()=>{if(done)return;done=true;f.remove();res();};
    frame.onload=fin; f.submit(); setTimeout(fin,4000);
  });

  form.addEventListener('submit',async e=>{
    e.preventDefault();
    const d=read();
    const bad=check(d);
    if(bad.length){
      err.textContent='다음 항목을 확인해 주세요: '+[...new Set(bad)].join(', ');
      err.hidden=false;
      const first=form.querySelector('[aria-invalid="true"]')||(d.type?box.querySelector('input:not([disabled])'):form.querySelector('input[name=type]'));
      if(first) first.focus();
      return;
    }
    err.hidden=true;
    const text=summary(d);

    const jobs=payloads(d);
    if(jobs.length&&jobs.every(j=>j.form&&j.form.action)){
      btn.disabled=true;btn.textContent='보내는 중…';
      for(const j of jobs) await sendGoogle(j.form,j.data);
      btn.disabled=false;btn.textContent='신청서 보내기';
      form.reset(); syncType(); form.hidden=true;
      showResult('<h3>신청이 접수됐어요</h3><p>'+esc(d.org)+'의 신청을 받았습니다. 담당자가 확인한 뒤 '+esc(d.tel)+'(으)로 연락드릴게요.'+(d.email?' 접수 확인 메일도 '+esc(d.email)+'(으)로 보내 드렸어요.':'')+'</p><pre>'+esc(text)+'</pre><p class="note">급한 문의: 010-9247-5147 · 010-2690-9219</p><div class="form-foot"><button type="button" class="btn small line" id="again">신청서 하나 더 쓰기</button></div>');
      document.getElementById('again').addEventListener('click',()=>{result.hidden=true;form.hidden=false;form.scrollIntoView({block:'start'});});
      return;
    }

    const subject='[단체 신청] '+d.org+' · '+d.program;
    const body='극단 터 교육 프로그램 단체 신청서\n\n'+text+'\n\n(홈페이지 신청서에서 보냄)';
    location.href='mailto:'+APPLY.email+'?subject='+encodeURIComponent(subject)+'&body='+encodeURIComponent(body);
    showResult(
      '<h3>메일 창에서 보내기를 눌러 주세요</h3>'+
      '<p>신청 내용이 채워진 메일 창을 열었어요. 메일을 보내야 신청이 끝납니다. 메일 창이 열리지 않았다면 아래 내용을 복사해 <b>'+APPLY.email+'</b>로 보내 주세요.</p>'+
      '<pre>'+esc(text)+'</pre>'+
      '<div class="form-foot"><button type="button" class="btn small" id="copyApply">신청 내용 복사</button><a class="btn small line" href="tel:01092475147">전화로 신청하기</a></div>'
    );
    document.getElementById('copyApply').addEventListener('click',ev=>{navigator.clipboard.writeText(text).then(()=>{ev.target.textContent='복사됨';});});
  });
})();
