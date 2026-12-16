(function () {
    "use strict";

    var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    /* ---------- Шапка: тонкая линия после прокрутки ---------- */
    var header = document.querySelector("[data-header]");

    if (header) {
        var syncHeader = function () {
            header.classList.toggle("is-stuck", window.scrollY > 8);
        };

        syncHeader();
        window.addEventListener("scroll", syncHeader, { passive: true });
    }

    /* ---------- Появление блоков при прокрутке ---------- */
    var reveals = Array.prototype.slice.call(document.querySelectorAll(".ln-reveal"));

    if (reveals.length) {
        if (reduceMotion || !("IntersectionObserver" in window)) {
            reveals.forEach(function (el) { el.classList.add("is-in"); });
        } else {
            var observer = new IntersectionObserver(function (entries) {
                entries.forEach(function (entry) {
                    if (entry.isIntersecting) {
                        entry.target.classList.add("is-in");
                        observer.unobserve(entry.target);
                    }
                });
            }, { threshold: 0.12, rootMargin: "0px 0px -6% 0px" });

            reveals.forEach(function (el) { observer.observe(el); });

            // Если браузер восстановил страницу с прокруткой внизу — показываем всё,
            // что уже находится в зоне видимости.
            reveals.forEach(function (el) {
                var rect = el.getBoundingClientRect();
                if (rect.top < window.innerHeight && rect.bottom > 0) {
                    el.classList.add("is-in");
                    observer.unobserve(el);
                }
            });
        }
    }

    /* ---------- Калькулятор ---------- */
    var calc = document.querySelector(".ln-calc");

    if (!calc) {
        return;
    }

    var totalNode = calc.querySelector("[data-ln-total]");
    var summaryNode = calc.querySelector("[data-ln-summary]");
    var sendLink = calc.querySelector("[data-ln-send]");
    var serviceInputs = Array.prototype.slice.call(calc.querySelectorAll("input[name='ln-service']"));
    var extraInputs = Array.prototype.slice.call(calc.querySelectorAll("input[name='ln-extra']"));

    var SERVICES = {
        site: { price: 15000, name: "Визитка или лендинг", term: "5–7 дней" },
        catalog: { price: 30000, name: "Сайт с каталогом", term: "10–14 дней" },
        fix: { price: 3000, name: "Доработка сайта", term: "срок по задаче" }
    };

    var EXTRAS = {
        panel: { price: 4000, name: "панель заявок" },
        urgent: { percent: 30, name: "срочно" }
    };

    function formatMoney(value) {
        return String(Math.round(value)).replace(/\B(?=(\d{3})+(?!\d))/g, "\u00A0") + "\u00A0₽";
    }

    function chosenService() {
        for (var i = 0; i < serviceInputs.length; i++) {
            if (serviceInputs[i].checked) {
                return serviceInputs[i].value;
            }
        }
        return "site";
    }

    function recalc() {
        var key = chosenService();
        var service = SERVICES[key] || SERVICES.site;
        var base = service.price;
        var extras = [];
        var labels = [];

        extraInputs.forEach(function (input) {
            if (!input.checked) {
                return;
            }

            var extra = EXTRAS[input.value];
            if (!extra) {
                return;
            }

            extras.push(extra);
            labels.push(extra.name);
        });

        var subtotal = base;

        extras.forEach(function (extra) {
            if (extra.price) {
                subtotal += extra.price;
            }
        });

        var total = subtotal;

        extras.forEach(function (extra) {
            if (extra.percent) {
                total += subtotal * (extra.percent / 100);
            }
        });

        // Округляем до сотен, чтобы цифра выглядела опрятно.
        total = Math.round(total / 100) * 100;

        var money = formatMoney(total);
        totalNode.textContent = money;

        var summary = service.name;
        if (labels.length) {
            summary += " + " + labels.join(" + ");
        }
        summary += " · " + service.term;
        summaryNode.textContent = summary;

        if (sendLink) {
            try {
                var url = new URL(sendLink.href);
                url.searchParams.set(
                    "text",
                    "Здравствуйте! Хочу обсудить проект. Ориентир по калькулятору: " +
                    service.name + (labels.length ? " + " + labels.join(" + ") : "") +
                    ", примерно " + money.replace(/\u00A0/g, " ") + "."
                );
                sendLink.href = url.toString();
            } catch (e) {
                /* оставляем ссылку как есть */
            }
        }
    }

    calc.addEventListener("change", function (event) {
        var target = event.target;
        if (target && (target.name === "ln-service" || target.name === "ln-extra")) {
            recalc();
        }
    });

    recalc();
})();
