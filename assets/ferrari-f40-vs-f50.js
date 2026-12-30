/* Native dialog enhancement. The image links also work without JavaScript. */
(() => {
  const dialog = document.querySelector('#light');
  if (!dialog || !dialog.showModal) return;
  const pictures = Array.from(document.querySelectorAll('.openphoto'));
  const image = document.createElement('img');
  dialog.prepend(image);
  const caption = dialog.querySelector('p');
  let current = 0;
  function show(index) {
    current = (index + pictures.length) % pictures.length;
    const target = pictures[current];
    image.src = target.href;
    image.alt = target.querySelector('img').alt;
    caption.textContent = (current + 1) + ' / ' + pictures.length + ' · ' + image.alt;
  }
  pictures.forEach((link,i) => link.addEventListener('click', event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button !== 0) return;
    event.preventDefault();
    show(i);
    dialog.showModal();
  }));
  dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close(); });
  dialog.querySelector('#exit').addEventListener('click', () => dialog.close());
  dialog.querySelector('#prev').addEventListener('click', () => show(current - 1));
  dialog.querySelector('#next').addEventListener('click', () => show(current + 1));
  dialog.addEventListener('keydown', event => {
    if (event.key === 'ArrowRight') show(current + 1);
    if (event.key === 'ArrowLeft') show(current - 1);
  });
})();
