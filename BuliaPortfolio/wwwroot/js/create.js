/* ==========================================================
   Bulynx — страница «Что создаю»
   Переключатель «Сайт / Бот / ИИ»: ARIA, клавиатура,
   подчёркивание-индикатор и hash-ссылки (#site, #bot, #ai).
   ========================================================== */

(() => {
    const tabs = document.querySelector('.c-tabs');
    if (!tabs) return;

    const buttons = Array.from(tabs.querySelectorAll('[data-tab]'));
    const panels = Array.from(document.querySelectorAll('[data-panel]'));
    const valid = new Set(buttons.map(button => button.dataset.tab));

    function activate(name, options = {}) {
        if (!valid.has(name)) return;

        buttons.forEach(button => {
            const isActive = button.dataset.tab === name;
            button.classList.toggle('is-active', isActive);
            button.setAttribute('aria-selected', String(isActive));
            button.tabIndex = isActive ? 0 : -1;
        });

        panels.forEach(panel => {
            const isActive = panel.dataset.panel === name;
            panel.hidden = !isActive;
            panel.classList.toggle('is-active', isActive);
        });

        tabs.dataset.active = name;

        if (options.hash) {
            const url = new URL(window.location.href);
            url.hash = name;
            window.history.replaceState(null, '', url.toString());
        }
    }

    buttons.forEach(button => {
        button.addEventListener('click', () => {
            activate(button.dataset.tab, { hash: true });
        });

        button.addEventListener('keydown', event => {
            const index = buttons.indexOf(button);
            let next = -1;

            if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
                next = (index + 1) % buttons.length;
            } else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
                next = (index - 1 + buttons.length) % buttons.length;
            } else if (event.key === 'Home') {
                next = 0;
            } else if (event.key === 'End') {
                next = buttons.length - 1;
            }

            if (next >= 0) {
                event.preventDefault();
                const target = buttons[next];
                target.focus();
                activate(target.dataset.tab, { hash: true });
            }
        });
    });

    const initial = (window.location.hash || '').replace('#', '').toLowerCase();
    activate(valid.has(initial) ? initial : 'site');

    window.addEventListener('hashchange', () => {
        const name = (window.location.hash || '').replace('#', '').toLowerCase();
        if (valid.has(name)) activate(name);
    });
})();
