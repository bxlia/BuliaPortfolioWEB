using System.Collections.Generic;
using System.Linq;
using System.Text.Json;
using Microsoft.AspNetCore.Mvc.RazorPages;

namespace BuliaPortfolio.Pages;

public sealed record AiFaq(string Question, string Answer);

public class AiModel : PageModel
{
    // Один список для видимого FAQ и для JSON-LD: тексты не расходятся.
    public IReadOnlyList<AiFaq> Faq { get; } =
    [
        new(
            "Что может бот?",
            "Принимает заявки, отвечает на частые вопросы, записывает на услуги, передаёт данные в CRM или таблицу и отправляет уведомления. Сценарии и базу знаний собираю под вашу задачу."),
        new(
            "Сколько времени занимает разработка?",
            "Обычно 3–5 дней. Срок зависит от количества сценариев, интеграций и готовности материалов. Точный срок называю после короткого обсуждения."),
        new(
            "Что нужно от меня?",
            "Описание задачи, частые вопросы и ответы, доступы к мессенджеру, CRM или API и примеры сообщений. Если чего-то нет — помогу собрать и сформулировать."),
        new(
            "Можно ли подключить CRM?",
            "Да, если у CRM есть API или webhook. Если интеграции нет, можно передавать заявки в таблицу или на почту. Возможность проверяю по документации сервиса."),
        new(
            "Что с поддержкой и оплатой?",
            "Поддержка после запуска возможна. Работаю по договору, предоплата 50%, остаток — после сдачи. Две недели правок после запуска входят в работу.")
    ];

    public string JsonLd { get; private set; } = string.Empty;

    public void OnGet()
    {
        var baseUrl = $"{Request.Scheme}://{Request.Host}";
        var pageUrl = baseUrl + "/AI";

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

        var offerCatalog = new Dictionary<string, object?>
        {
            ["@type"] = "OfferCatalog",
            ["name"] = "ИИ-решения для бизнеса",
            ["itemListElement"] = new object[]
            {
                Offer("Чат-бот", "5000", "Сценарии, автоответы и приём заявок, срок 3–5 дней", pageUrl + "#prices"),
                Offer("ИИ-ассистент", "8000", "Ответы по базе знаний и отчёты, срок 3–5 дней", pageUrl + "#prices"),
                Offer("Автоматизация", "3000", "Сценарии обработки заявок и отчёты", pageUrl + "#prices"),
                Offer("Интеграция", "2000", "Подключение к CRM, API, базе данных или мессенджеру", pageUrl + "#prices")
            }
        };

        var service = new Dictionary<string, object?>
        {
            ["@type"] = "ProfessionalService",
            ["@id"] = pageUrl + "#service",
            ["name"] = "bulynx — ИИ-решения для бизнеса",
            ["url"] = pageUrl,
            ["description"] = "Разработка и внедрение ИИ-решений: чат-боты, ИИ-ассистенты, автоматизация и интеграции с CRM, API и мессенджерами.",
            ["areaServed"] = new Dictionary<string, object?>
            {
                ["@type"] = "Country",
                ["name"] = "Россия"
            },
            ["priceRange"] = "от 2 000 ₽",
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
