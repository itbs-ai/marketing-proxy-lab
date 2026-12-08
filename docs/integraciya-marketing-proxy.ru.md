# Настройка на стороне клиента: страницы Snoika на вашем домене

**Для кого:** ваша команда (разработка, DevOps) — сайт уже есть на своём домене.  
**Цель:** часть URL отдаёт **ваш** сайт, часть — **страницы Snoika**, при этом в браузере всегда **ваш адрес** (без редиректа на наш хост).

---

## 1. Что вы делаете в двух словах

1. Берёте у Snoika **адрес manifest** и (если нужно) **секрет** — это список опубликованных путей на **вашем** домене, например `/topics/yoga`, `/articles/guide`.
2. На своём сервере или edge (Next.js, nginx, Cloudflare) настраиваете правило:  
   **если путь в списке → проксировать запрос на origin Snoika**, иначе — как обычно, ваш сайт.
3. Периодически обновляете список (или по webhook, когда Snoika даст — пока достаточно опроса раз в N минут).

Snoika с вашей стороны **не требует** менять DNS на весь домен. Нужен доступ к настройке **вашего** фронта или reverse proxy.

---

## 2. Что попросить у Snoika перед стартом

| Что | Зачем |
|-----|--------|
| **Origin template** — URL развёрнутого template, например `https://ваш-проект.vercel.app` | Откуда проксировать HTML и ассеты |
| **URL manifest** — обычно `{origin}/api/integration/published-paths` | Список path, которые вы должны проксировать |
| **Bearer-секрет** (если включён) | Только для **серверного** запроса manifest, не в браузер |
| **Канонический домен** — как в manifest поле `publicBaseUrl` | Проверить, что совпадает с вашим прод-доменом |
| Кратко: префикс ассетов **`/blog-assets`** | Его тоже нужно проксировать на origin Snoika |

Сохраните секрет в vault / env на сервере, не в публичном репозитории.

---

## 3. Как читать manifest (один раз для понимания)

**Запрос (с вашего сервера):**

```http
GET https://{origin}/api/integration/published-paths
Authorization: Bearer {секрет}   ← если Snoika выдал секрет
If-None-Match: "{etag}"            ← при повторном опросе, необязательно
```

**Ответ (упрощённо):**

```json
{
  "publicBaseUrl": "https://www.vash-domen.com",
  "etag": "\"…\"",
  "paths": [
    { "path": "/topics/yoga" },
    { "path": "/articles/my-post" }
  ]
}
```

- Используйте только массив **`paths[].path`** — это pathname на **вашем** домене (с `/`, без хвостового `/`, кроме корня).
- Ответ **`304`** — список не менялся, оставляете старый кэш.
- Вызывать manifest **на каждый клик посетителя нельзя** — только обновление своей таблицы маршрутов (см. шаг 5).

---

## 4. Общий алгоритм на каждый запрос посетителя

```
Входящий запрос: https://www.vash-domen.com{pathname}
        │
        ├─ pathname начинается с /blog-assets ?
        │       └─ да → PROXY на {origin Snoika}
        │
        ├─ pathname есть в кэшированном списке из manifest ?
        │       └─ да → PROXY на {origin Snoika} (тот же path и query)
        │
        └─ нет → ваше приложение (главная, корзина, /about, …)
```

**PROXY** = внутренний rewrite / `proxy_pass`, **не** HTTP 302 на домен Snoika.

---

## 5. Шаги настройки (любой стек)

### Шаг 1. Завести переменные окружения

Пример имён (можете назвать по-своему):

```env
SNOIKA_TEMPLATE_ORIGIN=https://ваш-template.vercel.app
SNOIKA_MANIFEST_URL=https://ваш-template.vercel.app/api/integration/published-paths
SNOIKA_MANIFEST_SECRET=…              # пусто, если секрет не выдан
SNOIKA_MANIFEST_POLL_MS=3600000         # 1 час; для теста — 60000
```

### Шаг 2. При старте и по таймеру — загрузить manifest

1. `GET` на `SNOIKA_MANIFEST_URL` с заголовками `Authorization` (если есть) и `If-None-Match` (если уже есть etag).
2. Распарсить JSON, собрать `Set` или hash-map из `paths[].path`.
3. Нормализовать path так же, как у вас в роутере (trailing slash — единое правило).
4. Записать etag для следующего опроса.

Повторять, когда `now - lastFetch > SNOIKA_MANIFEST_POLL_MS`.

### Шаг 3. Правило proxy для совпавших path

- **Upstream:** `SNOIKA_TEMPLATE_ORIGIN` + тот же `pathname` + query string.
- Пробросить разумные заголовки: `Host` часто ставят на host origin (зависит от хостинга Snoika — уточните у нас при первом подключении).
- Не кэшировать у себя HTML агрессивно на старте — пока не согласуете TTL с Snoika.

### Шаг 4. Отдельное правило для `/blog-assets/*`

Всегда проксировать на тот же `SNOIKA_TEMPLATE_ORIGIN`. Без этого страницы Snoika часто приходят **без стилей**.

### Шаг 5. Ваши страницы не трогать

Всё, чего **нет** в manifest, обслуживает только ваш код. Типичные локальные URL: `/`, `/about`, `/contact`, личный кабинет и т.д.

### Шаг 6. Проверка после настройки

| Проверка | Ожидание |
|----------|----------|
| Ваш `/about` (или аналог) | Ваш дизайн, ваш сервер |
| Path из manifest, например `/topics/yoga` | Внешний вид страницы Snoika, **URL в браузере — ваш домен** |
| View source / Network: CSS с `/blog-assets/...` | Запросы успешны (200), не 404 на вашем домене |
| Новая страница у Snoika после публикации | Появляется у вас после следующего опроса manifest (или webhook) |

---

## 6. Next.js (App Router) — как сделано в эталонном демо

Эталон: `sandbox/marketing-proxy-lab/web`. Два файла + env вставляются в **ваш** Next на домене клиента.

### 6.1. Структура

```
ваш-next-проект/
├── middleware.ts          ← proxy vs свои страницы
├── lib/manifest.ts        ← кэш path из manifest
├── app/page.tsx           ← ваша главная (не в manifest)
├── app/about/page.tsx     ← пример своей страницы
└── .env.local
```

Страницы Snoika **не** создаёте в `app/` — только path в manifest; отдаёт их **rewrite** на origin Snoika.

### 6.2. `.env.local`

```env
TEMPLATE_ORIGIN=https://ваш-template.vercel.app
MANIFEST_URL=https://ваш-template.vercel.app/api/integration/published-paths
MANIFEST_SECRET=
MANIFEST_POLL_MS=3600000
```

Локально: origin на `http://localhost:3001`, ваш сайт на `3000`, `MANIFEST_POLL_MS=60000` для быстрых тестов.

### 6.3. `lib/manifest.ts`

- В памяти: `Set` path, `etag`, `fetchedAt`.
- `ensureManifestLoaded()` — если прошло больше `MANIFEST_POLL_MS`, то `GET MANIFEST_URL` с `Bearer` (если есть) и `If-None-Match`; на **304** список не меняем; на **200** парсим `paths[].path`.
- Нормализация: ведущий `/`, без хвостового `/` (кроме `/`).
- `isPublishedPath(pathname)` — есть ли path в `Set`.
- `templateOrigin()` — `TEMPLATE_ORIGIN` без слэша в конце.

Manifest **не** вызывать из браузера — только из middleware (сервер/edge).

### 6.4. `middleware.ts`

Порядок:

1. Path начинается с `/blog-assets` → **rewrite** на `TEMPLATE_ORIGIN` (иначе нет стилей у страниц Snoika).
2. `await ensureManifestLoaded()`.
3. Path в manifest → **rewrite** на тот же path + query на origin.
4. Иначе `NextResponse.next()` → ваши `app/*`.

Rewrite (не redirect):

```ts
return NextResponse.rewrite(
  new URL(`${pathname}${search}`, `${TEMPLATE_ORIGIN}/`),
);
```

URL в браузере остаётся ваш домен.

### 6.5. `matcher`

```ts
matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"]
```

Статика **вашего** Next не проходит через middleware; `/blog-assets` — проходит и проксируется.

### 6.6. Свои страницы

Обычные `page.tsx`. Чего нет в manifest — рендерит только ваш код.

### 6.7. Без rewrites в `next.config`

Список slug не в конфиге и не в build — только runtime в `lib/manifest.ts`. Новая публикация у Snoika → после poll появится в proxy без redeploy (кроме смены env).

### 6.8. Проверка

- `/` и `/about` — ваш дизайн.
- `/topics/yoga` (из manifest) — дизайн Snoika, адрес всё ещё ваш хост.
- В Network: запросы к `/blog-assets/...` с 200.

### 6.9. В живой проект

Скопировать `lib/manifest.ts` + `middleware.ts`, env на хостинг, расширить `matcher` если нужно исключить `/api/admin` и т.п.

**Не делать:** redirect на origin; manifest из клиента; забыть `/blog-assets`.

Полный исходник: репозиторий Snoika, папка `sandbox/marketing-proxy-lab/web`.

---

## 7. nginx (кратко)

1. Cron или sidecar раз в N минут: `curl` manifest → скрипт генерирует файл `map.conf`:

```nginx
map $uri $snoika_proxy {
    default 0;
    /topics/yoga 1;
    /topics/meditation 1;
    # … path из manifest
}
```

2. В `server` для вашего домена:

```nginx
location /blog-assets/ {
    proxy_pass https://ваш-template.vercel.app;
    proxy_ssl_server_name on;
}

location / {
    if ($snoika_proxy) {
        proxy_pass https://ваш-template.vercel.app$request_uri;
        break;
    }
    # ваш upstream (Next, PHP, …)
}
```

Точный синтаксис `if`/`proxy_pass` согласуйте с вашим SRE — важен смысл: **map по URI + отдельный location для blog-assets**.

После обновления map — `nginx -s reload` (без пересборки приложения).

---

## 8. Cloudflare Worker (кратко)

1. Worker перед вашим origin.
2. KV или in-memory: path set + etag, обновление по `scheduled` или внешнему cron (fetch manifest).
3. При match path или `/blog-assets` — `fetch` на `SNOIKA_TEMPLATE_ORIGIN` и вернуть ответ клиенту.
4. Иначе — `fetch(request)` на ваш origin.

Подходит, если не хотите менять код основного приложения.

---

## 9. SEO и продуктовые ожидания

- Схема с **proxy на основном домене** — нормальный вариант для SEO (один домен в выдаче).
- **Редирект** на домен Snoika — проще, но хуже для «вашего» URL в поиске; не путайте с proxy.
- Поддомен `blog.vash-domen.com` с DNS на Snoika — проще внедрить, но слабее, чем path на apex/www; это альтернатива, не эта инструкция.

Canonical в HTML страниц должен соответствовать **вашему** `publicBaseUrl` из manifest — при расхождении сообщите Snoika.

---

## 10. Типичные проблемы (на вашей стороне)

| Симптом | Что проверить |
|---------|----------------|
| Страница без оформления | Проксируете ли `/blog-assets` на origin Snoika |
| 404 на новый URL Snoika | Обновился ли кэш manifest; уменьшите poll для теста |
| 401 при загрузке manifest | Передаёте ли `Authorization: Bearer` с сервера |
| В браузере открылся домен Snoika | Сделали redirect вместо proxy — исправить на rewrite |
| Конфликт: ваш и Snoika path одинаковые | Согласовать с Snoika slug до публикации |

Ошибки **контента** на стороне Snoika (публикация, PM) решаются с нашей поддержкой; **маршрутизация и proxy** — на вашей.

---

## 11. Чеклист «готово к прод»

- [ ] Manifest запрашивается **только с бэкенда/edge**, не из браузера  
- [ ] Секрет не в git и не в client-side bundle  
- [ ] Proxy для manifest-path и для `/blog-assets`  
- [ ] Проверены минимум 1 локальный URL и 2 URL из manifest  
- [ ] Согласован интервал опроса manifest (и план на webhook, когда появится)  
- [ ] `publicBaseUrl` в manifest = ваш боевой canonical-домен  

---

## 12. Поддержка

Вопросы по **выданным URL, секрету и появлению path в manifest** — к команде Snoika / вашему менеджеру.

Технический контракт JSON (поля, etag): appendix у Snoika (`published-paths` API) или по запросу.

*Документ описывает только настройку на стороне клиента. Развёртывание template и публикация страниц — зона ответственности Snoika.*