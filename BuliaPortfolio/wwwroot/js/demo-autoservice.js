// Демо «МоторСервис»: прогресс прокрутки, появление блоков,
// счётчики, лёгкий параллакс фото и демо-ответ формы.

(() => {
    "use strict";

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const header = document.querySelector("[data-header]");
    const progress = document.querySelector(".as-progress");

    // ---------- Шапка и полоса прогресса ----------
    function onScroll() {
        const y = window.scrollY || 0;
        if (header) header.classList.toggle("is-stuck", y > 24);

        if (progress) {
            const max = document.documentElement.scrollHeight - window.innerHeight;
            const ratio = max > 0 ? Math.max(0, Math.min(1, y / max)) : 0;
            progress.style.setProperty("--as-progress", ratio.toFixed(4));
        }

        if (!reduceMotion) {
            const frame = document.querySelector("[data-parallax]");
            if (frame) {
                const rect = frame.getBoundingClientRect();
                const offset = Math.max(-40, Math.min(40, rect.top * -0.08));
                frame.style.setProperty("--as-parallax", `${offset.toFixed(1)}px`);
            }
        }
    }

    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();

    // ---------- Появление блоков ----------
    const reveals = Array.from(document.querySelectorAll(".as-reveal"));

    function showAll() {
        reveals.forEach(el => el.classList.add("is-in"));
    }

    if (!("IntersectionObserver" in window) || reduceMotion) {
        showAll();
    } else {
        const observer = new IntersectionObserver(entries => {
            entries.forEach(entry => {
                if (!entry.isIntersecting) return;
                entry.target.classList.add("is-in");
                startCounters(entry.target);
                observer.unobserve(entry.target);
            });
        }, { threshold: 0.14, rootMargin: "0px 0px -6% 0px" });

        reveals.forEach(el => observer.observe(el));
    }

    // ---------- Счётчики ----------
    const counters = Array.from(document.querySelectorAll("[data-count]"));

    function animateCounter(el) {
        if (el.dataset.done === "1") return;
        el.dataset.done = "1";

        const target = Number(el.dataset.count) || 0;
        if (reduceMotion || target === 0) {
            el.textContent = String(target);
            return;
        }

        const duration = 900;
        const start = performance.now();

        function frame(now) {
            const t = Math.min(1, (now - start) / duration);
            const eased = 1 - Math.pow(1 - t, 3);
            el.textContent = String(Math.round(target * eased));
            if (t < 1) requestAnimationFrame(frame);
        }

        requestAnimationFrame(frame);
    }

    function startCounters(root) {
        if (root.matches && root.matches("[data-count]")) animateCounter(root);
        root.querySelectorAll?.("[data-count]").forEach(animateCounter);
    }

    if (!("IntersectionObserver" in window) || reduceMotion) {
        counters.forEach(animateCounter);
    } else {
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
        const defaultNote = note ? note.textContent : "";

        form.addEventListener("submit", event => {
            event.preventDefault();

            const name = form.querySelector("#as-name");
            const phone = form.querySelector("#as-phone");
            const car = form.querySelector("#as-car");
            const missing = [name, phone, car].filter(field => !field.value.trim());

            if (missing.length) {
                form.classList.add("is-error");
                missing[0].focus();
                if (note) note.textContent = "Заполните имя, телефон и опишите, что нужно сделать.";
                return;
            }

            form.classList.remove("is-error");
            form.classList.add("is-sent");
            if (note) note.textContent = "Демо-форма: заявка никуда не отправлена. На рабочем сайте она уходит владельцу в мессенджер и на почту.";
            form.reset();

            window.setTimeout(() => {
                form.classList.remove("is-sent");
                if (note) note.textContent = defaultNote;
            }, 6000);
        });
    }
})();
