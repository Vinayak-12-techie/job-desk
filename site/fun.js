// The fun layer: jokes, toasts, confetti and smooth stage moves. Nothing here touches data.
export const calm = matchMedia('(prefers-reduced-motion: reduce)');
let on = true; try { on = localStorage.getItem('spicy') !== 'off' } catch { }
export const spicy = () => on;
export const setSpicy = v => { on = v; try { localStorage.setItem('spicy', v ? 'on' : 'off') } catch { } };

// Each entry: [18+ line in Hindi, clean line]. Small pop-ups (open, copy, pdf, kit, follow, friend) have no clean version.
const LINES = {
  hero: [
    ['Tera resume itna ghoom chuka hai, itna toh tu Goa mein bhi nahi ghooma.', 'Your resume is getting around. Keep going.'],
    ['Size matter nahi karta. Notice period karta hai.', 'Check your notice period before you apply.'],
    ['Protection zaroori hai. Bina kit ke resume mat daal.', 'Send a tailored kit with every application.'],
    ['HR bola “we’ll get back to you”. Ex ne bhi yahi bola tha.', 'No reply yet? A short follow-up helps.'],
    ['Pachaas jagah muh maarne se achha, ek JD mein andar tak ja.', 'One careful application beats ten quick ones.'],
    ['Itni jaldi mat jhad. Connection note bhi bhejna hai.', 'Apply, then send the connection note.'],
    ['Strong fit aur achha sex, dono kam milte hain. Mile toh turant lapak le.', 'Strong fits go fast. Apply early.'],
    ['Seedha referral mat maang. Pehle thoda foreplay, matlab ek “Hi” bhej.', 'Say hello first, then ask for a referral.'],
    ['Do page ka resume dekh ke kisi ka khada nahi hota. Ek page rakh.', 'One page is enough for your resume.'],
    ['Online assessment se kya darna. Zindagi ne isse zyada li hai.', 'The online assessment is only the first step.'],
    ['Bistar pe na sahi, LinkedIn pe toh active reh.', 'A little LinkedIn activity every day helps.'],
  ],
  applied: [['Itni jaldi ho gaya? Sab yahi bolte hain, “pehli baar hai”.', 'Applied. Follow-up set for 7 days from now.'], ['Daal diya. Ab let ja aur callback ka wait kar.', 'Applied. Good luck.'], ['Ho gaya. Tujhe bhi maza aaya?', 'Applied. Nice work.'], ['Ek round aur? Stamina dikha.', 'Applied. One more?']],
  interview: [['Interview aa gaya! Pant pehen ke baithna, camera ka bharosa nahi.', 'Interview! Great work.'], ['Woh tujhe dekhna chahte hain. Kapde pehen ke, kamine.', 'They want to meet you. Well done.']],
  offer: [['OFFER! Aaj raat ki daaru teri taraf se, saale.', 'An offer! Congratulations.']],
  rejected: [['Unka nuksaan. Bhaad mein jaayein, next!', 'Their loss. On to the next one.'], ['Kat gaya tera. Koi na, market mein aur bhi hain.', 'It happens to everyone. Next one.'], ['Dikkat tujh mein nahi, unke budget mein hai. Chhota hai. Bahut chhota.', 'Marked. The next one is out there.']],
  skip: [['Left swipe. Standards hain bhai ke.', 'Skipped.'], ['Tere type ki nahi thi? Sahi hai, aage badh.', 'Skipped.']],
  dry: [['Sookha pada hai.', 'Nothing new right now.'], ['Aaj kuch nahi mila. Haath se kaam chala le.', 'Nothing new right now.']],
  follow: [['Yaad dila diya. Thoda desperate lagna chalta hai.', 'Next follow-up in 7 days.'], ['Ek baar mein kaun maanta hai. 7 din baad phir try kar.', 'Next follow-up in 7 days.']],
  open: [['Aankhon se kapde mat utaar. JD padh.'], ['Sirf dekhne se kuch nahi hoga. Apply kar.'], ['Bas dekh raha hai ya kuch karega bhi?'], ['Dheere dheere scroll kar, maza aayega.']],
  kit: [['Kit taiyaar. Ab protection ke saath ja.'], ['Saj-dhaj ke ready hai. Ab bhej bhi de.']],
  copy: [['Copy ho gaya. HR ko bhejna, ex ko nahi.'], ['Naam badal lena, warna izzat jaayegi.'], ['Utha liya. Ab sahi jagah daalna.']],
  pdf: [['Ek page, tight aur sexy.'], ['Resume nikal gaya. Ab andar bhejne ki baari.']],
  friend: [['Dost ki desk mein taank-jhaank? Sharam kar.'], ['Apna kaam kar le pehle, doosre ka baad mein dekhna.']],
};
const MOOD = { applied: 'wink', interview: 'party', offer: 'party', rejected: 'sad', skip: 'wink', open: 'wink', kit: 'happy', copy: 'happy', pdf: 'wink', friend: 'shock', follow: 'happy', hero: 'wink' };
const last = {};
export function line(k) {
  const l = LINES[k]; let i = Math.floor(Math.random() * l.length); if (l.length > 1 && i === last[k]) i = (i + 1) % l.length;
  last[k] = i; return l[i][on ? 0 : 1];
}

const NS = 'http://www.w3.org/2000/svg';
/** Cutting, the chai glass. Its face depends on the mood. */
function chai(mood) {
  const v = document.createElementNS(NS, 'svg'); v.setAttribute('viewBox', '0 0 80 104'); v.setAttribute('aria-hidden', 'true'); v.setAttribute('class', 'chai ' + mood);
  const p = (d, fill, line, cls) => { const e = document.createElementNS(NS, 'path'); e.setAttribute('d', d); e.setAttribute('fill', fill || 'none'); if (line) { e.setAttribute('stroke', line); e.setAttribute('stroke-width', 3.5); e.setAttribute('stroke-linecap', 'round'); e.setAttribute('stroke-linejoin', 'round') } if (cls) e.setAttribute('class', cls); v.append(e) }, K = '#3a1c0c';
  p('M30 20q-6-6 0-11t0-9', '', '#ffffffb0', 'steam'); p('M48 20q-6-6 0-11t0-9', '', '#ffffffb0', 'steam s2');
  p('M12 26H68L60 100H20Z', '#e9f6f0'); p('M14.5 38H65.5L59 96H21Z', '#d98a45'); p('M52 38H65.5L59 96H49Z', '#bd6f30'); p('M14.5 38H65.5L65 43H15Z', '#f3c08a');
  if (mood === 'party') { p('M25 60q5-7 10 0M45 60q5-7 10 0', '', K); p('M28 70H52Q50 86 40 86T28 70Z', K); p('M34 81q6-5 12 0q-6 6-12 0Z', '#ff6f59') }
  else if (mood === 'sad') { p('M27 56v6M53 56v6', '', K); p('M31 82q9-9 18 0', '', K); p('M53 68q-5 8 0 9t0-9Z', '#8fd3ff', '', 'tear') }
  else if (mood === 'shock') { p('M28 54v8M52 54v8', '', K); p('M40 70a5 6 0 1 0 .1 0Z', K) }
  else if (mood === 'wink') { p('M28 55v8M46 59h10', '', K); p('M29 72q12 12 22-2', '', K) }
  else { p('M28 55v8M52 55v8', '', K); p('M29 71q11 12 22 0', '', K) }
  return v;
}
let timer, held = false, at = null;
addEventListener('pointerdown', e => { at = [e.clientX, e.clientY] }, true);
function show(text, mood, undo, ms) {
  const box = document.getElementById('toasts'), t = document.createElement('div'), s = document.createElement('span'); t.className = 'toast' + (mood ? ' fun ' + mood : ''); s.textContent = text;
  const end = () => { held = false; t.remove() }; clearTimeout(timer); held = !!undo;
  if (mood) t.append(chai(mood)); t.append(s);
  if (undo) { const b = document.createElement('button'); b.type = 'button'; b.textContent = 'Undo'; b.onclick = () => { end(); undo() }; t.append(b) }
  box.replaceChildren(t); timer = setTimeout(end, ms);
}
/** A message with an optional Undo. With jokes on, the chai glass says it. */
export const toast = (text, undo, kind) => show(text, on && MOOD[kind], undo, 7000);
/** A short pop-up for small clicks. `odds` keeps it from showing every time. It never covers an Undo. */
export function quip(kind, odds = 1) {
  if (!on || held || Math.random() > odds) return;
  show(line(kind), MOOD[kind], null, 3800); if (at) confetti(14, ...at);
}

export function confetti(n = 90, px, py) {
  if (calm.matches) return;
  const c = document.createElement('canvas'), x = c.getContext('2d'), k = px == null ? 1 : .45; c.className = 'confetti'; c.width = innerWidth; c.height = innerHeight; document.body.append(c);
  const col = ['#b8f5d0', '#ff6f59', '#ffd23f', '#ffffff', '#2fa36b'], P = Array.from({ length: n }, (_, i) => ({ x: px ?? c.width / 2, y: py ?? c.height * .35, a: Math.random() * 7, vx: (Math.random() - .5) * 16 * k, vy: (-Math.random() * 13 - 3) * k, c: col[i % 5], s: 5 + Math.random() * 7 }));
  let f = 0; (function step() {
    x.clearRect(0, 0, c.width, c.height);
    for (const p of P) { p.x += p.vx; p.y += p.vy; p.vy += .42; p.vx *= .985; p.a += .16; x.save(); x.translate(p.x, p.y); x.rotate(p.a); x.fillStyle = p.c; x.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2); x.restore() }
    if (++f < 130 * k) requestAnimationFrame(step); else c.remove();
  })();
}

/** Redraws with a smooth change. The dot and card of `id` travel to their new place. */
export function glide(draw, id) {
  if (!document.startViewTransition || calm.matches || document.hidden) return draw();
  const name = v => { if (id) for (const p of ['dot', 'job']) { const e = document.querySelector(`[data-${p}="${CSS.escape(id)}"]`); if (e) e.style.viewTransitionName = v && p + '-moving' } };
  name('1'); const t = document.startViewTransition(() => { draw(); name('1') }); t.finished.finally(() => name('')); t.ready.catch(() => { });
}
