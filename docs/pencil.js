const pencils = document.querySelectorAll('.editor-heading a');

function updatePencil() {
  let visible = false;
  try {
    visible = localStorage.getItem('portfolio-editor') === '1';
  } catch {
    // Keep shortcuts hidden when storage is blocked.
  }
  for (const pencil of pencils) pencil.hidden = !visible;
}

window.addEventListener('pageshow', updatePencil);
window.addEventListener('storage', updatePencil);
