const pencil = document.querySelector('.editor-heading a');

function updatePencil() {
  try {
    pencil.hidden = localStorage.getItem('portfolio-editor') !== '1';
  } catch {
    pencil.hidden = true;
  }
}

window.addEventListener('pageshow', updatePencil);
window.addEventListener('storage', updatePencil);
