// ==========================================================
// BuliaPortfolio — мягкие появления и переходы между страницами.
// Всё необязательное: без этого файла сайт работает как раньше.
// ==========================================================

(function () {
	"use strict";

	// Скрипт загрузился — страховочный таймер из _Layout больше не нужен.
	if (window.__revealFallback) {
		window.clearTimeout(window.__revealFallback);
		window.__revealFallback = null;
	}

	var reduceMotion = window.matchMedia
		? window.matchMedia("(prefers-reduced-motion: reduce)")
		: { matches: false };

	// ---------- Появление секций ----------
	var revealItems = document.querySelectorAll(".reveal");

	function showAll() {
		revealItems.forEach(function (item) {
			item.classList.add("is-visible");
		});
	}

	var supportsObserver = "IntersectionObserver" in window;

	if (reduceMotion.matches || !supportsObserver) {
		// При reduced-motion или старом браузере ничего не прячем.
		showAll();
	} else if (revealItems.length > 0) {
		var revealObserver = new IntersectionObserver(function (entries) {
			entries.forEach(function (entry) {
				if (!entry.isIntersecting) {
					return;
				}

				entry.target.classList.add("is-visible");
				revealObserver.unobserve(entry.target);
			});
		}, {
			threshold: 0.15,
			rootMargin: "0px 0px -6% 0px"
		});

		revealItems.forEach(function (item) {
			revealObserver.observe(item);
		});
	}

	// Если пользователь включил reduced-motion уже после загрузки,
	// показываем всё без анимации.
	if (reduceMotion.addEventListener) {
		reduceMotion.addEventListener("change", function (event) {
			if (event.matches) {
				showAll();
			}
		});
	}

	// ---------- Переходы между страницами ----------
	if (!document.startViewTransition || reduceMotion.matches) {
		return;
	}

	var filePattern = /\.(?:pdf|zip|rar|7z|docx?|xlsx?|pptx?|png|jpe?g|gif|webp|avif|svg|ico|mp4|webm|mp3|wav|txt|csv)$/i;

	function shouldSkip(link, event) {
		if (!link || !link.href) {
			return true;
		}

		// Уважаем уже отменённые клики и нестандартные кнопки мыши.
		if (event.defaultPrevented || event.button !== 0) {
			return true;
		}

		if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
			return true;
		}

		if (link.target && link.target !== "_self") {
			return true;
		}

		if (link.hasAttribute("download")) {
			return true;
		}

		if (link.dataset.noViewTransition !== undefined) {
			return true;
		}

		var href = link.getAttribute("href");

		if (!href || href.charAt(0) === "#") {
			return true;
		}

		if (/^(?:mailto|tel|javascript|data):/i.test(href)) {
			return true;
		}

		var url;

		try {
			url = new URL(link.href, window.location.href);
		} catch (error) {
			return true;
		}

		// Внешние ссылки, якоря и ссылки на файлы не перехватываем.
		if (url.origin !== window.location.origin || url.hash) {
			return true;
		}

		if (filePattern.test(url.pathname)) {
			return true;
		}

		// Та же страница без изменения адреса — переходить некуда.
		if (url.href === window.location.href) {
			return true;
		}

		return false;
	}

	document.addEventListener("click", function (event) {
		var link = event.target.closest ? event.target.closest("a") : null;

		if (shouldSkip(link, event)) {
			return;
		}

		// Переход не отменяем: даже если API не сработает или вкладка
		// фоновая, браузер всё равно откроет нужную страницу. Плавность
		// между документами даёт @view-transition в pages.css.
		try {
			var transition = document.startViewTransition(function () { });

			if (transition && transition.finished && transition.finished.catch) {
				transition.finished.catch(function () { });
			}

			if (transition && transition.ready && transition.ready.catch) {
				transition.ready.catch(function () { });
			}
		} catch (error) {
			// API недоступен в этот момент — навигация пройдёт как раньше.
		}
	});
})();
