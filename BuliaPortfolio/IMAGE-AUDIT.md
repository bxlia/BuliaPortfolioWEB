# Аудит изображений Bulynx

Проверка: все файлы в `wwwroot/images`, ссылки в `Pages`, `wwwroot/css`, `wwwroot/js` и записи проектов в базе.
Дата: 07.12.2026.

## Таблица

| Файл | Где используется | Вердикт |
| --- | --- | --- |
| `bulynx/bulynx-favicon-16.png` | favicon в `_Layout.cshtml` | Свой бренд-ассет. Ок. |
| `bulynx/bulynx-favicon-32.png` | favicon в `_Layout.cshtml` | Свой бренд-ассет. Ок. |
| `bulynx/bulynx-icon-180.png` | apple-touch-icon | Свой бренд-ассет. Ок. |
| `bulynx/bulynx-favicon-64.png`, `bulynx-favicon-108.png` | не подключены | Свои исходники. Можно оставить. |
| `bulynx/bulynx-icon-64.png`, `bulynx-icon-512.png` | не подключены | Свои исходники. Можно оставить. |
| `bulynx/bulynx-lockup-dark.png` | логотип в шапке и подвале | Свой бренд-ассет. Ок. |
| `bulynx/bulynx-lockup-light.png` | второй логотип в шапке и подвале (скрыт стилями) | Свой бренд-ассет. Ок. |
| `bulynx/bulynx-mark.png`, `bulynx-mark-light.png`, `bulynx-mark-amber.png`, `bulynx-mark-amber-tile.png` | не подключены | Свои исходники знака. Можно оставить. |
| `bulynx/bulynx-word-dark.png`, `bulynx-word-light.png` | не подключены | Свои исходники. Можно оставить. |
| `og-preview.jpg` | Open Graph и Twitter Card во всех страницах | Своя обложка. Логотип на обложке — в нижнем регистре (`bulynx`). TODO: пересобрать с надписью Bulynx, если нужен строгий регистр. |
| `new-orange/works/home-1280.webp` | карточка «Bulynx — этот сайт» на `/Works` | Свой скриншот. Переснят после правок. |
| `new-orange/works/home-390.webp` | отчёт и проверка мобильной версии | Свой скриншот. Ок. |
| `new-orange/works/home-1280-hero.webp` | блок примеров на `/Sites` | Свой скриншот главного экрана. Ок. |
| `new-orange/works/works-1280.webp`, `works-390.webp` | отчёт | Свои скриншоты. Ок. |
| `new-orange/works/sites-1280.webp`, `sites-390.webp` | отчёт | Свои скриншоты. Ок. |
| `new-orange/works/ai-1280.webp` | карточка «Bulynx — страница ИИ-решений» на `/Works` | Свой скриншот. Переснят после правок. |
| `new-orange/works/ai-390.webp` | отчёт | Свой скриншот. Ок. |
| `new-orange/works/case-1280.webp`, `case-390.webp` | отчёт | Свои скриншоты. Ок. |
| `new-orange/works/landing-1280.webp`, `landing-390.webp` | отчёт | Свои скриншоты. Ок. |
| `new-orange/works/landing-1280-hero.webp` | блок примеров на `/Sites` | Свой скриншот первого экрана демо-лендинга. Ок. |
| `works/form-site.webp` | блок примеров на `/Sites` | Свой скриншот формы. Ок. |
| `works/max-bot.webp` | `/Ai` и карточка бота на `/Works` | Свой скриншот теста интеграции. Данные тестовые. Ок. |
| `works/7-beauty-demo.webp` | карточка демо-салона на `/Works` | Свой скриншот демо-сайта. Ок. |
| `demo/landing-hero.jpg` | первый экран `/Landing` | Похоже на стоковое фото рабочего стола. TODO: подтвердить лицензию или заменить своим снимком. |
| `demo/auto-hero.jpg`, `demo/auto-hero.webp` | демо-сайт автосервиса, `/Works` | Стоковое фото механика. TODO: подтвердить лицензию. Дубль JPG + WebP нужен, пока демо-страницы ссылаются на JPG. |
| `demo/auto-wheel-o.jpg` | демо-сайт автосервиса | Стоковое фото колеса. TODO: подтвердить лицензию. |
| `demo/him-hero.jpg`, `demo/him-hero.webp` | демо-сайт химии, Open Graph, `/Works` | Стоковое фото производства. TODO: подтвердить лицензию. Дубль JPG + WebP. |
| `demo/him-warehouse.jpg` | демо-сайт химии | Стоковое фото склада. TODO: подтвердить лицензию. |
| `demo/agro-hero.jpg`, `demo/agro-hero.webp` | демо-сайт сельхозтехники, Open Graph, `/Works` | Стоковое фото трактора. TODO: подтвердить лицензию. Дубль JPG + WebP. |
| `demo/agro-sunset.jpg` | демо-сайт сельхозтехники | Стоковое фото поля. TODO: подтвердить лицензию. |
| `projects/ADO.png` | карточка проекта из базы (`ImageUrl`) | Похоже на свой скриншот. TODO: подтвердить происхождение. |
| `projects/buliaPortfolio.png` | карточка проекта из базы | Свой скриншот. TODO: подтвердить, что нет чужих элементов. |
| `projects/Landing.png` | карточка проекта из базы | Свой скриншот. TODO: подтвердить. |
| `projects/SQLAcademy.png` | карточка проекта из базы | Свой скриншот. TODO: подтвердить. |
| `projects/StorageServer.png` | карточка проекта из базы | Свой скриншот. TODO: подтвердить. |
| `projects/WEB.png` | карточка проекта из базы | Свой скриншот. TODO: подтвердить. |

## Удалено при аудите

| Файл | Причина |
| --- | --- |
| `works/site-bulia.png` | Устаревший скриншот главной: старое меню с «Игра», старый текст. Заменён на актуальный скриншот. |
| `works/1-lending.webp` | Устаревший скриншот лендинга: в шапке пункт «Игра», старый регистр бренда. Заменён на актуальный скриншот. |
| `ai/ai-chatbot.webp` | На картинке цены «от 5 000 ₽» и «3–5 дней», которые не подтверждены. |
| `ai/ai-assistant.png` | На картинке цена «от 8 000 ₽». |
| `ai/ai-automation.png` | На картинке цена «от 3 000 ₽» и срок «2–4 дня». |
| `ai/ai-integration.png` | На картинке цена «от 2 000 ₽». |

`images/old-red` в проекте отсутствует, ссылок на него нет.

## Что осталось проверить

- Все `demo/*` и `projects/*` — источник и права. Без подтверждения лицензии стоковые фото нельзя оставлять на коммерческом сайте.
- `og-preview.jpg` — пересобрать, если логотип должен быть с заглавной буквы.
- Дубли JPG + WebP в `demo/*` — технический долг. Демо-страницы намеренно не менялись.
