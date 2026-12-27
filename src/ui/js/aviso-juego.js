/* Dibuja un aviso y dice cuánto ocupa. Lo llama src/main/avisos.js */
async function ponerAviso(o){
  document.body.replaceChildren(); const e = document.body.appendChild(document.createElement('div')); llenarAviso(e, o); e.classList.add('on');
  await document.fonts.ready; await Promise.all([...e.querySelectorAll('img')].map(i => Promise.race([i.decode().catch(() => i.remove()), new Promise(r => setTimeout(r, 1500))]))); await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
  const r = e.getBoundingClientRect(); return {an:r.width + 60, al:r.height + 60};
}
