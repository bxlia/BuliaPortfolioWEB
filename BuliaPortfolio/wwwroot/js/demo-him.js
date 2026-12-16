// Демо «Химпоставка»: фильтр каталога, появление блоков,
// счётчики, параллакс иллюстрации и демо-ответ формы.

(() => {
    "use strict";

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const header = document.querySelector("[data-header]");

    function onScroll() {
        if (header) header.classList.toggle("is-stuck", (window.scrollY || 0) > 16);

        if (!reduceMotion) {
            const fig = document.querySelector("[data-parallax]");
            if (fig) {
                const rect = fig.getBoundingClientRect();
                const offset = Math.max(-26, Math.min(26, rect.top * -0.05));
                fig.style.setProperty("--hm-parallax", `${offset.toFixed(1)}px`);
            }
        }
    }

    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();

    // ---------- Появление при прокрутке ----------
    const reveals = Array.from(document.querySelectorAll(".hm-reveal"));

    if (!("IntersectionObserver" in window) || reduceMotion) {
        reveals.forEach(el => el.classList.add("is-in"));
        document.querySelectorAll("[data-count]").forEach(el => { el.textContent = el.dataset.count; });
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

    function startCounters(root) {
        const targets = [];
        if (root.matches?.("[data-count]")) targets.push(root);
        root.querySelectorAll?.("[data-count]").forEach(el => targets.push(el));
        targets.forEach(animate);
    }

    function animate(el) {
        if (el.dataset.done === "1") return;
        el.dataset.done = "1";

        const target = Number(el.dataset.count) || 0;
        if (reduceMotion || !target) {
            el.textContent = String(target);
            return;
        }

        const start = performance.now();
        function frame(now) {
            const t = Math.min(1, (now - start) / 850);
            el.textContent = String(Math.round(target * (1 - Math.pow(1 - t, 3))));
            if (t < 1) requestAnimationFrame(frame);
        }
        requestAnimationFrame(frame);
    }

    if (("IntersectionObserver" in window) && !reduceMotion) {
        const counterObserver = new IntersectionObserver(entries => {
            entries.forEach(entry => {
                if (!entry.isIntersecting) return;
                animate(entry.target);
                counterObserver.unobserve(entry.target);
            });
        }, { threshold: 0.6 });
        document.querySelectorAll("[data-count]").forEach(el => counterObserver.observe(el));
    }

    // ---------- Фильтр каталога ----------
    const filterButtons = Array.from(document.querySelectorAll("[data-filter]"));
    const cards = Array.from(document.querySelectorAll("[data-cat]"));
    const catalogNote = document.querySelector("[data-catalog-note]");
    const noteDefault = catalogNote ? catalogNote.textContent.trim() : "";

    const noteByFilter = {
        all: noteDefault,
        water: "Водоподготовка: коагулянты и флокулянты. Фасовка 25 кг и биг-бэг.",
        auto: "Автохимия: омыватели, антифризы, очистители. Возможна фасовка под вашу марку.",
        utility: "Для ЖКХ: концентраты для уборки подъездов и территорий."
    };

    let filterTimer = 0;

    function applyFilter(name) {
        filterButtons.forEach(button => {
            const active = button.dataset.filter === name;
            button.classList.toggle("is-active", active);
            button.setAttribute("aria-selected", String(active));
        });

        cards.forEach(card => {
            const match = name === "all" || card.dataset.cat === name;
            card.classList.add("is-dim");
            window.clearTimeout(card._filterTimer);
            card._filterTimer = window.setTimeout(() => {
                card.hidden = !match;
                card.classList.remove("is-dim");
            }, reduceMotion ? 0 : 140);
        });

        if (catalogNote) {
            window.clearTimeout(filterTimer);
            filterTimer = window.setTimeout(() => {
                catalogNote.textContent = noteByFilter[name] || noteDefault;
            }, reduceMotion ? 0 : 140);
        }
    }

    filterButtons.forEach(button => {
        button.addEventListener("click", () => applyFilter(button.dataset.filter));
    });

    // ---------- Демо-форма ----------
    const form = document.querySelector("[data-form]");
    if (form) {
        const note = form.querySelector("[data-form-note]");
        const defaultNote = note ? note.textContent.trim() : "";

        form.addEventListener("submit", event => {
            event.preventDefault();

            const company = form.querySelector("#hm-company");
            const contact = form.querySelector("#hm-contact");
            const need = form.querySelector("#hm-need");
            const fields = [company, contact, need];

            fields.forEach(field => field.removeAttribute("aria-invalid"));
            const empty = fields.filter(field => !field.value.trim());

            if (empty.length) {
                form.classList.add("is-error");
                empty.forEach(field => field.setAttribute("aria-invalid", "true"));
                empty[0].focus();
                if (note) note.textContent = "Укажите компанию, контакт и что требуется.";
                return;
            }

            form.classList.remove("is-error");
            form.classList.add("is-sent");
            if (note) note.textContent = "Демо-форма: запрос никуда не отправлен. На рабочем сайте он уходит на почту и в мессенджер.";
            form.reset();

            window.setTimeout(() => {
                form.classList.remove("is-sent");
                if (note) note.textContent = defaultNote;
            }, 6000);
        });
    }
})();
