/* Phần riêng cho iPhone/iPad. Máy khác mở cùng địa chỉ này thì bỏ qua. */
(() => {
  const iOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
  if(!iOS) return;

  /* ---------- Đọc ảnh ---------- */
  // Đọc qua thẻ ảnh để ảnh chụp dọc luôn đúng chiều, và giữ dưới giới hạn canvas của Safari (16,7 triệu điểm)
  const native = window.createImageBitmap, MAX = 16e6;
  window.createImageBitmap = async (src, ...rest) => {
    if(!(src instanceof Blob)) return native.call(window, src, ...rest);
    const o = rest[0] || {}, url = URL.createObjectURL(src);
    try{
      const m = new Image(); m.src = url;
      await new Promise((ok, no) => { m.onload = ok; m.onerror = () => no(new Error('không đọc được ảnh')); });
      const w = m.naturalWidth, h = m.naturalHeight, k = Math.min(o.resizeWidth ? o.resizeWidth / w : 1, Math.sqrt(MAX / (w*h)));
      const c = makeCanvas(w*k, h*k), g = c.getContext('2d');
      g.imageSmoothingQuality = 'high'; g.drawImage(m, 0, 0, c.width, c.height);
      c.close = () => { c.width = c.height = 0; };      // trả bộ nhớ ngay
      return c;
    } finally { URL.revokeObjectURL(url); }
  };

  /* ---------- Lưu và chia sẻ ---------- */
  // Safari chỉ mở bảng chia sẻ ngay sau khi chạm. Xử lý ảnh lâu quá thì hiện nút để chạm thêm một lần.
  const share = navigator.share && navigator.share.bind(navigator);
  if(share){
    const again = data => new Promise((ok, no) => {
      const box = document.createElement('div'); box.className = 'pv open'; box.id = 'iosShare'; box.style.zIndex = 90;
      box.innerHTML = '<div style="font-size:17px;font-weight:600">File đã sẵn sàng</div><div class="row"><button class="btn sec" type="button">Hủy</button><button class="btn" type="button">Lưu hoặc chia sẻ</button></div>';
      const [no1, go] = box.querySelectorAll('button');
      no1.onclick = () => { box.remove(); no(new DOMException('Đã hủy', 'AbortError')); };
      go.onclick = () => { box.remove(); share(data).then(ok, no); };
      document.body.append(box);
    });
    Object.defineProperty(navigator, 'share', { configurable:true, value:data => share(data).catch(e => { if(e.name === 'NotAllowedError') return again(data); throw e; }) });
    // Trên iPhone, "Tải" cũng đi qua bảng chia sẻ: Lưu vào Tệp, hoặc Lưu hình ảnh
    $('pdfBtn').textContent = 'Lưu PDF'; $('pdfBtn').onclick = () => deliverPdf('share');
    $('jpgBtn').textContent = 'Lưu ảnh'; $('jpgBtn').onclick = shareImages;
    const hint = $('status').nextElementSibling;
    if(hint) hint.textContent = 'Lưu PDF: chọn "Lưu vào Tệp". Lưu ảnh: chọn "Lưu hình ảnh" để đưa vào ứng dụng Ảnh. Muốn gửi đi thì chọn Zalo, Mail hoặc AirDrop trong cùng bảng đó.';
  }

  /* ---------- Camera ---------- */
  let was = false;
  document.addEventListener('visibilitychange', () => {
    if(document.hidden){ was = was || !!S.stream; stopAuto(); stopCam(); }
    else if(was){ was = false; initCam(); }
  });

  /* ---------- Giao diện ---------- */
  const st = document.createElement('style');
  // Chữ dưới 16px làm Safari tự phóng to màn hình khi chạm vào ô nhập
  st.textContent = 'select,input[type=text]{font-size:16px!important} html,body{overscroll-behavior:none;-webkit-user-select:none;user-select:none} input{-webkit-user-select:text;user-select:text} img{-webkit-touch-callout:none} button,label{touch-action:manipulation} .pill,.ibtn,.lbl{-webkit-backdrop-filter:blur(8px)}'
    + '#iosTip{position:fixed;left:12px;right:12px;bottom:calc(env(safe-area-inset-bottom) + 12px);z-index:80;background:#fff;color:#0f1f3d;border-radius:14px;padding:14px 16px;font-size:15px;line-height:1.45;box-shadow:0 8px 30px #000a} #iosTip b{display:block;font-size:16px;margin-bottom:4px} #iosTip button{margin-top:10px;width:100%}';
  document.head.append(st);

  // Đang mở trong trình duyệt, chưa cài: chỉ cách cài
  const installed = navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
  let seen = false; try{ seen = sessionStorage.getItem('iosTip') === '1'; }catch(e){}
  if(!installed && !seen){
    const inApp = /Zalo|FBAN|FBAV|Messenger|Instagram/i.test(navigator.userAgent);
    const tip = document.createElement('div'); tip.id = 'iosTip';
    tip.innerHTML = inApp
      ? '<b>Hãy mở bằng Safari</b>Bấm ⋯ hoặc nút chia sẻ rồi chọn "Mở bằng Safari" để cài và dùng camera.'
      : '<b>Cài SCAN PD vào iPhone</b>Bấm nút Chia sẻ của Safari (ô vuông có mũi tên lên), chọn "Thêm vào MH chính", rồi bấm "Thêm".';
    const b = document.createElement('button'); b.className = 'btn'; b.type = 'button'; b.textContent = 'Đã hiểu';
    b.onclick = () => { tip.remove(); try{ sessionStorage.setItem('iosTip', '1'); }catch(e){} };
    tip.append(b); document.body.append(tip);
  }
  if(navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
})();
