using System.Text.Json;
using BuliaPortfolio.Data;
using BuliaPortfolio.Models;
using Microsoft.AspNetCore.Mvc.RazorPages;
using Microsoft.EntityFrameworkCore;

namespace BuliaPortfolio.Pages;

// Работы Bulynx: опубликованные проекты из базы и подтверждённые статические работы.
// Карточки сгруппированы по направлениям: сайты, Telegram-боты, ИИ-решения.
public sealed record WorkItem(
    string Title,
    string Short,
    string ImageUrl,
    string ImageAlt,
    string GroupKey,
    string[] Tags,
    string? LinkUrl,
    string? LinkLabel,
    string? GitHubUrl,
    string? StatusLabel,
    string? StatusKind,
    string? MediaNote);

public class WorksModel : PageModel
{
    private readonly PortfolioDbContext _context;

    public WorksModel(PortfolioDbContext context)
    {
        _context = context;
    }

    public List<WorkItem> Items { get; private set; } = [];

    public IEnumerable<WorkItem> SiteWorks => Items.Where(item => item.GroupKey == "sites");

    public IEnumerable<WorkItem> BotWorks => Items.Where(item => item.GroupKey == "bots");

    public IEnumerable<WorkItem> AiWorks => Items.Where(item => item.GroupKey == "ai");

    public IEnumerable<WorkItem> OtherWorks => Items.Where(item => item.GroupKey == "other");

    public string JsonLd { get; private set; } = string.Empty;

    public async Task OnGetAsync()
    {
        var projects = await _context.Projects
            .Where(project => project.IsPublished)
            .OrderBy(project => project.DisplayOrder)
            .ThenBy(project => project.Id)
            .ToListAsync();

        Items = projects
            .Select(FromProject)
            .Concat(StaticWorks())
            .ToList();

        BuildJsonLd();
    }

    private static WorkItem FromProject(Project project)
    {
        string[] tags = string.IsNullOrWhiteSpace(project.Technologies)
            ? []
            : project.Technologies
                .Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries)
                .ToArray();

        // Направление и статус заданы вручную по содержимому проекта,
        // чтобы на карточках не появлялось случайных ярлыков.
        var group = "sites";

        if (tags.Any(tag => tag.Contains("Windows Forms", StringComparison.OrdinalIgnoreCase))
            || tags.Any(tag => tag.Contains("C++", StringComparison.OrdinalIgnoreCase)))
        {
            group = "other";
        }

        string? statusLabel = null;
        string? statusKind = null;

        if (project.Title.Contains("Лендинг", StringComparison.OrdinalIgnoreCase)
            || project.Title.Contains("вёрстки", StringComparison.OrdinalIgnoreCase))
        {
            statusLabel = "демо";
            statusKind = "demo";
        }
        else if (project.Title.Contains("базой данных", StringComparison.OrdinalIgnoreCase)
            || project.Title.Contains("База данных", StringComparison.OrdinalIgnoreCase))
        {
            statusLabel = "учебный";
            statusKind = "edu";
        }

        return new WorkItem(
            project.Title,
            project.ShortDescription,
            project.ImageUrl ?? string.Empty,
            $"Скриншот проекта {project.Title}",
            group,
            tags,
            string.IsNullOrWhiteSpace(project.ProjectUrl) ? null : project.ProjectUrl,
            string.IsNullOrWhiteSpace(project.ProjectUrl) ? null : "Открыть сайт",
            string.IsNullOrWhiteSpace(project.GitHubUrl) ? null : project.GitHubUrl,
            statusLabel,
            statusKind,
            null);
    }

    private static IEnumerable<WorkItem> StaticWorks()
    {
        yield return new WorkItem(
            "Bulynx — этот сайт",
            "Сайт-портфолио, который вы сейчас смотрите: главная, работы, цены и форма заявки.",
            "/images/new-orange/works/home-1280.webp",
            "Скриншот главной страницы Bulynx",
            "sites",
            ["ASP.NET Core", "C#", "SQL Server"],
            "/",
            "Открыть сайт",
            null,
            "мой проект",
            "demo",
            "скриншот главной");

        yield return new WorkItem(
            "Сайт автосервиса и шиномонтажа",
            "Демо-сайт: услуги, цены, запись на ремонт и контакты в одном экране.",
            "/images/demo/auto-hero.webp",
            "Скриншот демо-сайта автосервиса",
            "sites",
            ["HTML5", "CSS3", "JavaScript"],
            "/Demo/Autoservice",
            "Открыть демо",
            null,
            "демо",
            "demo",
            null);

        yield return new WorkItem(
            "Сайт поставщика химии",
            "Демо-сайт: каталог продукции, условия поставки и заявка на прайс.",
            "/images/demo/him-hero.webp",
            "Скриншот демо-сайта поставщика химии",
            "sites",
            ["HTML5", "CSS3", "JavaScript"],
            "/Demo/Him",
            "Открыть демо",
            null,
            "демо",
            "demo",
            null);

        yield return new WorkItem(
            "Сайт сельхозтехники",
            "Демо-сайт: техника и запчасти, подбор по задаче и заявка на консультацию.",
            "/images/demo/agro-hero.webp",
            "Скриншот демо-сайта сельхозтехники",
            "sites",
            ["HTML5", "CSS3", "JavaScript"],
            "/Demo/Agro",
            "Открыть демо",
            null,
            "демо",
            "demo",
            null);

        yield return new WorkItem(
            "Сайт студии красоты",
            "Демо-сайт: услуги и цены, мастера, атмосфера и запись онлайн.",
            "/images/works/7-beauty-demo.webp",
            "Скриншот демо-сайта студии красоты",
            "sites",
            ["HTML5", "CSS3", "JavaScript"],
            "/Demo/Beauty",
            "Открыть демо",
            null,
            "демо",
            "demo",
            null);

        yield return new WorkItem(
            "Бот для заявок в мессенджере",
            "Бот принимает заявки, задаёт вопросы и передаёт данные владельцу в MAX или Telegram.",
            "/images/works/max-bot.webp",
            "Пример интерфейса бота в MAX",
            "bots",
            ["MAX", "Telegram", "API", "C#"],
            "/AI",
            "Как это работает",
            null,
            "пример",
            "demo",
            "реальный тест интеграции");

        yield return new WorkItem(
            "Bulynx — страница ИИ-решений",
            "Страница о ботах и ИИ: услуги, этапы работы и реальный тест интеграции с MAX.",
            "/images/new-orange/works/ai-1280.webp",
            "Скриншот страницы Bulynx об ИИ-решениях",
            "ai",
            ["HTML5", "CSS3", "ASP.NET Core"],
            "/AI",
            "Открыть страницу",
            null,
            "мой проект",
            "demo",
            "скриншот страницы");
    }

    private void BuildJsonLd()
    {
        var baseUrl = $"{Request.Scheme}://{Request.Host}";
        var pageUrl = baseUrl + "/Works";

        string Absolute(string? url)
        {
            if (string.IsNullOrWhiteSpace(url))
            {
                return pageUrl;
            }

            return url.StartsWith("http", StringComparison.OrdinalIgnoreCase)
                ? url
                : baseUrl + url;
        }

        var listItems = Items.Select((item, index) =>
        {
            var url = Absolute(item.LinkUrl ?? item.GitHubUrl);

            return new Dictionary<string, object?>
            {
                ["@type"] = "ListItem",
                ["position"] = index + 1,
                ["name"] = item.Title,
                ["url"] = url
            };
        }).ToArray();

        var collection = new Dictionary<string, object?>
        {
            ["@type"] = "CollectionPage",
            ["@id"] = pageUrl + "#works",
            ["name"] = "Работы — сайты, Telegram-боты и ИИ-решения | Bulynx",
            ["url"] = pageUrl,
            ["description"] = "Работы Bulynx: сайты, Telegram-боты и ИИ-решения для малого бизнеса.",
            ["inLanguage"] = "ru-RU",
            ["isPartOf"] = new Dictionary<string, object?>
            {
                ["@type"] = "WebSite",
                ["name"] = "Bulynx",
                ["url"] = baseUrl
            },
            ["mainEntity"] = new Dictionary<string, object?>
            {
                ["@type"] = "ItemList",
                ["name"] = "Работы Bulynx",
                ["numberOfItems"] = Items.Count,
                ["itemListElement"] = listItems
            }
        };

        JsonLd = JsonSerializer.Serialize(collection);
    }
}
