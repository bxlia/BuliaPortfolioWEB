// Фильтр портфолио: обычные кнопки, без библиотек и анимации.
// Карточки скрываются атрибутом hidden, счётчик обновляется на месте.
(function () {
    "use strict";

    var grid = document.querySelector("[data-portfolio-grid]");

    if (!grid) {
        return;
    }

    var cards = Array.prototype.slice.call(grid.querySelectorAll("[data-cat]"));
    var buttons = Array.prototype.slice.call(document.querySelectorAll("[data-filter]"));
    var counter = document.querySelector("[data-visible-count]");
    var empty = document.querySelector("[data-portfolio-empty]");

    function matches(card, filter) {
        if (filter === "all") {
            return true;
        }

        var categories = " " + (card.getAttribute("data-cat") || "") + " ";
        return categories.indexOf(" " + filter + " ") !== -1;
    }

    function applyFilter(filter) {
        var visible = 0;

        cards.forEach(function (card) {
            var show = matches(card, filter);
            card.hidden = !show;

            if (show) {
                visible++;
            }
        });

        buttons.forEach(function (button) {
            button.setAttribute("aria-pressed", button.getAttribute("data-filter") === filter ? "true" : "false");
        });

        if (counter) {
            counter.textContent = String(visible);
        }

        if (empty) {
            empty.hidden = visible !== 0;
        }
    }

    buttons.forEach(function (button) {
        button.addEventListener("click", function () {
            applyFilter(button.getAttribute("data-filter") || "all");
        });
    });
})();
