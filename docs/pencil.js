function updatePencil() {
  let visible = false;
  try {
    visible = localStorage.getItem('portfolio-editor') === '1';
  } catch {
    // Keep shortcuts hidden when storage is blocked.
  }
  for (const pencil of document.querySelectorAll('.editor-heading a')) pencil.hidden = !visible;
}

window.addEventListener('pageshow', updatePencil);
document.addEventListener('pagechange', updatePencil);
window.addEventListener('storage', updatePencil);
