namespace BuliaPortfolio.Services;

// Единый набор защитных HTTP-заголовков.
// Вынесено отдельно, чтобы Program.cs не разрастался, а заголовки
// применялись ко всем ответам: страницам, статике и ошибкам.
public static class SecurityHeaders
{
	// Разрешаем только свои ресурсы и Яндекс.Метрику. Inline-стили и
	// inline-скрипты нужны существующим страницам (метрика, демо, игра),
	// поэтому 'unsafe-inline' пока остаётся. eval и чужие фреймы запрещены.
	private const string ContentSecurityPolicy =
		"default-src 'self'; " +
		"script-src 'self' 'unsafe-inline' https://mc.yandex.ru; " +
		"style-src 'self' 'unsafe-inline'; " +
		"img-src 'self' data: https://mc.yandex.ru; " +
		"font-src 'self' data:; " +
		"connect-src 'self' https://mc.yandex.ru; " +
		"frame-src 'self' https://mc.yandex.ru; " +
		"frame-ancestors 'none'; " +
		"base-uri 'self'; " +
		"form-action 'self'; " +
		"object-src 'none'";

	public static IApplicationBuilder UseBulynxSecurityHeaders(this IApplicationBuilder app)
	{
		return app.Use(async (context, next) =>
		{
			var headers = context.Response.Headers;

			headers["X-Content-Type-Options"] = "nosniff";
			headers["X-Frame-Options"] = "DENY";
			headers["Referrer-Policy"] = "strict-origin-when-cross-origin";
			headers["Permissions-Policy"] =
				"camera=(), microphone=(), geolocation=(), payment=(), usb=()";
			headers["Cross-Origin-Opener-Policy"] = "same-origin";
			headers["Content-Security-Policy"] = ContentSecurityPolicy;

			await next();
		});
	}

	// Админка и страницы входа не должны попадать в кэш браузера или
	// прокси: иначе заявки клиентов останутся в истории на чужом
	// компьютере. Заодно просим поисковики не индексировать эти адреса.
	public static IApplicationBuilder UseNoStoreForSensitivePages(this IApplicationBuilder app)
	{
		return app.UseWhen(
			context => IsSensitive(context.Request.Path),
			branch => branch.Use(async (context, next) =>
			{
				var headers = context.Response.Headers;

				headers.CacheControl = "no-store, no-cache, must-revalidate, max-age=0";
				headers.Pragma = "no-cache";
				headers.Expires = "0";
				headers["X-Robots-Tag"] = "noindex, nofollow";

				await next();
			}));
	}

	private static bool IsSensitive(PathString path)
	{
		return path.StartsWithSegments("/Admin")
			|| path.StartsWithSegments("/Identity");
	}
}
