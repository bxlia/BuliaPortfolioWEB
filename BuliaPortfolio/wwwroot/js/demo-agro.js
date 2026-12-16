// Демо «АгроТех»: появление блоков, счётчики, мягкий параллакс
// фото в арке и демо-ответ формы.

(() => {
    "use strict";

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const header = document.querySelector("[data-header]");

    function onScroll() {
        if (header) header.classList.toggle("is-stuck", (window.scrollY || 0) > 18);

        if (!reduceMotion) {
            const arch = document.querySelector("[data-parallax]");
            if (arch) {
                const rect = arch.getBoundingClientRect();
                const offset = Math.max(-34, Math.min(34, rect.top * -0.07));
                arch.style.setProperty("--ag-parallax", `${offset.toFixed(1)}px`);
            }
        }
    }

    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();

    // ---------- Появление при прокрутке ----------
    const reveals = Array.from(document.querySelectorAll(".ag-reveal"));
    const counters = Array.from(document.querySelectorAll("[data-count]"));

    function animateCounter(el) {
        if (el.dataset.done === "1") return;
        el.dataset.done = "1";

        const target = Number(el.dataset.count) || 0;
        if (reduceMotion || !target) {
            el.textContent = String(target);
            return;
        }

        const start = performance.now();
        function frame(now) {
            const t = Math.min(1, (now - start) / 950);
            el.textContent = String(Math.round(target * (1 - Math.pow(1 - t, 3))));
            if (t < 1) requestAnimationFrame(frame);
        }
        requestAnimationFrame(frame);
    }

    if (!("IntersectionObserver" in window) || reduceMotion) {
        reveals.forEach(el => el.classList.add("is-in"));
        counters.forEach(animateCounter);
    } else {
        const revealObserver = new IntersectionObserver(entries => {
            entries.forEach(entry => {
                if (!entry.isIntersecting) return;
                entry.target.classList.add("is-in");
                revealObserver.unobserve(entry.target);
            });
        }, { threshold: 0.12, rootMargin: "0px 0px -6% 0px" });

        reveals.forEach(el => revealObserver.observe(el));

        const counterObserver = new IntersectionObserver(entries => {
            entries.forEach(entry => {
                if (!entry.isIntersecting) return;
                animateCounter(entry.target);
                counterObserver.unobserve(entry.target);
            });
        }, { threshold: 0.6 });

        counters.forEach(el => counterObserver.observe(el));
    }

    // ---------- Демо-форма ----------
    const form = document.querySelector("[data-form]");
    if (form) {
        const note = form.querySelector("[data-form-note]");
        const defaultNote = note ? note.textContent.trim() : "";

        form.addEventListener("submit", event => {
            event.preventDefault();

            const name = form.querySelector("#ag-name");
            const phone = form.querySelector("#ag-phone");
            const task = form.querySelector("#ag-task");
            const fields = [name, phone, task];

            fields.forEach(field => field.removeAttribute("aria-invalid"));
            const empty = fields.filter(field => !field.value.trim());

            if (empty.length) {
                form.classList.add("is-error");
                empty.forEach(field => field.setAttribute("aria-invalid", "true"));
                empty[0].focus();
                if (note) note.textContent = "Заполните имя, телефон и опишите, что нужно подобрать.";
                return;
            }

            form.classList.remove("is-error");
            form.classList.add("is-sent");
            if (note) note.textContent = "Демо-форма: заявка никуда не отправлена. На рабочем сайте она уходит на почту и в мессенджер.";
            form.reset();

            window.setTimeout(() => {
                form.classList.remove("is-sent");
                if (note) note.textContent = defaultNote;
            }, 6000);
        });
    }
})();
