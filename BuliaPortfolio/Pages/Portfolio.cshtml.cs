using System.Text.Json;
using BuliaPortfolio.Data;
using BuliaPortfolio.Models;
using Microsoft.AspNetCore.Mvc.RazorPages;
using Microsoft.EntityFrameworkCore;

namespace BuliaPortfolio.Pages;

// Портфолио: опубликованные проекты из базы и подтверждённые статические работы.
// Ничего не придумываем: у каждой карточки есть ссылка на страницу или код.
public sealed record PortfolioItem(
    string Title,
    string Short,
    string ImageUrl,
    string ImageAlt,
    string[] Categories,
    string[] Tags,
    string? LinkUrl,
    string? LinkLabel,
    string? GitHubUrl,
    string? StatusLabel,
    string? StatusKind,
    string? MediaNote)
{
    public string CategoryLabel => string.Join(" · ", Categories.Select(CategoryName));

    public static string CategoryName(string key) => key switch
    {
        "sites" => "сайты",
        "programs" => "программы",
        "databases" => "базы данных",
        "games" => "игры",
        "ai" => "ИИ",
        "demo" => "демо",
        _ => key
    };
}

public class PortfolioModel : PageModel
{
    private readonly PortfolioDbContext _context;

    public PortfolioModel(PortfolioDbContext context)
    {
        _context = context;
    }

    public List<PortfolioItem> Items { get; private set; } = [];

    public int WorksCount => Items.Count;

    public int SitesCount => Count("sites");

    public int ProgramsCount => Count("programs");

    public int DatabasesCount => Count("databases");

    public int GamesCount => Count("games");

    public int AiCount => Count("ai");

    public int DemoCount => Count("demo");

    public string JsonLd { get; private set; } = string.Empty;

    public async Task OnGetAsync()
    {
        // Только опубликованные проекты, тот же порядок, что на главной.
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

    private int Count(string category) =>
        Items.Count(item => item.Categories.Contains(category));

    private static PortfolioItem FromProject(Project project)
    {
        string[] tags = string.IsNullOrWhiteSpace(project.Technologies)
            ? []
            : project.Technologies
                .Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries)
                .ToArray();

        string[] categories;
        string? statusLabel = null;
        string? statusKind = null;

        // Категории и статусы заданы вручную по содержимому проекта.
        // Так на карточках не появляется случайных ярлыков.
        if (project.Title.Contains("Лендинг", StringComparison.OrdinalIgnoreCase))
        {
            categories = ["sites", "demo"];
            statusLabel = "демо";
            statusKind = "demo";
        }
        else if (project.Title.Contains("формой", StringComparison.OrdinalIgnoreCase))
        {
            categories = ["sites"];
        }
        else if (project.Title.Contains("учёта", StringComparison.OrdinalIgnoreCase))
        {
            categories = ["programs"];
        }
        else if (project.Title.Contains("базой данных", StringComparison.OrdinalIgnoreCase))
        {
            categories = ["programs", "databases", "demo"];
            statusLabel = "учебный";
            statusKind = "edu";
        }
        else if (project.Title.Contains("вёрстки", StringComparison.OrdinalIgnoreCase))
        {
            categories = ["sites", "demo"];
            statusLabel = "учебный";
            statusKind = "edu";
        }
        else if (project.Title.Contains("База данных", StringComparison.OrdinalIgnoreCase))
        {
            categories = ["databases", "demo"];
            statusLabel = "учебный";
            statusKind = "edu";
        }
        else
        {
            categories = GuessCategories(tags);
        }

        return new PortfolioItem(
            project.Title,
            project.ShortDescription,
            project.ImageUrl ?? string.Empty,
            $"Скриншот проекта {project.Title}",
            categories,
            tags,
            string.IsNullOrWhiteSpace(project.ProjectUrl) ? null : project.ProjectUrl,
            string.IsNullOrWhiteSpace(project.ProjectUrl) ? null : "Открыть сайт",
            string.IsNullOrWhiteSpace(project.GitHubUrl) ? null : project.GitHubUrl,
            statusLabel,
            statusKind,
            null);
    }

    private static string[] GuessCategories(string[] tags)
    {
        if (tags.Any(tag => tag.Contains("SQL Server", StringComparison.OrdinalIgnoreCase)))
        {
            return ["databases"];
        }

        if (tags.Any(tag => tag.Contains("Windows Forms", StringComparison.OrdinalIgnoreCase)))
        {
            return ["programs"];
        }

        return ["sites"];
    }

    private static IEnumerable<PortfolioItem> StaticWorks()
    {
        yield return new PortfolioItem(
            "Destroyer (Истребитель)",
            "Экшен-RPG про спуск в древнюю темницу: биомы, головоломки, оружие и боссы. Игра в разработке.",
            "/images/works/destroyer-mock.png",
            "Макет боевого экрана игры Destroyer",
            ["games"],
            ["JavaScript", "Phaser", "Electron"],
            "/Destroyer",
            "Открыть страницу",
            null,
            "в разработке",
            "dev",
            "макет интерфейса");

        yield return new PortfolioItem(
            "Автосервис и шиномонтаж",
            "Демо-сайт автосервиса: услуги, цены, запись на ремонт и контакты в одном экране.",
            "/images/demo/auto-hero.jpg",
            "Скриншот демо-сайта автосервиса",
            ["sites", "demo"],
            ["HTML5", "CSS3", "JavaScript"],
            "/Demo/Autoservice",
            "Открыть демо",
            null,
            "демо",
            "demo",
            null);

        yield return new PortfolioItem(
            "Поставщик химии",
            "Демо-сайт поставщика химии: каталог продукции, условия поставки и заявка на прайс.",
            "/images/demo/him-hero.jpg",
            "Скриншот демо-сайта поставщика химии",
            ["sites", "demo"],
            ["HTML5", "CSS3", "JavaScript"],
            "/Demo/Him",
            "Открыть демо",
            null,
            "демо",
            "demo",
            null);

        yield return new PortfolioItem(
            "Сельхозтехника",
            "Демо-сайт сельхозтехники: техника и запчасти, подбор по задаче и заявка на консультацию.",
            "/images/demo/agro-hero.jpg",
            "Скриншот демо-сайта сельхозтехники",
            ["sites", "demo"],
            ["HTML5", "CSS3", "JavaScript"],
            "/Demo/Agro",
            "Открыть демо",
            null,
            "демо",
            "demo",
            null);

        yield return new PortfolioItem(
            "Студия красоты",
            "Демо-сайт студии красоты: услуги и цены, мастера, атмосфера и запись онлайн.",
            "/images/works/7-beauty-demo.jpg",
            "Скриншот демо-сайта студии красоты",
            ["sites", "demo"],
            ["HTML5", "CSS3", "JavaScript"],
            "/Demo/Beauty",
            "Открыть демо",
            null,
            "демо",
            "demo",
            null);

        yield return new PortfolioItem(
            "ИИ-бот для бизнеса",
            "Пример интерфейса ИИ-бота: отвечает на вопросы, принимает заявки и передаёт данные в CRM.",
            "/images/ai/ai-chatbot.png",
            "Пример интерфейса ИИ-бота",
            ["ai", "demo"],
            ["MAX", "Telegram", "API"],
            "/AI",
            "Открыть страницу",
            null,
            "демо",
            "demo",
            "пример интерфейса");
    }

    private void BuildJsonLd()
    {
        var baseUrl = $"{Request.Scheme}://{Request.Host}";
        var pageUrl = baseUrl + "/Portfolio";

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
                ["url"] = url,
                ["item"] = new Dictionary<string, object?>
                {
                    ["@type"] = "CreativeWork",
                    ["name"] = item.Title,
                    ["url"] = url,
                    ["description"] = item.Short
                }
            };
        }).ToArray();

        var itemList = new Dictionary<string, object?>
        {
            ["@type"] = "ItemList",
            ["name"] = "Работы bulynx",
            ["numberOfItems"] = Items.Count,
            ["itemListOrder"] = "https://schema.org/ItemListOrderAscending",
            ["itemListElement"] = listItems
        };

        var collection = new Dictionary<string, object?>
        {
            ["@type"] = "CollectionPage",
            ["@id"] = pageUrl + "#collection",
            ["name"] = "Портфолио — сайты, программы, игры и ИИ-проекты | bulynx",
            ["url"] = pageUrl,
            ["description"] = "Работы bulynx: сайты, программы, базы данных, игра Destroyer и ИИ-боты. Личные, учебные и демонстрационные проекты.",
            ["inLanguage"] = "ru-RU",
            ["isPartOf"] = new Dictionary<string, object?>
            {
                ["@type"] = "WebSite",
                ["name"] = "bulynx",
                ["url"] = baseUrl
            },
            ["mainEntity"] = itemList
        };

        JsonLd = JsonSerializer.Serialize(collection);
    }
}
