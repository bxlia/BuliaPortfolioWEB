using System.Collections.Generic;
using System.Linq;
using System.Text.Json;
using Microsoft.AspNetCore.Mvc.RazorPages;

namespace BuliaPortfolio.Pages;

public sealed record SitesFaq(string Question, string Answer);

public class SitesModel : PageModel
{
    // Один список для видимого FAQ и для JSON-LD: тексты не расходятся.
    public IReadOnlyList<SitesFaq> Faq { get; } =
    [
        // TODO: подтвердить сроки 5–7 и 10–14 дней.
        new(
            "Сколько времени займёт сайт?",
            "Визитка обычно занимает 5–7 дней, сайт с каталогом — 10–14. Срок считаю от момента, когда есть тексты и материалы. Если их нет, помогаю собрать и сдвигаю старт."),
        new(
            "Что нужно от меня?",
            "Название, чем занимаетесь, услуги или товары, контакты и материалы: логотип, фото, тексты. Если чего-то нет — подскажу, что можно использовать, и помогу с формулировками."),
        // TODO: подтвердить предоплату 50% и работу по договору.
        new(
            "Договор и предоплата?",
            "Работаю по договору. Предоплата 50%, остаток — после приёмки. Объём и цена фиксируются до начала, дополнительные задачи обсуждаем отдельно."),
        new(
            "Сколько правок входит?",
            "Две недели после сдачи правлю тексты, цены и мелкие детали без доплаты. Новые блоки и смена структуры — отдельная задача."),
        // TODO: подтвердить, что домен и хостинг оформляются на клиента.
        new(
            "Домен и хостинг — на кого оформлять?",
            "Лучше на вас: тогда доступы остаются у вас. Помогу выбрать хостинг и настроить домен. Домен и хостинг оплачиваются по тарифам регистратора и хостинга."),
        new(
            "Останутся ли файлы у клиента?",
            "Да. После оплаты отдаю исходники, доступы и базу. Сайт не привязан ко мне: сможете продолжить с другим разработчиком.")
    ];

    public string JsonLd { get; private set; } = string.Empty;

    public void OnGet()
    {
        var baseUrl = $"{Request.Scheme}://{Request.Host}";
        var siteUrl = baseUrl + "/Sites";

        static Dictionary<string, object?> Offer(string name, string price, string description, string url) =>
            new()
            {
                ["@type"] = "Offer",
                ["name"] = name,
                ["price"] = price,
                ["priceCurrency"] = "RUB",
                ["description"] = description,
                ["url"] = url,
                ["availability"] = "https://schema.org/InStock"
            };

        // TODO: подтвердить цены в JSON-LD (15 000, 30 000, 3 000).
        var offerCatalog = new Dictionary<string, object?>
        {
            ["@type"] = "OfferCatalog",
            ["name"] = "Разработка сайтов",
            ["itemListElement"] = new object[]
            {
                Offer("Сайт-визитка", "15000", "Одна страница, срок 5–7 дней", siteUrl + "#prices"),
                Offer("Сайт с каталогом", "30000", "До 5 страниц, срок 10–14 дней", siteUrl + "#prices"),
                Offer("Поддержка сайта", "3000", "Ежемесячная поддержка", siteUrl + "#prices")
            }
        };

        var service = new Dictionary<string, object?>
        {
            ["@type"] = "ProfessionalService",
            ["@id"] = siteUrl + "#service",
            ["name"] = "Bulynx — разработка сайтов",
            ["url"] = siteUrl,
            ["description"] = "Разработка сайтов на ASP.NET Core вручную: визитки, каталоги, лендинги, доработка и поддержка.",
            ["areaServed"] = new Dictionary<string, object?>
            {
                ["@type"] = "Country",
                ["name"] = "Россия"
            },
            ["priceRange"] = "от 3 000 ₽",
            ["hasOfferCatalog"] = offerCatalog
        };

        var faqPage = new Dictionary<string, object?>
        {
            ["@type"] = "FAQPage",
            ["mainEntity"] = Faq.Select(item => new Dictionary<string, object?>
            {
                ["@type"] = "Question",
                ["name"] = item.Question,
                ["acceptedAnswer"] = new Dictionary<string, object?>
                {
                    ["@type"] = "Answer",
                    ["text"] = item.Answer
                }
            }).ToArray()
        };

        var graph = new Dictionary<string, object?>
        {
            ["@context"] = "https://schema.org",
            ["@graph"] = new object[] { service, faqPage }
        };

        JsonLd = JsonSerializer.Serialize(graph);
    }
}
