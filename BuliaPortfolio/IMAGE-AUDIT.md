# Аудит изображений Bulynx

Проверка: все файлы в `wwwroot/images`, ссылки в `Pages`, `Services`,
`wwwroot/css`, `wwwroot/js` и документации. Дата: 16.12.2026.

## Скриншоты работ (`wwwroot/images/shots`)

Все файлы — WebP 1200×750, quality 82. Используются в каталоге работ
(`Services/WorkCatalog.cs`), на `/Create` и в Open Graph демо-страниц.

| Файл | Где используется | Что на нём |
| --- | --- | --- |
| `autoservice-hero.webp`, `autoservice-services.webp`, `autoservice-booking.webp` | WorkCatalog, `/Create`, OG `/Demo/Autoservice` | Демо автосервиса: первый экран, услуги, запись |
| `him-hero.webp`, `him-catalog.webp`, `him-delivery.webp` | WorkCatalog, OG `/Demo/Him` | Демо поставщика химии: первый экран, каталог, доставка |
| `agro-hero.webp`, `agro-catalog.webp`, `agro-parts.webp` | WorkCatalog, OG `/Demo/Agro` | Демо магазина техники: первый экран, каталог, запчасти |
| `beauty-hero.webp`, `beauty-services.webp`, `beauty-booking.webp` | WorkCatalog | Демо студии красоты (без изменений) |
| `landing-hero.webp`, `landing-formats.webp`, `landing-calc.webp` | WorkCatalog, OG `/Landing` | Новый `/Landing`: первый экран, форматы, калькулятор |
| `bulynx-home.webp`, `bulynx-create.webp`, `bulynx-works.webp` | WorkCatalog | Текущие главная, `/Create`, `/Works` |

Убраны с сайта и перенесены в архив (`archive/old-images/shots/`):
`ai-dialog.webp`, `ai-flow.webp`, `bot-dialog.webp`, `bot-flow.webp`,
`landing-benefits.webp`, `landing-form.webp`.

## Полностраничные скриншоты (`wwwroot/images/new-orange/works`)

Обновлены 16.12.2026 под текущий дизайн. Полностраничные снимки — WebP
quality 75, герои — 1280×750, quality 82.

| Файл | Размер | Где используется | Что на нём |
| --- | --- | --- | --- |
| `home-1280-hero.webp` | 1280×750 | `Sites.cshtml` | Первый экран главной |
| `landing-1280-hero.webp` | 1280×750 | `Sites.cshtml`, OG-картинки в метаданных | Первый экран `/Landing` |
| `home-1280.webp`, `home-390.webp` | 1280 и 390 по ширине | Архив в репозитории | Главная целиком |
| `works-1280.webp`, `works-390.webp` | 1280 и 390 по ширине | Архив в репозитории | `/Works` целиком |
| `case-1280.webp`, `case-390.webp` | 1280 и 390 по ширине | Архив в репозитории | `/Case` целиком |
| `landing-1280.webp`, `landing-390.webp` | 1280 и 390 по ширине | Архив в репозитории | `/Landing` целиком |

Перенесены в архив (`archive/old-images/new-orange/works/`):
`ai-1280.webp`, `ai-390.webp` (страницы `/AI` больше нет),
`sites-1280.webp`, `sites-390.webp` (старая страница `/Sites`, сейчас 301
на `/Create#site`). Там же лежат прошлые версии `home-*`, `works-*`,
`case-*`, `landing-1280/390` — до обновления 16.12.2026.

## Социальные превью и обложки

| Файл | Размер | Где используется | Статус |
| --- | --- | --- | --- |
| `og-preview.jpg` | 1200×630 | `_Layout.cshtml`, OG `/Demo/Beauty` | Обновлён: первый экран текущей главной |
| `works/max-bot.webp` | 800×694 | WorkCatalog, `/Create` | Бот в MAX, актуально |
| `works/form-site.webp` | 900×630 | `Sites.cshtml` | Обновлён: форма заявки с текущей главной |
| `works/7-beauty-demo.webp` | — | Перенесён в `archive/old-images/works/` | Не используется |

## Логотипы и иконки (`wwwroot/images/bulynx`)

| Файл | Где используется |
| --- | --- |
| `bulynx-favicon-16.png`, `bulynx-favicon-32.png` | Favicon в `_Layout.cshtml` и `Landing.cshtml` |
| `bulynx-icon-180.png` | Apple Touch Icon |
| `bulynx-lockup-dark.png`, `bulynx-lockup-light.png` | Логотип в шапке и подвале `_Layout.cshtml` |

Запас бренд-кита без ссылок в коде: `bulynx-favicon-64.png`,
`bulynx-favicon-108.png`, `bulynx-icon-64.png`, `bulynx-icon-512.png`,
`bulynx-mark.png`, `bulynx-mark-light.png`, `bulynx-mark-amber.png`,
`bulynx-mark-amber-tile.png`, `bulynx-word-dark.png`, `bulynx-word-light.png`.
Оставлены как исходники для иконок и обложек.

## Архив старых изображений

Старые фото и скриншоты не удаляются безвозвратно, а складываются
в `archive/old-images/` в репозитории (вне `wwwroot`, на сайт не попадают).
Там же лежат прошлые версии переснятых изображений (`og-preview.jpg`,
`works/form-site.webp`, полностраничные скриншоты). Копия архива для
удобства — в `D:\bulia\bulia-site\old-photos`; в хостинг-zip она не входит.

Что в архиве (пути относительно `archive/old-images/`):

- `projects/` — скриншоты старых учебных проектов (ADO, SQLAcademy,
  StorageServer, WEB, Landing, buliaPortfolio, ado-app, bulia-portfolio,
  storageserver-login);
- `demo/` — старые иллюстрации демо (agro, auto, him, landing), заменены
  CSS-визуалами; там же `landing-hero.jpg`;
- `ai/` — старые картинки страницы `/AI`, которой больше нет;
- `shots/` — `ai-dialog.webp`, `ai-flow.webp`, `bot-dialog.webp`,
  `bot-flow.webp`, `landing-benefits.webp`, `landing-form.webp`;
- `works/` — `1-lending`, `7-beauty-demo`, `destroyer-mock`, `form-site`,
  `max-bot`, `site-bulia` (старые версии в PNG/JPG и прошлые WebP);
- `new-orange/works/` — `ai-*`, `sites-*` и прошлые версии `home-*`,
  `works-*`, `case-*`, `landing-*` до обновления 16.12.2026;
- `og-preview.jpg` — прошлая версия соцпревью;
- старые логотипы: `brand.svg`, `bulia-logo.png`, `favicon.png`,
  `favicon.svg`, `logo-mark.png`, `logo-mark-dark.png`.

## Как обновлять

1. Поднять сайт локально (`http://localhost:5091`).
2. Снять страницы в Edge/Chromium через Playwright с `reducedMotion: 'reduce'`,
   прокрутить страницу до конца, чтобы загрузились lazy-изображения.
3. Для `shots` — уменьшить до 1200×750 и сохранить WebP quality 82.
   Для полностраничных — WebP quality 75, для героев — 1280×750 quality 82.
4. Проверить, что нигде не осталось ссылок на удалённые файлы и что
   `IMAGE-AUDIT.md` соответствует списку файлов.
