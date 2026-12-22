// Ponte tra il gioco (pagine web) e le app installate (Android con WebView, Windows e Mac con Electron)
(() => {
  const AND = window.SposAndroid, DESK = window.sposDesk;
  window.SPOS_APP = AND ? 'android' : DESK ? DESK.os : '';
  if (AND) window.close = () => AND.close();
  // musiche: caricate per intero, cosi' il giro continuo funziona anche dai file interni all'app
  const N = window.Audio;
  window.Audio = function (u) {
    const a = new N(); if (!u) return a;
    let want = false; const play = a.play.bind(a), pause = a.pause.bind(a);
    const rd = fetch(u).then(r => r.blob()).then(b => { a.src = URL.createObjectURL(b); if (want) return play(); }).catch(() => {});
    a.play = () => { want = true; return a.src ? play() : rd; }; a.pause = () => { want = false; pause(); }; return a;
  };
  // file da salvare (registri, video, campionati, carriere): su Android vanno in Download
  if (AND) {
    const click = HTMLAnchorElement.prototype.click;
    HTMLAnchorElement.prototype.click = function () {
      if (!this.download || !/^blob:/.test(this.href)) return click.call(this);
      const name = this.download;
      fetch(this.href).then(r => r.blob()).then(async b => {
        const id = AND.saveBegin(name, (b.type || 'application/octet-stream').split(';')[0]); if (!id) return;
        const S = 768 * 1024;
        for (let i = 0; i < b.size; i += S) {
          const u = new Uint8Array(await b.slice(i, i + S).arrayBuffer()); let t = '';
          for (let k = 0; k < u.length; k += 8192) t += String.fromCharCode.apply(null, u.subarray(k, k + 8192));
          if (!AND.saveChunk(id, btoa(t))) break;
        }
        AND.saveEnd(id);
      }).catch(e => console.error('salvataggio', e));
    };
    window.__indietro = () => { for (const t of ['keydown', 'keyup']) { const e = new KeyboardEvent(t, { code: 'Escape', key: 'Escape', bubbles: true, cancelable: true }); (document.activeElement || document.body).dispatchEvent(e); } };
  }
  if (DESK) { // dopo una finestra di conferma la tastiera deve tornare al gioco
    for (const k of ['confirm', 'alert']) { const f = window[k].bind(window); window[k] = m => { const r = f(m); DESK.refocus(); return r; }; }
  }
  // domanda con testo (nome del salvataggio)
  window.SPOS_PROMPT = (title, def) => new Promise(ok => {
    const d = document.createElement('div'); d.style.cssText = 'position:fixed;inset:0;z-index:99;background:rgba(0,0,0,.6);display:flex;align-items:center;justify-content:center';
    d.innerHTML = '<div style="background:#10260e;border:3px solid #ffe94a;border-radius:10px;padding:16px;width:min(460px,86vw)"><div style="color:#ffe94a;font-weight:bold;margin-bottom:10px"></div><input type="text" maxlength="60" style="width:100%;box-sizing:border-box;font:16px sans-serif;padding:8px;border-radius:6px;border:0;user-select:text;-webkit-user-select:text"><div style="text-align:right;margin-top:12px"><button style="font:bold 15px sans-serif;padding:9px 16px;border-radius:7px;border:2px solid #ffe94a;background:#1c3a17;color:#fff">Annulla</button> <button style="font:bold 15px sans-serif;padding:9px 16px;border-radius:7px;border:2px solid #ffe94a;background:#ffe94a;color:#111">OK</button></div></div>';
    const t = d.querySelector('div div'), i = d.querySelector('input'), [no, si] = d.querySelectorAll('button'); t.textContent = title; i.value = def || '';
    const end = v => { d.remove(); ok(v); };
    for (const ev of ['keydown', 'keyup']) d.addEventListener(ev, e => { e.stopPropagation(); if (ev === 'keydown' && e.key === 'Enter') { e.preventDefault(); end(i.value); } if (ev === 'keydown' && e.key === 'Escape') { e.preventDefault(); end(null); } });
    no.onclick = () => end(null); si.onclick = () => end(i.value); document.body.appendChild(d); i.focus(); i.select();
  });
})();
