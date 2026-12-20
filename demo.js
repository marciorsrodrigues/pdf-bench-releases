const byId = id => document.getElementById(id);
const pages = byId('pages');
const original = [...pages.children];
const angles = [0, 0, 0];
let current = original[1];
let drag;

function refresh() {
  const pt = document.documentElement.lang === 'pt-PT';
  const position = [...pages.children].indexOf(current);
  for (const [index, sheet] of [...pages.children].entries()) {
    const angle = angles[sheet.dataset.id];
    sheet.setAttribute('aria-pressed', String(sheet === current));
    sheet.querySelector('.number').textContent = index + 1;
    const label = sheet.querySelector('strong').textContent;
    sheet.lang = pt ? "pt-PT" : "en";
    sheet.setAttribute('aria-label', (pt ? 'Página ' : 'Page ') + (index + 1) + ', ' + label + ', ' + angle + '°');
    sheet.querySelector('.paper').style.transform = 'rotate(' + angle + 'deg) scale(' + (angle % 180 ? 0.75 : 1) + ')';
  }
  byId('left').disabled = position === 0;
  byId('right').disabled = position === original.length - 1;
  byId('reset').disabled = original.every((sheet,i) => sheet === pages.children[i] && !angles[i]) && current === original[1];
  byId('position').textContent = (pt ? 'Página ' : 'Page ') + (position + 1) + ' / ' + original.length;
}

function arrange(order) {
  const animate = pages.animate && !matchMedia("(prefers-reduced-motion: reduce)").matches;
  const before = animate && order.map(sheet => sheet.getBoundingClientRect().left);
  pages.replaceChildren(...order);
  if (!animate) return;
  for (const [i,sheet] of order.entries()) {
    const dx = before[i] - sheet.getBoundingClientRect().left;
    if (dx) sheet.animate([{transform:"translateX(" + dx + "px)"},{transform:"translateX(0)"}],
      {duration:260, easing:"cubic-bezier(.2,.8,.2,1)"});
  }
}

function move(destination) {
  const order = [...pages.children];
  if (destination < 0 || destination >= order.length) return;
  const from = order.indexOf(current);
  if (from !== destination) {
    order.splice(from, 1);
    order.splice(destination, 0, current);
    arrange(order);
  }
  refresh();
}
byId('left').onclick = () => move([...pages.children].indexOf(current) - 1);
byId('right').onclick = () => move([...pages.children].indexOf(current) + 1);
byId('rotate').onclick = () => {
  const id = current.dataset.id;
  angles[id] = (angles[id] + 90) % 360;
  refresh();
};
byId('reset').onclick = () => {
  angles.fill(0);
  current = original[1];
  arrange(original);
  refresh();
};
function finishDrag(event, commit) {
  if (!drag || drag.pointer !== event.pointerId) return;
  const { sheet, target, pointer } = drag;
  drag = null;
  if (sheet.hasPointerCapture(pointer)) sheet.releasePointerCapture(pointer);
  sheet.style.transform = '';
  sheet.classList.remove('dragging');
  for (const item of original) item.classList.remove('target');
  if (commit && target !== sheet) move([...pages.children].indexOf(target));
}
for (const sheet of original) {
  sheet.onclick = () => { current = sheet; refresh(); };
  sheet.onpointerdown = e => {
    if (e.button !== 0 || !e.isPrimary || drag) return;
    current = sheet;
    refresh();
    drag = {sheet, target:sheet, pointer:e.pointerId, x:e.clientX, boxes:original.map(s => s.getBoundingClientRect())};
    sheet.setPointerCapture(e.pointerId);
  };
  sheet.onpointermove = e => {
    if (!drag || drag.pointer !== e.pointerId || drag.sheet !== sheet) return;
    const distance = e.clientX - drag.x;
    if (Math.abs(distance) < 4 && !sheet.classList.contains('dragging')) return;
    sheet.classList.add('dragging');
    sheet.style.transform = 'translateX(' + distance + 'px)';
    const target = original.find((_,i) => e.clientX >= drag.boxes[i].left && e.clientX <= drag.boxes[i].right);
    drag.target = target || sheet;
    for (const item of original) item.classList.toggle('target', item !== sheet && item === target);
  };
  sheet.onpointerup = e => finishDrag(e,true);
  sheet.onpointercancel = sheet.onlostpointercapture = e => finishDrag(e,false);
  sheet.onkeydown = e => {
    if (!['ArrowLeft','ArrowRight'].includes(e.key)) return;
    e.preventDefault();
    current = sheet;
    move([...pages.children].indexOf(sheet) + (e.key === 'ArrowLeft' ? -1 : 1));
    sheet.focus();
  };
}
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && drag) finishDrag({pointerId:drag.pointer},false);
});
refresh();
