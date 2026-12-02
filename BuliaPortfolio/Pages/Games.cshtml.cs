using System.Text.Json;
using Microsoft.AspNetCore.Mvc.RazorPages;

namespace BuliaPortfolio.Pages;

// Игры: единственный подтверждённый проект — Destroyer.
// Ничего не выдумываем: игра везде подписана как находящаяся в разработке.
public class GamesModel : PageModel
{
    public string JsonLd { get; private set; } = string.Empty;

    public void OnGet()
    {
        BuildJsonLd();
    }

    private void BuildJsonLd()
    {
        var baseUrl = $"{Request.Scheme}://{Request.Host}";
        var pageUrl = baseUrl + "/Games";
        var gameUrl = baseUrl + "/Destroyer";

        var videoGame = new Dictionary<string, object?>
        {
            ["@type"] = "VideoGame",
            ["@id"] = gameUrl + "#videogame",
            ["name"] = "Destroyer",
            ["alternateName"] = "Истребитель",
            ["url"] = gameUrl,
            ["description"] = "Roguelite-экшен про спуск в древнюю темницу: три биома, боссы, 7 типов оружия I–X уровней, до трёх активных навыков и мета-прогрессия. Игра в разработке.",
            ["genre"] = new[] { "Roguelite", "Action RPG" },
            ["gamePlatform"] = new[] { "PC", "Mobile", "Яндекс Игры" },
            ["playMode"] = "SinglePlayer",
            ["inLanguage"] = "ru-RU",
            ["image"] = baseUrl + "/images/works/destroyer-mock.png",
            ["creativeWorkStatus"] = "InDevelopment"
        };

        var collection = new Dictionary<string, object?>
        {
            ["@type"] = "CollectionPage",
            ["@id"] = pageUrl + "#collection",
            ["name"] = "Игры и игровые прототипы — Destroyer в разработке | bulynx",
            ["url"] = pageUrl,
            ["description"] = "Игровые проекты bulynx. Destroyer — roguelite-экшен в разработке: три биома, боссы, оружие I–X, навыки и мета-прогрессия.",
            ["inLanguage"] = "ru-RU",
            ["isPartOf"] = new Dictionary<string, object?>
            {
                ["@type"] = "WebSite",
                ["name"] = "bulynx",
                ["url"] = baseUrl
            },
            ["mainEntity"] = new Dictionary<string, object?>
            {
                ["@id"] = gameUrl + "#videogame"
            }
        };

        var graph = new Dictionary<string, object?>
        {
            ["@context"] = "https://schema.org",
            ["@graph"] = new object[] { videoGame, collection }
        };

        JsonLd = JsonSerializer.Serialize(graph);
    }
}
