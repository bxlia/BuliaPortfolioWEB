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
// файлов на сайте нет, 32 КБ хватает с запасом.
builder.WebHost.ConfigureKestrel(options =>
{
	options.AddServerHeader = false;
	options.Limits.MaxRequestBodySize = 32 * 1024;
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

// Кука входа: недоступна из скриптов, не уходит на чужие сайты,
// живёт восемь часов и не продлевается сама после каждого запроса.
builder.Services.ConfigureApplicationCookie(options =>
{
	options.Cookie.Name = "bulynx.auth";
	options.Cookie.HttpOnly = true;
	options.Cookie.SameSite = SameSiteMode.Lax;
	options.Cookie.SecurePolicy = CookieSecurePolicy.SameAsRequest;
	options.ExpireTimeSpan = TimeSpan.FromHours(8);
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
	options.Cookie.SecurePolicy = CookieSecurePolicy.SameAsRequest;
	options.HeaderName = "X-CSRF-TOKEN";
});

// Политика для закрытой папки /Admin. Правило вынесено отдельно,
// чтобы его можно было переиспользовать для новых страниц.
builder.Services.AddAuthorization(options =>
{
	options.AddPolicy("AdminOnly", policy => policy.RequireRole(SeedData.AdminRole));
});

// Ограничение частоты запросов:
//  - весь сайт — не больше 60 запросов в минуту с одного адреса;
//  - форма заявки — не больше 5 POST в минуту с одного адреса;
//  - вход и действия в админке — не больше 10 POST за 5 минут.
// Обычные адреса берём через SpamGuard: он проверяет X-Forwarded-For.
// Для входа и админки используем адрес подключения — там один пользователь.
builder.Services.AddRateLimiter(options =>
{
	options.RejectionStatusCode = StatusCodes.Status429TooManyRequests;

	// В разработке лимит выше: браузерные проверки и скриншоты
	// запрашивают много файлов подряд.
	var generalLimit = builder.Environment.IsDevelopment() ? 1000 : 60;

	var general = PartitionedRateLimiter.Create<HttpContext, string>(context =>
	{
		var client = SpamGuard.GetClientKey(context) ?? "unknown";

		return RateLimitPartition.GetFixedWindowLimiter(
			"all:" + client,
			_ => new FixedWindowRateLimiterOptions
			{
				PermitLimit = generalLimit,
				Window = TimeSpan.FromMinutes(1),
				QueueLimit = 0
			});
	});

	var form = PartitionedRateLimiter.Create<HttpContext, string>(context =>
	{
		var isFormPost = HttpMethods.IsPost(context.Request.Method)
			&& context.Request.Path.Equals("/");

		if (!isFormPost)
		{
			return RateLimitPartition.GetNoLimiter("form:none");
		}

		var client = SpamGuard.GetClientKey(context) ?? "unknown";

		return RateLimitPartition.GetFixedWindowLimiter(
			"form:" + client,
			_ => new FixedWindowRateLimiterOptions
			{
				PermitLimit = 5,
				Window = TimeSpan.FromMinutes(1),
				QueueLimit = 0
			});
	});

	var login = PartitionedRateLimiter.Create<HttpContext, string>(context =>
	{
		var path = context.Request.Path;

		var isSensitive = HttpMethods.IsPost(context.Request.Method)
			&& (path.StartsWithSegments("/Identity/Account/Login")
				|| path.StartsWithSegments("/Admin"));

		if (!isSensitive)
		{
			return RateLimitPartition.GetNoLimiter("login:none");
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

	options.GlobalLimiter = PartitionedRateLimiter.CreateChained(general, form, login);

	options.OnRejected = (context, _) =>
	{
		context.HttpContext.Response.Headers.RetryAfter = "60";
		return ValueTask.CompletedTask;
	};
});

builder.Services.AddRazorPages(options =>
{
	// Закрываем всю папку, а не только текущую страницу: новые страницы
	// в Pages/Admin получат ту же защиту автоматически.
	options.Conventions.AuthorizeFolder("/Admin", "AdminOnly");

	// Antiforgery для POST включён в Razor Pages по умолчанию.
	// Отдельный глобальный фильтр не добавляем: он перебивает
	// [IgnoreAntiforgeryToken] на странице /Error.
});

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

// Старые адреса «Портфолио», игры и «Обо мне» ведут на новую вкладку «Работы».
var legacyRedirects = new Dictionary<string, string>(StringComparer.OrdinalIgnoreCase)
{
	["/Portfolio"] = "/Works",
	["/Games"] = "/Works",
	["/Destroyer"] = "/Works",
	["/About"] = "/Works",
	["/Sites"] = "/Create#site",
	["/AI"] = "/Create#bot"
};

app.Use(async (context, next) =>
{
	if (HttpMethods.IsGet(context.Request.Method) || HttpMethods.IsHead(context.Request.Method))
	{
		var path = (context.Request.Path.Value ?? string.Empty).TrimEnd('/');

		if (legacyRedirects.TryGetValue(path, out var target))
		{
			context.Response.StatusCode = StatusCodes.Status301MovedPermanently;
			context.Response.Headers.Location = target;
			return;
		}
	}

	await next();
});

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
		"/Works",
		"/Create",
		"/Landing",
		"/Case",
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
