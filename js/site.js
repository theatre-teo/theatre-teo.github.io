// 극단 터 공통 스크립트 — 포스터 크게 보기, 협력 단체 펼치기, 복사 버튼

// 포스터 크게 보기: data-full="큰 이미지 주소"가 있는 버튼을 누르면 열립니다.
(function(){
  const dlg=document.getElementById('viewer');
  if(!dlg) return;
  const vimg=document.getElementById('viewerImg');
  document.querySelectorAll('[data-full]').forEach(b=>b.addEventListener('click',()=>{
    vimg.src=b.dataset.full;
    const img=b.querySelector('img'); vimg.alt=img?img.alt:'';
    try{dlg.showModal()}catch(e){dlg.setAttribute('open','')}
  }));
  document.getElementById('viewerClose').addEventListener('click',()=>dlg.close());
  dlg.addEventListener('click',e=>{if(e.target===dlg)dlg.close()});
})();

// 협력 단체 펼치기 (한 번에 하나만 열림)
(function(){
  const btns=[...document.querySelectorAll('.org-btn')];
  const panel=b=>document.getElementById(b.getAttribute('aria-controls'));
  const setOpen=(b,open)=>{b.setAttribute('aria-expanded',String(open));panel(b).hidden=!open;};
  const closeAndReturn=b=>{setOpen(b,false);b.scrollIntoView({block:'center'});};
  btns.forEach(b=>{
    b.addEventListener('click',()=>{const open=b.getAttribute('aria-expanded')!=='true';btns.forEach(o=>setOpen(o,false));if(open)setOpen(b,true);});
    const p=panel(b);
    const c=document.createElement('button');c.type='button';c.className='org-close';c.textContent='접기 ▴';
    c.addEventListener('click',()=>closeAndReturn(b));
    p.appendChild(c);
    p.querySelectorAll('img').forEach(i=>{i.title='누르면 접혀요';i.addEventListener('click',()=>closeAndReturn(b));});
  });
})();

// 복사 버튼: data-copy="복사할 글자가 든 요소의 id"
document.querySelectorAll('.copy').forEach(b=>b.addEventListener('click',()=>{
  const t=document.getElementById(b.dataset.copy);
  navigator.clipboard.writeText(t.textContent).then(()=>{b.textContent='복사됨';setTimeout(()=>b.textContent='복사',1500)})
  .catch(()=>{const s=getSelection(),rg=document.createRange();rg.selectNodeContents(t);s.removeAllRanges();s.addRange(rg)});
}));
