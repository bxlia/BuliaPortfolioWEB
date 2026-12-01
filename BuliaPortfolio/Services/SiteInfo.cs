namespace BuliaPortfolio.Services;

// Контакты в одном месте: меняешь здесь — меняется на всех страницах.
// Телефон на сайте не публикуем, связь только через мессенджер и почту.
public static class SiteInfo
{
    // Ник в Telegram без собаки.
    public const string Telegram = "Bulia4";

    // Ссылка на MAX: личный профиль для заявок.
    public const string MaxUrl = "https://max.ru/u/f9LHodD0cOLfrD0rxpj_eyU9amYq_LpZ8Lyb7S-JihQEhM3IAJfHoo7E-IQ";

    public static string TelegramUrl(string text = "") =>
        $"https://t.me/{Telegram}" + (string.IsNullOrWhiteSpace(text)
            ? string.Empty
            : "?text=" + Uri.EscapeDataString(text));
}
