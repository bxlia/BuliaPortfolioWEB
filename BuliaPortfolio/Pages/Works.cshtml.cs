using System.Text.Json;
using BuliaPortfolio.Services;
using Microsoft.AspNetCore.Mvc.RazorPages;

namespace BuliaPortfolio.Pages;

// Каталог работ Bulynx. Собирается из курируемого WorkCatalog:
// только сильные и открывающиеся работы, без учебных программ.
public class WorksModel : PageModel
{
    public IReadOnlyList<WorkItem> Items { get; } = WorkCatalog.All;

    public IEnumerable<WorkItem> SiteWorks => Items.Where(item => item.GroupKey == "sites");

    public IEnumerable<WorkItem> BotWorks => Items.Where(item => item.GroupKey == "bots");

    public IEnumerable<WorkItem> AiWorks => Items.Where(item => item.GroupKey == "ai");

    public string JsonLd { get; private set; } = string.Empty;

    public void OnGet()
    {
        BuildJsonLd();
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
