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
        // TODO: подтвердить сроки разработки ботов и ИИ.
        new(
            "Сколько времени занимает разработка?",
            "Срок зависит от количества сценариев, интеграций и готовности материалов. Точный срок называю после короткого обсуждения задачи."),
        new(
            "Что нужно от меня?",
            "Описание задачи, частые вопросы и ответы, доступы к мессенджеру, CRM или API и примеры сообщений. Если чего-то нет — помогу собрать и сформулировать."),
        new(
            "Можно ли подключить CRM?",
            "Да, если у CRM есть API или webhook. Если интеграции нет, можно передавать заявки в таблицу или на почту. Возможность проверяю по документации сервиса."),
        // TODO: подтвердить порядок оплаты и предоплату.
        new(
            "Что с поддержкой и оплатой?",
            "Поддержка после запуска возможна. Порядок оплаты согласуем до начала работы. Две недели правок после запуска входят в работу.")
    ];

    public string JsonLd { get; private set; } = string.Empty;

    public void OnGet()
    {
        var baseUrl = $"{Request.Scheme}://{Request.Host}";
        var pageUrl = baseUrl + "/AI";

        var service = new Dictionary<string, object?>
        {
            ["@type"] = "ProfessionalService",
            ["@id"] = pageUrl + "#service",
            ["name"] = "Bulynx — ИИ-решения для бизнеса",
            ["url"] = pageUrl,
            ["description"] = "Разработка и внедрение ИИ-решений: чат-боты, ИИ-ассистенты, автоматизация и интеграции с CRM, API и мессенджерами.",
            ["areaServed"] = new Dictionary<string, object?>
            {
                ["@type"] = "Country",
                ["name"] = "Россия"
            }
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
