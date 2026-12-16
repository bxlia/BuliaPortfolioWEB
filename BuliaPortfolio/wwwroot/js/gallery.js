/* ==========================================================
   Bulynx — галереи в карточках работ
   Листание кадров кнопками, с клавиатуры и свайпом.
   ========================================================== */

(() => {
    const galleries = Array.from(document.querySelectorAll('[data-gallery]'));
    if (!galleries.length) return;

    galleries.forEach(gallery => {
        const count = Number(gallery.dataset.galleryCount) || 0;
        if (count < 2) return;

        const slides = Array.from(gallery.querySelectorAll('.work-slide'));
        const counter = gallery.querySelector('[data-gallery-counter]');
        const prev = gallery.querySelector('[data-gallery-prev]');
        const next = gallery.querySelector('[data-gallery-next]');
        let index = 0;

        function show(target) {
            index = (target + count) % count;
            gallery.dataset.index = String(index);
            gallery.style.setProperty('--work-index', String(index));

            slides.forEach((slide, number) => {
                slide.setAttribute('aria-hidden', String(number !== index));
            });

            if (counter) {
                counter.textContent = `${index + 1} / ${count}`;
            }
        }

        prev?.addEventListener('click', () => show(index - 1));
        next?.addEventListener('click', () => show(index + 1));

        gallery.addEventListener('keydown', event => {
            if (event.key === 'ArrowLeft') {
                event.preventDefault();
                show(index - 1);
            } else if (event.key === 'ArrowRight') {
                event.preventDefault();
                show(index + 1);
            }
        });

        // Свайп по изображению на телефоне.
        let startX = null;
        let startY = null;

        gallery.addEventListener('pointerdown', event => {
            if (event.pointerType === 'mouse') return;
            startX = event.clientX;
            startY = event.clientY;
        }, { passive: true });

        gallery.addEventListener('pointerup', event => {
            if (startX === null) return;
            const dx = event.clientX - startX;
            const dy = event.clientY - startY;
            startX = null;
            startY = null;

            if (Math.abs(dx) > 42 && Math.abs(dx) > Math.abs(dy)) {
                show(index + (dx < 0 ? 1 : -1));
            }
        }, { passive: true });

        gallery.addEventListener('pointercancel', () => {
            startX = null;
            startY = null;
        }, { passive: true });

        show(0);
    });
})();
