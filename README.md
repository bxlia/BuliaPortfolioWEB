# BuliaPortfolio

Сайт-портфолио Bulynx: услуги по созданию сайтов и бота в MAX, каталог работ
и самостоятельные демо-страницы. ASP.NET Core Razor Pages, C#, SQL Server,
без CSS-фреймворков — собственные стили и немного JS.

## Что на сайте

| Адрес | Что это |
|---|---|
| `/` | Главная: услуги и цены, работы, процесс, вопросы, форма заявки |
| `/Works` | Каталог работ: демо-сайты, это портфолио, светлый лендинг и бот в MAX — скриншоты и ссылки |
| `/Create` | Услуги и процесс: что создаю, цены, этапы, сроки, оплата и правки; якоря `#site` и `#bot` |
| `/Landing` | Светлый лендинг Bulynx: самостоятельная страница со своим layout, оффер, три формата, калькулятор сметы, пять этапов, вопросы |
| `/Case` | Разбор «кейса за 5 дней» на примере демо-сайта: структура, этапы, цена, типичные ошибки |
| `/SaitDlyaAvtoservisa` | Отраслевая страница: что важно на сайте автосервиса |
| `/SaitDlyaHimii` | Отраслевая страница: сайт поставщика химии |
| `/SaitDlyaSelhoztehniki` | Отраслевая страница: магазин сельхозтехники и запчастей |
| `/SaitDlyaKrasoty` | Отраслевая страница: салон красоты, услуги и запись |
| `/Demo/Autoservice` | Демо-сайт автосервиса |
| `/Demo/Him` | Демо-сайт поставщика химии |
| `/Demo/Agro` | Демо-сайт магазина сельхозтехники |
| `/Demo/Beauty` | Демо-сайт студии красоты |
| `/Privacy` | Политика конфиденциальности |
| `/Admin/Requests` | Панель заявок с сайта, доступ только роли Admin |
| `/sitemap.xml`, `/robots.txt` | Карта сайта и правила обхода, отдаются из `Program.cs` |

Старые адреса отвечают 301: `/Portfolio`, `/Games`, `/Destroyer` и `/About`
ведут на `/Works`, `/Sites` — на `/Create#site`, `/AI` (и `/Ai`) — на
`/Create#bot`.

Демо-сайты и проекты в портфолио — технические примеры, а не заказы клиентов.
На демо-страницах стоит пометка об этом, данные (адреса, телефоны, отзывы)
вымышленные. Иллюстрации в демо Autoservice, Agro и Him собраны на CSS
и типографике, без стоковых фотографий.

Страницы `/Landing` и `/Demo/*` открываются без общего layout: у них свои
разметка, стили и скрипты. Остальные страницы используют `_Layout.cshtml`.

## Стек

| Что | Версия |
|---|---|
| .NET SDK | 9.0 |
| ASP.NET Core Razor Pages | 9.0 |
| EF Core + SQL Server | 9.0.10 |
| Identity | встроенные страницы входа |
| Яндекс.Метрика | счётчик `114025560`, цели `lead` и `messenger` |

Шрифт Inter лежит локально в `wwwroot/fonts`, внешние CDN не используются.
Из сторонних скриптов на публичных страницах — только Яндекс.Метрика.

## Запуск на своей машине

1. Открыть решение `BuliaPortfolio.sln` в Visual Studio 2022 или VS Code.
2. Задать строку подключения и учётные данные администратора в user secrets
   (в репозиторий они не попадают):

   ```powershell
   dotnet user-secrets set "ConnectionStrings:DefaultConnection" "Server=<экземпляр>;Database=<имя базы>;Trusted_Connection=True;TrustServerCertificate=True;MultipleActiveResultSets=True"
   dotnet user-secrets set "Admin:Email" "<ваш email>"
   dotnet user-secrets set "Admin:Password" "<пароль минимум 10 символов>"
   ```

   Для SQL-аутентификации замените `Trusted_Connection=True` на
   `User Id=<логин>;Password=<пароль>`.

   Для уведомлений в MAX по желанию добавьте `Max:Token` и `Max:ChatId`
   (см. «Уведомления о заявках»).

3. Применить миграции (см. ниже).
4. Запустить проект: `dotnet run` или `F5`. Профиль `http` слушает
   `http://localhost:5091`.
5. Открыть сайт и проверить `/Admin/Requests` после тестовой заявки.

Без Visual Studio:

```powershell
dotnet restore
dotnet run --project BuliaPortfolio/BuliaPortfolio.csproj --urls http://localhost:5091
```

## Миграции базы

Таблицы `Skills`, `Projects`, `ContactRequests` и таблицы Identity создаются
миграциями EF Core:

```powershell
dotnet tool install --global dotnet-ef
dotnet ef database update --project BuliaPortfolio/BuliaPortfolio.csproj   # применить миграции
dotnet ef migrations add ИмяИзменения --project BuliaPortfolio/BuliaPortfolio.csproj
dotnet ef migrations script --project BuliaPortfolio/BuliaPortfolio.csproj  # SQL-скрипт для DBA
```

После изменения `MaxLength` в моделях стоит создать миграцию и применить её:
на существующих данных это безопасные `ALTER`.

## Публикация

Строка подключения, пароль администратора и токен MAX передаются переменными
окружения:

```
ConnectionStrings__DefaultConnection=Server=<экземпляр>;Database=<имя базы>;...
Admin__Email=<email администратора>
Admin__Password=<пароль>
Max__Token=<токен бота в MAX>
Max__ChatId=<id чата для уведомлений>
ASPNETCORE_ENVIRONMENT=Production
```

Сборка и архив для хостинга:

```powershell
dotnet publish BuliaPortfolio/BuliaPortfolio.csproj -c Release -o publish
```

Содержимое `publish` загружается на хостинг вручную (ZIP + перезапуск
приложения). `appsettings.Development.json` в публикацию не попадает.

При первом запуске роль `Admin` и аккаунт из `Admin__Email` создаются
автоматически. Повторные запуски ничего не дублируют: если аккаунт уже
есть, пароль не меняется.

## Уведомления о заявках

Заявка с главной сохраняется в `ContactRequests` и отправляется в мессенджер
MAX через бота (`Services/MaxBot.cs`). Нужны `Max:Token` и `Max:ChatId`
(в user secrets или переменных окружения `Max__Token`, `Max__ChatId`). Если
токен задан, а ID чата ещё нет, при старте бот ищет его по непрочитанным
событиям: достаточно один раз написать боту любое сообщение в MAX, ID
появится в логе. Telegram для уведомлений с сайта не используется — это
только канал для связи с автором.

## Структура

```
BuliaPortfolio/
├── Data/
│   ├── PortfolioDbContext.cs   контекст EF: Skills, Projects, ContactRequests + Identity
│   └── SeedData.cs             роль Admin и аккаунт администратора
├── Models/                     сущности БД и модель формы заявки
├── Services/
│   ├── MaxBot.cs               отправка заявок в MAX
│   ├── SecurityHeaders.cs      CSP и защитные заголовки
│   ├── SpamGuard.cs            лимиты и honeypot для формы
│   ├── SiteInfo.cs             контакты в одном месте
│   └── WorkCatalog.cs          каталог работ для /Works и главной
├── Pages/
│   ├── Index.cshtml            главная + форма заявки
│   ├── Works.cshtml            каталог работ
│   ├── Create.cshtml           услуги, цены и процесс
│   ├── Landing.cshtml          самостоятельный светлый лендинг (Layout = null)
│   ├── Case.cshtml             разбор кейса
│   ├── Sites.cshtml            страница «сайты для бизнеса» (сейчас /Sites → /Create#site)
│   ├── Privacy.cshtml          политика конфиденциальности
│   ├── SaitDlya*.cshtml        отраслевые страницы
│   ├── Demo/                   четыре демо-сайта (Layout = null)
│   ├── Admin/Requests.cshtml   заявки, только для роли Admin
│   └── Shared/                 layout, карточка работы, метрика, вход
├── Migrations/                 миграции EF Core
├── archive/old-images/         старые фото и прошлые версии скриншотов (не публикуются)
└── wwwroot/
    ├── css/                    site.css, glass.css, redesign.css, pages.css,
    │                           sites.css, portfolio.css, offer.css, landing.css,
    │                           demo.css, demo-agro.css, demo-autoservice.css,
    │                           demo-beauty.css, demo-him.css
    ├── js/                     landing.js, create.js, gallery.js, motion.js,
    │                           counters.js, quiz.js, site.js, demo*.js
    ├── fonts/                  локальный Inter (variable woff2)
    └── images/                 логотипы, скриншоты страниц (shots), обложки
```

Лицензии сторонних библиотек и шрифтов — в `THIRD-PARTY-LICENSES.txt`.
Опубликованные цены, условия и открытые вопросы — в `CLAIMS-TODO.md`,
инвентарь изображений и правила обновления скриншотов — в `IMAGE-AUDIT.md`.

## Безопасность

- Пароль администратора, строка подключения и токен MAX — только в user secrets
  или переменных окружения. В репозитории секретов нет.
- Регистрация новых аккаунтов закрыта в `Program.cs` (ответ 404).
- Вся папка `/Admin` закрыта политикой `AdminOnly`: доступ только у роли
  `Admin`, отдельные страницы настраивать не нужно.
- Вход защищён: после 5 неудачных попыток аккаунт блокируется на 15 минут.
  На POST-запросы входа и админки действует лимит 10 запросов за 5 минут
  с одного адреса, на весь сайт — 60 запросов в минуту (в Development — 1000,
  чтобы не мешать локальным проверкам), на форму заявки — 5 POST в минуту.
  При превышении возвращается 429 с `Retry-After`.
- Кука входа: имя `bulynx.auth`, `HttpOnly`, `SameSite=Lax`, срок 8 часов,
  без скользящего продления, `SecurePolicy=SameAsRequest` (на сервере сайт
  работает по HTTPS). Кука antiforgery — `.bulynx.antiforgery`, `SameSite=Strict`.
- Форма заявки защищена honeypot, проверкой времени заполнения, лимитом
  отправок с одного адреса (`Services/SpamGuard.cs`) и antiforgery-токеном.
  POST-запросы Razor Pages проверяются antiforgery по умолчанию; `/Error`
  оставлен с `[IgnoreAntiforgeryToken]`.
- Все ответы получают защитные заголовки (CSP, `X-Frame-Options`,
  `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`).
  У Kestrel отключён заголовок `Server`, тело запроса ограничено 32 КБ,
  таймаут заголовков — 30 секунд.
- `/Admin` и `/Identity` отдаются с `no-store` и `X-Robots-Tag: noindex`,
  в `robots.txt` закрыты от обхода.
- В Production включены `UseHsts` и `UseHttpsRedirection`; локально HSTS
  не отдаётся для `localhost`.
- Ключи Data Protection лежат в `App_Data/keys` — папка исключена из git.

Инструкции по эксплуатации, резервные копии и доступы держите вне
репозитория: в менеджере паролей или приватном месте.
