// 단체 신청서 보내기
//
// ▶ 받는 방법 설정
//  1) googleForm.action 이 비어 있으면: 신청자가 '보내기'를 누를 때
//     내용이 채워진 메일 창이 열립니다 (받는 사람 = email).
//  2) 구글 설문지로 모으려면: 설문지를 만든 뒤 아래 action 과 각 칸의 entry 번호를 채우세요.
//     응답이 구글 설문지·시트에 바로 쌓이고, 신청자는 페이지를 벗어나지 않습니다.
//     action 예: 'https://docs.google.com/forms/d/e/1FAIpQL.../formResponse'
const APPLY={
  email:'landtravel@hanmail.net',
  googleForm:{
    action:'',
    fields:{ // 이 페이지의 칸 이름 : 구글 설문지 entry 번호
      org:'', type:'', name:'', tel:'', email:'', program:'', who:'', count:'', when:'', place:'', msg:''
    }
  }
};

(function(){
  const form=document.getElementById('applyForm');
  if(!form) return;
  const err=document.getElementById('formErr');
  const result=document.getElementById('result');
  const btn=document.getElementById('submitBtn');
  const LABELS={org:'단체 이름',type:'단체 종류',name:'담당자',tel:'연락처',email:'이메일',program:'희망 프로그램',who:'참여 대상',count:'예상 인원',when:'희망 시기',place:'장소',msg:'하고 싶은 말'};

  const read=()=>{
    const d={};
    Object.keys(LABELS).forEach(k=>{
      if(k==='program') d[k]=[...form.querySelectorAll('input[name=program]:checked')].map(i=>i.value).join(', ');
      else d[k]=(form.elements[k].value||'').trim();
    });
    return d;
  };

  const check=d=>{
    const bad=[];
    form.querySelectorAll('[aria-invalid]').forEach(e=>e.removeAttribute('aria-invalid'));
    const mark=(k,el)=>{bad.push(LABELS[k]||'개인정보 동의');if(el)el.setAttribute('aria-invalid','true');};
    ['org','type','name','tel'].forEach(k=>{if(!d[k])mark(k,form.elements[k]);});
    if(d.tel&&d.tel.replace(/\D/g,'').length<9) mark('tel',form.elements.tel);
    if(d.email&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.email)) mark('email',form.elements.email);
    if(!d.program) mark('program',null);
    if(!form.elements.agree.checked) mark('agree',form.elements.agree);
    return bad;
  };

  const summary=d=>Object.keys(LABELS).filter(k=>d[k]).map(k=>LABELS[k]+': '+d[k]).join('\n');

  const esc=s=>s.replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

  const showResult=(html)=>{result.innerHTML=html;result.hidden=false;result.focus();result.scrollIntoView({block:'center'});};

  // 구글 설문지로 보내기: 숨긴 iframe 으로 POST 하므로 페이지 이동이 없습니다.
  const sendGoogle=d=>new Promise(res=>{
    const g=APPLY.googleForm;
    let frame=document.getElementById('gf-frame');
    if(!frame){frame=document.createElement('iframe');frame.name=frame.id='gf-frame';frame.hidden=true;document.body.appendChild(frame);}
    const f=document.createElement('form');f.action=g.action;f.method='POST';f.target='gf-frame';f.hidden=true;
    Object.entries(g.fields).forEach(([k,entry])=>{
      if(!entry||!d[k]) return;
      const i=document.createElement('input');i.type='hidden';i.name=entry;i.value=d[k];f.appendChild(i);
    });
    document.body.appendChild(f);
    frame.onload=()=>{f.remove();res();};
    f.submit();
    setTimeout(res,4000); // 응답을 못 읽어도 4초 뒤 완료로 처리
  });

  form.addEventListener('submit',async e=>{
    e.preventDefault();
    const d=read();
    const bad=check(d);
    if(bad.length){
      err.textContent='다음 항목을 확인해 주세요: '+[...new Set(bad)].join(', ');
      err.hidden=false;
      const first=form.querySelector('[aria-invalid="true"]')||document.getElementById('progChoices').querySelector('input');
      first.focus();
      return;
    }
    err.hidden=true;
    const text=summary(d);

    if(APPLY.googleForm.action){
      btn.disabled=true;btn.textContent='보내는 중…';
      await sendGoogle(d);
      btn.disabled=false;btn.textContent='신청서 보내기';
      form.reset();
      showResult('<h3>신청서를 보냈어요</h3><p>'+esc(d.org)+' 신청이 접수되었습니다. 담당자가 확인한 뒤 '+esc(d.tel)+'(으)로 연락드릴게요.</p>');
      return;
    }

    const subject='[단체 신청] '+d.org+' · '+d.program;
    const body='극단 터 교육·단체 프로그램 신청서\n\n'+text+'\n\n(홈페이지 신청서에서 보냄)';
    location.href='mailto:'+APPLY.email+'?subject='+encodeURIComponent(subject)+'&body='+encodeURIComponent(body);
    showResult(
      '<h3>메일 창에서 보내기를 눌러 주세요</h3>'+
      '<p>신청 내용이 채워진 메일 창을 열었어요. 메일을 보내야 신청이 끝납니다. 메일 창이 열리지 않았다면 아래 내용을 복사해 <b>'+APPLY.email+'</b>로 보내거나 문자로 보내 주세요.</p>'+
      '<pre id="applyText">'+esc(text)+'</pre>'+
      '<div class="form-foot"><button type="button" class="btn small" id="copyApply">신청 내용 복사</button><a class="btn small line" href="tel:01092475147">전화로 신청하기</a></div>'
    );
    document.getElementById('copyApply').addEventListener('click',ev=>{
      navigator.clipboard.writeText(text).then(()=>{ev.target.textContent='복사됨';});
    });
  });
})();
