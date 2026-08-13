(function(){

  // ---------------- Cover template options (color variants) ----------------
  // These are gradient-based placeholders standing in for uploaded cover art.
  // Swap `bg` with real uploaded image URLs later if desired.
  const COVER_TEMPLATES = [
    { id:'green',  name:'បៃតង',   bg:'linear-gradient(160deg,#6fae5a 0%, #2f6f4e 55%, #1c4a33 100%)' },
    { id:'blue',   name:'ខៀវ',    bg:'linear-gradient(160deg,#4f8fd6 0%, #2a5fa8 55%, #163c72 100%)' },
    { id:'maroon', name:'ស្វាយចាស់', bg:'linear-gradient(160deg,#b25a5a 0%, #7c2f2f 55%, #4e1a1a 100%)' },
    { id:'gold',   name:'មាស',    bg:'linear-gradient(160deg,#d9b35c 0%, #b8862f 55%, #7a5518 100%)' }
  ];

  const LOGO_PLACEHOLDER = "data:image/svg+xml;utf8," + encodeURIComponent(`
    <svg xmlns='http://www.w3.org/2000/svg' width='120' height='120'>
      <circle cx='60' cy='60' r='58' fill='#ffffff' stroke='#cfd2d8' stroke-width='2'/>
      <circle cx='60' cy='60' r='40' fill='#eaf3ee'/>
      <text x='60' y='66' font-size='11' text-anchor='middle' fill='#2f6f4e' font-family='sans-serif'>LOGO</text>
    </svg>`);

  // ---------------- State ----------------
  let state = null;

  function newDocState(templateId){
    return {
      cover: {
        templateId: templateId,
        line1: 'ព្រះរាជាណាចក្រកម្ពុជា',
        line2: 'ជាតិ សាសនា ព្រះមហាក្សត្រ',
        subtitle: 'ក្រសួងសង្គមកិច្ច អតីតយុទ្ធជន និងយុវនីតិសម្បទា',
        box1: 'របាយការណ៍សកម្មភាព',
        box2: 'ឯកឧត្តមរដ្ឋមន្ត្រី ជា សុមេធី',
        box3: 'ប្រចាំខែ'
      },
      pages: [] // {type:'title'|'gallery', eventNum, eventTitle, content, date, images:[8]}
    };
  }

  function newTitlePage(){
    return { type:'title', eventNum:'កម្មវិធីទី ០១៖', eventTitle:'ចំណងជើងព្រឹត្តិការណ៍', content:'អត្ថបទខ្លឹមសារនៅទីនេះ...', date: todayKhmerLike() };
  }
  function newGalleryPage(){
    return { type:'gallery', date: todayKhmerLike(), images:new Array(8).fill(null) };
  }
  function todayKhmerLike(){
    const d = new Date();
    const dd = String(d.getDate()).padStart(2,'0');
    const mm = String(d.getMonth()+1).padStart(2,'0');
    const yy = d.getFullYear();
    return `${dd} / ${mm} / ${yy}`;
  }

  // ---------------- Init cover picker ----------------
  const coverGrid = document.getElementById('cover-grid');
  COVER_TEMPLATES.forEach(t=>{
    const el = document.createElement('div');
    el.className='cover-choice';
    el.innerHTML = `
      <div class="cover-thumb" style="background:${t.bg}"></div>
      <div class="cover-choice-name">${t.name}</div>
    `;
    el.addEventListener('click', ()=>{
      state = newDocState(t.id);
      goToEditor();
    });
    coverGrid.appendChild(el);
  });

  // ---------------- Screen switching ----------------
  function goToEditor(){
    document.getElementById('screen-cover').classList.remove('active');
    document.getElementById('screen-editor').classList.add('active');
    document.getElementById('topbar-editor-actions').style.display='flex';
    activePageIndex = -1; // -1 = cover selected
    renderAll();
  }
  function goToCoverSelect(){
    document.getElementById('screen-editor').classList.remove('active');
    document.getElementById('screen-cover').classList.add('active');
    document.getElementById('topbar-editor-actions').style.display='none';
  }

  let activePageIndex = -1;

  // ---------------- Sidebar rendering ----------------
  const sidebarCoverItem = document.getElementById('sidebar-cover-item');
  const pageListEl = document.getElementById('page-list');

  sidebarCoverItem.addEventListener('click', ()=>{ activePageIndex=-1; renderAll(); });

  function renderSidebar(){
    sidebarCoverItem.classList.toggle('active', activePageIndex===-1);
    sidebarCoverItem.style.background = activePageIndex===-1 ? '#eaf3ee' : '';
    pageListEl.innerHTML='';
    state.pages.forEach((p,i)=>{
      const row = document.createElement('div');
      row.className = 'page-item' + (activePageIndex===i ? ' active':'');
      const label = p.type==='title' ? (p.eventTitle || 'ទំព័រចំណងជើង') : `ទំព័ររូបភាព`;
      row.innerHTML = `
        <div class="p-icon">${i+1}</div>
        <div class="p-label">${escapeHtml(label)}</div>
        <div class="p-del" data-i="${i}">លុប</div>
      `;
      row.addEventListener('click', (e)=>{
        if(e.target.classList.contains('p-del')) return;
        activePageIndex = i; renderAll();
      });
      row.querySelector('.p-del').addEventListener('click', (e)=>{
        e.stopPropagation();
        if(confirm('លុបទំព័រនេះ?')){
          state.pages.splice(i,1);
          if(activePageIndex>=state.pages.length) activePageIndex = state.pages.length-1;
          renderAll();
        }
      });
      pageListEl.appendChild(row);
    });
  }

  function escapeHtml(s){
    return (s||'').replace(/[&<>"']/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  }

  // ---------------- Add page buttons ----------------
  document.getElementById('btn-add-title').addEventListener('click', ()=>{
    state.pages.push(newTitlePage());
    activePageIndex = state.pages.length-1;
    renderAll();
  });
  document.getElementById('btn-add-gallery').addEventListener('click', ()=>{
    state.pages.push(newGalleryPage());
    activePageIndex = state.pages.length-1;
    renderAll();
  });

  // ---------------- Canvas rendering ----------------
  const canvasWrap = document.getElementById('canvas-wrap');

  function pageNumberFor(index){
    // page number counts only the "pages" array (title/gallery), 1-indexed
    return index+1;
  }

  function renderAll(){
    renderSidebar();
    renderCanvas();
  }

  function renderCanvas(){
    canvasWrap.innerHTML='';

    if(activePageIndex === -1){
      canvasWrap.appendChild(buildCoverCanvas(state.cover));
      return;
    }

    if(state.pages.length===0){
      const empty = document.createElement('div');
      empty.className='empty-doc';
      empty.innerHTML = `<div>មិនទាន់មានទំព័រនៅឡើយទេ។ ចុច "បញ្ចូលទំព័រចំណងជើង" ឬ "បញ្ចូលទំព័ររូបភាព" នៅខាងឆ្វេង។</div>`;
      canvasWrap.appendChild(empty);
      return;
    }

    const p = state.pages[activePageIndex];
    if(!p){ activePageIndex = state.pages.length-1; return renderCanvas(); }

    const pageEl = document.createElement('div');
    pageEl.className='page-canvas';

    // header
    pageEl.appendChild(buildPageHeader(p, activePageIndex));

    // body
    const body = document.createElement('div');
    body.className='page-body';
    if(p.type==='title'){
      body.appendChild(buildTitlePageBody(p));
    } else {
      body.appendChild(buildGalleryPageBody(p));
    }
    pageEl.appendChild(body);

    // footer (page number)
    const footer = document.createElement('div');
    footer.className='page-footer';
    footer.textContent = pageNumberFor(activePageIndex);
    pageEl.appendChild(footer);

    canvasWrap.appendChild(pageEl);
  }

  function buildPageHeader(p, index){
    const header = document.createElement('div');
    header.className='page-header';
    header.innerHTML = `
      <div class="page-header-left">
        <img class="page-header-logo" src="${LOGO_PLACEHOLDER}">
        <div class="page-header-title">កម្មវិធីនៃ ឯកឧត្តមរដ្ឋមន្ត្រី</div>
      </div>
      <input class="page-header-date" value="${escapeHtml(p.date||'')}">
    `;
    header.querySelector('.page-header-date').addEventListener('input', (e)=>{
      p.date = e.target.value;
    });
    return header;
  }

  function buildTitlePageBody(p){
    const wrap = document.createElement('div');
    wrap.style.display='flex'; wrap.style.flexDirection='column'; wrap.style.flex='1';

    const row = document.createElement('div');
    row.className='titlepage-eventrow';

    const numInput = document.createElement('input');
    numInput.className='eventnum-input';
    numInput.value = p.eventNum;
    numInput.addEventListener('input', e=>{ p.eventNum = e.target.value; syncSidebarLabel(); });

    const titleInput = document.createElement('textarea');
    titleInput.className='eventtitle-input';
    titleInput.rows=2;
    titleInput.value = p.eventTitle;
    titleInput.addEventListener('input', e=>{ p.eventTitle = e.target.value; syncSidebarLabel(); });

    row.appendChild(numInput);
    row.appendChild(titleInput);

    const contentArea = document.createElement('textarea');
    contentArea.className='content-textarea';
    contentArea.value = p.content;
    contentArea.addEventListener('input', e=>{ p.content = e.target.value; });

    wrap.appendChild(row);
    wrap.appendChild(contentArea);
    return wrap;
  }

  function syncSidebarLabel(){ renderSidebar(); }

  function buildGalleryPageBody(p){
    const grid = document.createElement('div');
    grid.className='gallery-grid';

    p.images.forEach((imgData, idx)=>{
      const cell = document.createElement('div');
      cell.className='gallery-cell' + (imgData ? ' has-img':'');

      const fileInput = document.createElement('input');
      fileInput.type='file';
      fileInput.accept='image/*';

      if(imgData){
        const img = document.createElement('img');
        img.src = imgData;
        cell.appendChild(img);
        const rm = document.createElement('button');
        rm.className='gallery-cell-remove';
        rm.innerHTML='&times;';
        rm.addEventListener('click', (e)=>{
          e.stopPropagation();
          p.images[idx]=null;
          renderCanvas();
        });
        cell.appendChild(rm);
      } else {
        const ph = document.createElement('div');
        ph.className='gallery-cell-placeholder';
        ph.innerHTML = `<div>+</div><div>ដាក់ ឬចុចដើម្បីបញ្ចូលរូបភាព</div>`;
        cell.appendChild(ph);
      }
      cell.appendChild(fileInput);

      cell.addEventListener('click', ()=> fileInput.click());
      fileInput.addEventListener('change', (e)=>{
        const file = e.target.files[0];
        if(file) loadImageToCell(file, p, idx);
      });
      cell.addEventListener('dragover', (e)=>{ e.preventDefault(); cell.classList.add('dragover'); });
      cell.addEventListener('dragleave', ()=> cell.classList.remove('dragover'));
      cell.addEventListener('drop', (e)=>{
        e.preventDefault(); cell.classList.remove('dragover');
        const file = e.dataTransfer.files[0];
        if(file) loadImageToCell(file, p, idx);
      });

      grid.appendChild(cell);
    });

    return grid;
  }

  function loadImageToCell(file, p, idx){
    const reader = new FileReader();
    reader.onload = (e)=>{
      p.images[idx] = e.target.result;
      renderCanvas();
    };
    reader.readAsDataURL(file);
  }

  function buildCoverCanvas(cover){
    const tmpl = COVER_TEMPLATES.find(t=>t.id===cover.templateId) || COVER_TEMPLATES[0];
    const el = document.createElement('div');
    el.className='cover-canvas';
    el.style.background = tmpl.bg;
    el.innerHTML = `
      <input class="cv-line1" value="${escapeHtml(cover.line1)}">
      <input class="cv-line2" value="${escapeHtml(cover.line2)}">
      <img class="cv-logo" src="${LOGO_PLACEHOLDER}">
      <input class="cv-subtitle" value="${escapeHtml(cover.subtitle)}">
      <div class="cv-box">
        <input class="cv-boxline" value="${escapeHtml(cover.box1)}">
        <input class="cv-boxline" value="${escapeHtml(cover.box2)}">
        <input class="cv-boxline" value="${escapeHtml(cover.box3)}">
      </div>
    `;
    const [l1,l2,sub] = [el.querySelector('.cv-line1'), el.querySelector('.cv-line2'), el.querySelector('.cv-subtitle')];
    l1.addEventListener('input', e=> cover.line1=e.target.value);
    l2.addEventListener('input', e=> cover.line2=e.target.value);
    sub.addEventListener('input', e=> cover.subtitle=e.target.value);
    const boxLines = el.querySelectorAll('.cv-boxline');
    boxLines[0].addEventListener('input', e=> cover.box1=e.target.value);
    boxLines[1].addEventListener('input', e=> cover.box2=e.target.value);
    boxLines[2].addEventListener('input', e=> cover.box3=e.target.value);
    return el;
  }

  // ---------------- Drafts (localStorage) ----------------
  const DRAFTS_KEY = 'mosvy_report_drafts_v1';

  function getDrafts(){
    try{ return JSON.parse(localStorage.getItem(DRAFTS_KEY)) || []; }catch(e){ return []; }
  }
  function setDrafts(d){ localStorage.setItem(DRAFTS_KEY, JSON.stringify(d)); }

  function showToast(msg){
    const t = document.getElementById('toast');
    t.textContent = msg;
    t.classList.add('show');
    setTimeout(()=> t.classList.remove('show'), 2200);
  }

  const modal = document.getElementById('drafts-modal');
  document.getElementById('btn-open-drafts').addEventListener('click', openDraftsModal);
  document.getElementById('btn-close-modal').addEventListener('click', ()=> modal.classList.remove('active'));
  document.getElementById('btn-save-draft').addEventListener('click', ()=>{
    openDraftsModal();
    document.getElementById('draft-name-input').focus();
  });

  function openDraftsModal(){
    modal.classList.add('active');
    document.getElementById('draft-name-input').value='';
    renderDraftList();
  }

  document.getElementById('btn-confirm-save').addEventListener('click', ()=>{
    const nameInput = document.getElementById('draft-name-input');
    const name = nameInput.value.trim() || ('ឯកសារ ' + new Date().toLocaleString());
    const drafts = getDrafts();
    drafts.push({ id: Date.now().toString(), name, savedAt: new Date().toISOString(), data: state });
    setDrafts(drafts);
    nameInput.value='';
    renderDraftList();
    showToast('បានរក្សាទុកជាឯកសារព្រាង');
  });

  function renderDraftList(){
    const listEl = document.getElementById('draft-list');
    const drafts = getDrafts();
    if(drafts.length===0){
      listEl.innerHTML = `<div style="font-size:13px;color:var(--editor-muted);padding:10px 2px;">មិនទាន់មានឯកសារព្រាងទេ។</div>`;
      return;
    }
    listEl.innerHTML='';
    drafts.slice().reverse().forEach(d=>{
      const row = document.createElement('div');
      row.className='draft-row';
      const dateStr = new Date(d.savedAt).toLocaleString();
      row.innerHTML = `
        <div class="dr-info">
          <div class="dr-name">${escapeHtml(d.name)}</div>
          <div class="dr-meta">${dateStr}</div>
        </div>
        <div class="dr-actions">
          <button class="btn btn-sm dr-load">បើក</button>
          <button class="btn btn-sm btn-danger dr-del">លុប</button>
        </div>
      `;
      row.querySelector('.dr-load').addEventListener('click', ()=>{
        state = d.data;
        activePageIndex = -1;
        modal.classList.remove('active');
        goToEditor();
        showToast('បានបើកឯកសារព្រាង');
      });
      row.querySelector('.dr-del').addEventListener('click', ()=>{
        if(confirm('លុបឯកសារព្រាងនេះ?')){
          setDrafts(getDrafts().filter(x=>x.id!==d.id));
          renderDraftList();
        }
      });
      listEl.appendChild(row);
    });
  }

  // ---------------- PDF Export ----------------
  document.getElementById('btn-export-pdf').addEventListener('click', exportPdf);

  async function exportPdf(){
    if(!state) return;
    const btn = document.getElementById('btn-export-pdf');
    btn.disabled = true;
    const originalLabel = btn.textContent;
    btn.textContent = 'កំពុងបង្កើត...';

    const printArea = document.getElementById('print-area');
    printArea.innerHTML='';
    printArea.style.display='block';
    printArea.style.position='fixed';
    printArea.style.left='-99999px';
    printArea.style.top='0';

    // Build cover print page (A4 proportions using page-canvas width scale)
    const MM_W = 210, MM_H = 297;
    const PX_W = 794, PX_H = 1123; // ~96dpi A4

    const coverPage = buildCoverCanvas(state.cover);
    coverPage.style.width = PX_W+'px';
    coverPage.style.height = PX_H+'px';
    coverPage.querySelectorAll('input').forEach(inp=>{
      const span = document.createElement('div');
      span.textContent = inp.value;
      span.className = inp.className;
      span.style.cssText = window.getComputedStyle(inp).cssText;
      span.style.background='transparent';
      inp.replaceWith(span);
    });
    printArea.appendChild(coverPage);

    state.pages.forEach((p, idx)=>{
      const pageEl = document.createElement('div');
      pageEl.className='page-canvas';
      pageEl.style.width = PX_W+'px';
      pageEl.style.height = PX_H+'px';
      pageEl.appendChild(buildStaticHeader(p));
      const body = document.createElement('div');
      body.className='page-body';
      if(p.type==='title'){
        body.appendChild(buildStaticTitleBody(p));
      } else {
        body.appendChild(buildStaticGalleryBody(p));
      }
      pageEl.appendChild(body);
      const footer = document.createElement('div');
      footer.className='page-footer';
      footer.textContent = idx+1;
      pageEl.appendChild(footer);
      printArea.appendChild(pageEl);
    });

    await new Promise(r=>setTimeout(r, 60)); // allow layout/fonts

    try{
      const { jsPDF } = window.jspdf;
      const pdf = new jsPDF({ unit:'mm', format:'a4', compress:true });
      const children = Array.from(printArea.children);
      for(let i=0;i<children.length;i++){
        const canvas = await html2canvas(children[i], { scale:2, useCORS:true, backgroundColor:'#ffffff' });
        const imgData = canvas.toDataURL('image/jpeg', 0.92);
        if(i>0) pdf.addPage('a4');
        pdf.addImage(imgData, 'JPEG', 0, 0, MM_W, MM_H);
      }
      pdf.save('report.pdf');
      showToast('បាននាំចេញជា PDF');
    }catch(err){
      console.error(err);
      showToast('មានបញ្ហាក្នុងការនាំចេញ PDF');
    }finally{
      printArea.style.display='none';
      printArea.innerHTML='';
      btn.disabled=false;
      btn.textContent = originalLabel;
    }
  }

  function buildStaticHeader(p){
    const header = document.createElement('div');
    header.className='page-header';
    header.innerHTML = `
      <div class="page-header-left">
        <img class="page-header-logo" src="${LOGO_PLACEHOLDER}">
        <div class="page-header-title">កម្មវិធីនៃ ឯកឧត្តមរដ្ឋមន្ត្រី</div>
      </div>
      <div class="page-header-date" style="width:auto;">${escapeHtml(p.date||'')}</div>
    `;
    return header;
  }
  function buildStaticTitleBody(p){
    const wrap = document.createElement('div');
    wrap.style.display='flex'; wrap.style.flexDirection='column'; wrap.style.flex='1';
    wrap.innerHTML = `
      <div class="titlepage-eventrow">
        <div class="eventnum-input" style="width:auto;white-space:nowrap;">${escapeHtml(p.eventNum)}</div>
        <div class="eventtitle-input" style="white-space:pre-wrap;">${escapeHtml(p.eventTitle)}</div>
      </div>
      <div class="content-textarea" style="white-space:pre-wrap;">${escapeHtml(p.content)}</div>
    `;
    return wrap;
  }
  function buildStaticGalleryBody(p){
    const grid = document.createElement('div');
    grid.className='gallery-grid';
    p.images.forEach(imgData=>{
      const cell = document.createElement('div');
      cell.className='gallery-cell' + (imgData ? ' has-img':'');
      cell.style.cursor='default';
      if(imgData){
        const img = document.createElement('img');
        img.src = imgData;
        cell.appendChild(img);
      } else {
        cell.style.border='none';
        cell.style.background='#fff';
      }
      grid.appendChild(cell);
    });
    return grid;
  }

})();
