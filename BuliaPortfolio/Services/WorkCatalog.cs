namespace BuliaPortfolio.Services;

// Карточка работы в каталоге Bulynx.
// Images — кадры одного проекта: первый показывается в карточке, остальные листаются.
public sealed record WorkItem(
    string Slug,
    string Title,
    string Short,
    string GroupKey,
    string[] Tags,
    string[] Images,
    string ImageAlt,
    string? LinkUrl,
    string? LinkLabel,
    string? GitHubUrl,
    string? StatusLabel,
    string? StatusKind,
    string? MediaNote = null);

// Единый курируемый список работ для главной страницы и /Works.
// В каталог попадает только то, что можно показать и открыть: демо-сайты,
// этот сайт, лендинг и примеры бота и ИИ-ассистента. Учебные программы
// (Windows Forms, ADO.NET и т. п.) в портфолио не выводятся.
public static class WorkCatalog
{
    public static IReadOnlyList<WorkItem> All { get; } =
    [
        new WorkItem(
            "autoservice",
            "Автосервис и шиномонтаж",
            "Демо-сайт для сервиса: прайс на работы, запись и понятные условия. Тёмная «гаражная» подача, крупные цифры и пошаговая запись.",
            "sites",
            ["HTML5", "CSS3", "JavaScript"],
            [
                "/images/shots/autoservice-hero.webp",
                "/images/shots/autoservice-services.webp",
                "/images/shots/autoservice-booking.webp"
            ],
            "Демо-сайт автосервиса «МоторСервис»: первый экран",
            "/Demo/Autoservice",
            "Открыть демо",
            null,
            "демо",
            "demo"),

        new WorkItem(
            "him",
            "Поставщик промышленной химии",
            "Демо-сайт B2B-поставщика: каталог продукции, схема поставки и запрос прайса. Светлая техническая сетка, синие акценты и строгие таблицы.",
            "sites",
            ["HTML5", "CSS3", "JavaScript"],
            [
                "/images/shots/him-hero.webp",
                "/images/shots/him-catalog.webp",
                "/images/shots/him-delivery.webp"
            ],
            "Демо-сайт поставщика химии «Химпоставка»: первый экран",
            "/Demo/Him",
            "Открыть демо",
            null,
            "демо",
            "demo"),

        new WorkItem(
            "agro",
            "Сельхозтехника и запчасти",
            "Демо-сайт магазина техники: витрина, таблица запчастей и подбор под хозяйство. Тёплая журнальная вёрстка с крупной типографикой и мягкими формами.",
            "sites",
            ["HTML5", "CSS3", "JavaScript"],
            [
                "/images/shots/agro-hero.webp",
                "/images/shots/agro-catalog.webp",
                "/images/shots/agro-parts.webp"
            ],
            "Демо-сайт сельхозтехники «АгроТех»: первый экран",
            "/Demo/Agro",
            "Открыть демо",
            null,
            "демо",
            "demo"),

        new WorkItem(
            "beauty",
            "Студия красоты bloom",
            "Демо-сайт салона: прайс, атмосфера и запись. Тёмная редакционная подача с розами, шампанью и линейной графикой.",
            "sites",
            ["HTML5", "CSS3", "JavaScript"],
            [
                "/images/shots/beauty-hero.webp",
                "/images/shots/beauty-services.webp",
                "/images/shots/beauty-booking.webp"
            ],
            "Демо-сайт студии красоты bloom: первый экран",
            "/Demo/Beauty",
            "Открыть демо",
            null,
            "демо",
            "demo"),

        new WorkItem(
            "landing",
            "Лендинг для бизнеса: светлая тема",
            "Универсальный лендинг для услуг: оффер, выгоды, этапы, цены, отзывы, вопросы и форма заявки. Светлая тема в противовес тёмному портфолио.",
            "sites",
            ["C#", "ASP.NET Core", "HTML5", "CSS3"],
            [
                "/images/shots/landing-hero.webp",
                "/images/shots/landing-benefits.webp",
                "/images/shots/landing-form.webp"
            ],
            "Светлый лендинг для бизнеса: первый экран",
            "/Landing",
            "Открыть лендинг",
            "https://github.com/bxlia/BuliaPortfolioWEB",
            "демо",
            "demo"),

        new WorkItem(
            "bulynx",
            "Bulynx — этот сайт",
            "Портфолио, которое вы сейчас смотрите: главная, каталог работ, страница услуг и процесса, форма заявки. Сделано вручную на ASP.NET Core.",
            "sites",
            ["ASP.NET Core", "C#", "SQL Server", "JavaScript"],
            [
                "/images/shots/bulynx-home.webp",
                "/images/shots/bulynx-create.webp",
                "/images/shots/bulynx-works.webp"
            ],
            "Главная страница портфолио Bulynx",
            "/",
            "Открыть сайт",
            "https://github.com/bxlia/BuliaPortfolioWEB",
            "мой сайт",
            "own",
            "скриншоты страниц"),

        new WorkItem(
            "bot",
            "Бот для заявок в Telegram и MAX",
            "Пример сценария приёма заявки: бот задаёт вопросы, собирает ответы в структуру и передаёт готовую заявку владельцу. В демо показан диалог и логика веток.",
            "bots",
            ["Telegram Bot API", "MAX", "C#", "ASP.NET Core"],
            [
                "/images/shots/bot-dialog.webp",
                "/images/shots/bot-flow.webp"
            ],
            "Пример диалога бота для приёма заявок",
            "/Create#bot",
            "Как устроен бот",
            null,
            "пример",
            "demo",
            "демо-сценарий"),

        new WorkItem(
            "ai-assistant",
            "ИИ-ассистент по базе знаний",
            "Пример ассистента для сайта или мессенджера: отвечает по загруженным материалам, показывает источник ответа и передаёт сложный вопрос человеку.",
            "ai",
            ["LLM API", "RAG", "C#", "База знаний"],
            [
                "/images/shots/ai-dialog.webp",
                "/images/shots/ai-flow.webp"
            ],
            "Пример диалога ИИ-ассистента по базе знаний",
            "/Create#ai",
            "Как устроен ассистент",
            null,
            "пример",
            "demo",
            "демо-сценарий")
    ];

    // Четыре работы для главной: все демо-сайты в одном ряду.
    public static IReadOnlyList<WorkItem> Featured { get; } =
        All.Where(item => item.GroupKey == "sites" && item.Slug is "autoservice" or "him" or "agro" or "beauty").ToArray();

    public static IEnumerable<WorkItem> ByGroup(string group) =>
        All.Where(item => item.GroupKey == group);
}
