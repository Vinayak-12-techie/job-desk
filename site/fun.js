// The fun layer: jokes, toasts, confetti and smooth stage moves. Nothing here touches data.
export const calm = matchMedia('(prefers-reduced-motion: reduce)');
let on = true; try { on = localStorage.getItem('spicy') !== 'off' } catch { }
export const spicy = () => on;
export const setSpicy = v => { on = v; try { localStorage.setItem('spicy', v ? 'on' : 'off') } catch { } };

const LINES = {
  hero: [
    ['Your resume has seen more action this week than you have.', 'Your resume is getting around. Keep going.'],
    ['Size doesn’t matter. Your notice period does.', 'Check your notice period before you apply.'],
    ['Use protection. Never send a resume without a tailored kit.', 'Send a tailored kit with every application.'],
    ['HR said “we’ll get back to you”. So did your ex.', 'No reply yet? A short follow-up helps.'],
    ['Go deep on one job description instead of sliding into fifty.', 'One careful application beats ten quick ones.'],
    ['Don’t finish early. Send the connection note as well.', 'Apply, then send the connection note.'],
    ['Strong fits are like good sex: rare, and somebody else is getting it first. Apply early.', 'Strong fits go fast. Apply early.'],
    ['Foreplay, but for recruiters: a short note before the referral ask.', 'Say hello first, then ask for a referral.'],
    ['Nobody gets off on a two-page resume. Keep it to one.', 'One page is enough for your resume.'],
    ['You’ve been screwed by worse than an online assessment.', 'The online assessment is only the first step.'],
  ],
  applied: [['Done already? They all say that.', 'Applied. Follow-up set for 7 days from now.'], ['It’s in. Now lie back and wait for the callback.', 'Applied. Good luck.'], ['Sent. Was it good for you too?', 'Applied. One more?']],
  interview: [['Interview! Trousers on, at least for round one.', 'Interview! Great work.'], ['They want to see you. Keep your clothes on.', 'They want to meet you. Well done.']],
  offer: [['OFFER! Get on top of that paperwork. Drinks are on you.', 'An offer! Congratulations.']],
  rejected: [['Their loss. Screw them, next.', 'Their loss. On to the next one.'], ['It’s not you, it’s their budget. Still a dick move.', 'It happens to everyone. Next one.'], ['Dumped. Play one sad song, then apply to two more.', 'Marked. The next one is out there.']],
  skip: [['Swiped left.', 'Skipped.'], ['Not your type. Fair.', 'Skipped.']],
  dry: [['Dry spell.', 'Nothing new right now.'], ['Nothing new to get excited about.', 'Nothing new right now.']],
};
const last = {};
export function line(k) {
  const l = LINES[k]; let i = Math.floor(Math.random() * l.length); if (l.length > 1 && i === last[k]) i = (i + 1) % l.length;
  last[k] = i; return l[i][on ? 0 : 1];
}

export function toast(text, undo) {
  const box = document.getElementById('toasts'), t = document.createElement('div'), s = document.createElement('span'); t.className = 'toast'; s.textContent = text; t.append(s);
  const end = () => t.remove();
  if (undo) { const b = document.createElement('button'); b.type = 'button'; b.textContent = 'Undo'; b.onclick = () => { end(); undo() }; t.append(b) }
  box.replaceChildren(t); setTimeout(end, 7000);
}

export function confetti(n = 90) {
  if (calm.matches) return;
  const c = document.createElement('canvas'), x = c.getContext('2d'); c.className = 'confetti'; c.width = innerWidth; c.height = innerHeight; document.body.append(c);
  const col = ['#b8f5d0', '#ff6f59', '#ffd23f', '#ffffff', '#2fa36b'], P = Array.from({ length: n }, (_, i) => ({ x: c.width / 2, y: c.height * .35, a: Math.random() * 7, vx: (Math.random() - .5) * 16, vy: -Math.random() * 13 - 3, c: col[i % 5], s: 5 + Math.random() * 7 }));
  let f = 0; (function step() {
    x.clearRect(0, 0, c.width, c.height);
    for (const p of P) { p.x += p.vx; p.y += p.vy; p.vy += .42; p.vx *= .985; p.a += .16; x.save(); x.translate(p.x, p.y); x.rotate(p.a); x.fillStyle = p.c; x.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2); x.restore() }
    if (++f < 130) requestAnimationFrame(step); else c.remove();
  })();
}

/** Redraws with a smooth change. The dot and card of `id` travel to their new place. */
export function glide(draw, id) {
  if (!document.startViewTransition || calm.matches || document.hidden) return draw();
  const name = v => { if (id) for (const p of ['dot', 'job']) { const e = document.querySelector(`[data-${p}="${CSS.escape(id)}"]`); if (e) e.style.viewTransitionName = v && p + '-moving' } };
  name('1'); const t = document.startViewTransition(() => { draw(); name('1') }); t.finished.finally(() => name('')); t.ready.catch(() => { });
}
