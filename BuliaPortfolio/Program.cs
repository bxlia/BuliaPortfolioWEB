using System.Text;
using System.Threading.RateLimiting;
using BuliaPortfolio.Data;
using BuliaPortfolio.Services;
using Microsoft.AspNetCore.DataProtection;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.EntityFrameworkCore;

var builder = WebApplication.CreateBuilder(args);

// Убираем заголовок Server: он подсказывает версию веб-сервера.
// Заодно ограничиваем размер тела запроса: формы принимают текст,
// файлов на сайте нет, гигабайты в память не нужны.
builder.WebHost.ConfigureKestrel(options =>
{
	options.AddServerHeader = false;
	options.Limits.MaxRequestBodySize = 1024 * 1024;
	options.Limits.RequestHeadersTimeout = TimeSpan.FromSeconds(30);
});

// Локальная строка подключения лежит в appsettings.Development.json.
// Этот файл читается только в режиме Development и на сервер не публикуется.
// На хостинге строка подключения приходит из переменной
// ConnectionStrings__DefaultConnection.
var connectionString = builder.Configuration.GetConnectionString("DefaultConnection");

if (string.IsNullOrWhiteSpace(connectionString))
{
	throw new InvalidOperationException(
		"Не найдена строка подключения. Локально проверь appsettings.Development.json, на сервере — переменную ConnectionStrings__DefaultConnection.");
}

builder.Services.AddDbContext<PortfolioDbContext>(options =>
	options.UseSqlServer(connectionString));

// Identity: пользователи, роли и встроенные страницы входа/регистрации.
// AddDefaultUI() включает страницы /Identity/Account/Login и т.д.
// Без него ссылка «Войти» в _LoginPartial ведёт на 404.
builder.Services.AddDefaultIdentity<IdentityUser>(options =>
{
	options.SignIn.RequireConfirmedAccount = false;

	options.Password.RequiredLength = 10;
	options.Password.RequireDigit = true;
	options.Password.RequireLowercase = true;
	options.Password.RequireUppercase = true;
	options.Password.RequireNonAlphanumeric = true;

	// Перебор пароля: после пяти ошибок вход блокируется на 15 минут.
	options.Lockout.AllowedForNewUsers = true;
	options.Lockout.MaxFailedAccessAttempts = 5;
	options.Lockout.DefaultLockoutTimeSpan = TimeSpan.FromMinutes(15);

	options.User.RequireUniqueEmail = true;
})
.AddRoles<IdentityRole>()
.AddEntityFrameworkStores<PortfolioDbContext>()
.AddDefaultUI();

// На сервере куки отдаём только по HTTPS, локально — как есть,
// иначе вход на http://localhost перестанет работать.
var secureCookies = builder.Environment.IsDevelopment()
	? CookieSecurePolicy.SameAsRequest
	: CookieSecurePolicy.Always;

// Кука входа: недоступна из скриптов, не уходит на чужие сайты,
// живёт два часа и не продлевается сама после каждого запроса.
builder.Services.ConfigureApplicationCookie(options =>
{
	options.Cookie.Name = ".bulynx.auth";
	options.Cookie.HttpOnly = true;
	options.Cookie.SameSite = SameSiteMode.Lax;
	options.Cookie.SecurePolicy = secureCookies;
	options.ExpireTimeSpan = TimeSpan.FromHours(2);
	options.SlidingExpiration = false;
	options.LoginPath = "/Identity/Account/Login";
	options.LogoutPath = "/Identity/Account/Logout";
	options.AccessDeniedPath = "/Identity/Account/AccessDenied";
});

// Кука antiforgery: обязательна для всех POST, включая форму заявки.
builder.Services.AddAntiforgery(options =>
{
	options.Cookie.Name = ".bulynx.antiforgery";
	options.Cookie.HttpOnly = true;
	options.Cookie.SameSite = SameSiteMode.Strict;
	options.Cookie.SecurePolicy = secureCookies;
	options.HeaderName = "X-CSRF-TOKEN";
});

// Ограничение частоты запросов для входа в админку и её POST-действий.
// Форма на главной защищена отдельно в SpamGuard.
builder.Services.AddRateLimiter(options =>
{
	options.RejectionStatusCode = StatusCodes.Status429TooManyRequests;

	options.GlobalLimiter = PartitionedRateLimiter.Create<HttpContext, string>(context =>
	{
		var path = context.Request.Path;

		var isSensitive = HttpMethods.IsPost(context.Request.Method)
			&& (path.StartsWithSegments("/Identity/Account/Login")
				|| path.StartsWithSegments("/Admin"));

		if (!isSensitive)
		{
			return RateLimitPartition.GetNoLimiter("common");
		}

		var client = SpamGuard.GetConnectionKey(context);

		return RateLimitPartition.GetFixedWindowLimiter(
			"login:" + client,
			_ => new FixedWindowRateLimiterOptions
			{
				PermitLimit = 10,
				Window = TimeSpan.FromMinutes(5),
				QueueLimit = 0
			});
	});

	options.OnRejected = (context, _) =>
	{
		context.HttpContext.Response.Headers.RetryAfter = "300";
		return ValueTask.CompletedTask;
	};
});

builder.Services.AddRazorPages();

// Ключи шифрования (куки входа и защита форм) храним в файлах.
// Без этого после каждого перезапуска сайта они создаются заново:
// старые формы перестают отправляться, а вход в админку слетает.
var keysPath = Path.Combine(builder.Environment.ContentRootPath, "App_Data", "keys");
Directory.CreateDirectory(keysPath);

builder.Services.AddDataProtection()
	.PersistKeysToFileSystem(new DirectoryInfo(keysPath))
	.SetApplicationName("BuliaPortfolio");

// Уведомления о заявках в мессенджер MAX.
builder.Services.AddHttpClient("max", client =>
{
	client.Timeout = TimeSpan.FromSeconds(20);
});

builder.Services.AddScoped<MaxBot>();

var app = builder.Build();

// Заголовки безопасности ставим первыми, чтобы они попали и на страницы
// ошибок. Кэширование отключаем точечно — только для админки и входа.
app.UseBulynxSecurityHeaders();
app.UseNoStoreForSensitivePages();

// Страница ошибки и 404 работают одинаково и при разработке, и на сервере.
app.UseStatusCodePagesWithReExecute("/Error", "?code={0}");

if (!app.Environment.IsDevelopment())
{
	app.UseExceptionHandler("/Error");
	app.UseHsts();
}

app.UseHttpsRedirection();

// Регистрация закрыта: посторонним заводить аккаунты не нужно.
// Вход и админка с заявками остаются доступными по прямой ссылке.
app.UseWhen(
	context => context.Request.Path.Equals("/Identity/Account/Register", StringComparison.OrdinalIgnoreCase),
	branch => branch.Run(context =>
	{
		context.Response.StatusCode = StatusCodes.Status404NotFound;
		return Task.CompletedTask;
	}));

app.UseRouting();

app.UseRateLimiter();

app.UseAuthentication();

app.UseAuthorization();

app.MapStaticAssets();
app.MapRazorPages()
   .WithStaticAssets();

// robots.txt и sitemap.xml отдаём сами: файлов в wwwroot нет,
// а адрес сайта нужен абсолютный, чтобы карта работала и после смены домена.
app.MapGet("/robots.txt", (HttpRequest request) =>
{
	var baseUrl = $"{request.Scheme}://{request.Host}";
	var body = $"""
		User-agent: *
		Allow: /
		Disallow: /Admin
		Disallow: /Identity
		Disallow: /Error

		Sitemap: {baseUrl}/sitemap.xml
		""";
	return Results.Text(body, "text/plain; charset=utf-8");
});

app.MapGet("/sitemap.xml", (HttpRequest request) =>
{
	var baseUrl = $"{request.Scheme}://{request.Host}";
	var lastModified = DateTime.UtcNow.ToString("yyyy-MM-dd");

	string[] paths =
	[
		"/",
		"/Landing",
		"/Case",
		"/Destroyer",
		"/SaitDlyaAvtoservisa",
		"/SaitDlyaHimii",
		"/SaitDlyaSelhoztehniki",
		"/SaitDlyaKrasoty",
		"/Demo/Autoservice",
		"/Demo/Him",
		"/Demo/Agro",
		"/Demo/Beauty",
		"/Privacy"
	];

	var builder = new StringBuilder();
	builder.AppendLine("""<?xml version="1.0" encoding="UTF-8"?>""");
	builder.AppendLine("""<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">""");
	foreach (var path in paths)
	{
		builder.AppendLine("  <url>");
		builder.AppendLine($"    <loc>{baseUrl}{path}</loc>");
		builder.AppendLine($"    <lastmod>{lastModified}</lastmod>");
		builder.AppendLine("  </url>");
	}
	builder.AppendLine("</urlset>");

	return Results.Text(builder.ToString(), "application/xml; charset=utf-8");
});

// Роль Admin создаётся всегда, а аккаунт администратора — только если
// заданы Admin:Email и Admin:Password. Это единственный способ завести
// админа на сервере, где нет режима Development.
await SeedData.EnsureAdminAsync(app.Services);

// Если токен MAX задан, а ID чата ещё нет — ищем его по непрочитанным
// событиям. Нужно один раз написать боту любое сообщение в MAX.
await MaxBot.DiscoverChatIdAsync(app.Services);

app.Run();
