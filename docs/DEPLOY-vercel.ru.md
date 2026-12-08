# Деплой на Vercel (два проекта)

## 1. Template (уже есть)

- Репозиторий: `itbs-ai/blog-template`, ветка `clients/getsol`
- Vercel-проект: **snoikafoundation** (preview после push)
- Добавьте env как в production GetSol: `NEXT_PUBLIC_SITE_URL`, `PM_CONTENT_*`, при необходимости `SNOIKA_INTEGRATION_MANIFEST_SECRET`
- Проверка: `GET /api/integration/published-paths` (JSON, не HTML)
- Если включена **Vercel Deployment Protection** — для server-side `fetch` manifest с другого проекта нужен публичный production-домен template или отключение protection для этого route / service token

## 2. Marketing proxy (демо клиента)

- Репозиторий: `itbs-ai/marketing-proxy-lab` (root `web/` через `vercel.json`)
- Import в Vercel → Framework Next.js, root directory **web**
- Env:

| Переменная | Пример |
|------------|--------|
| `TEMPLATE_ORIGIN` | `https://<production-template-host>` |
| `MANIFEST_URL` | `https://<production-template-host>/api/integration/published-paths` |
| `MANIFEST_SECRET` | тот же, что `SNOIKA_INTEGRATION_MANIFEST_SECRET` на template |
| `MANIFEST_WEBHOOK_SECRET` | секрет для `POST /api/integration/revalidate-manifest` |
| `NEXT_PUBLIC_SITE_URL` | ваш домен клиента, напр. `https://getsol.app` |
| `MANIFEST_POLL_MS` | `300000` (5 мин) или больше |

## 3. Домен клиента

- В проекте **marketing proxy** добавьте custom domain (или тестовый поддомен, напр. `proxy-demo.getsol.app`)
- CORS у страниц не нужен: браузер ходит только на ваш домен; rewrite — server-side
- Убедитесь, что `NEXT_PUBLIC_SITE_URL` совпадает с доменом в браузере

## 4. Webhook после публикации

```bash
curl -X POST "https://<customer-domain>/api/integration/revalidate-manifest" \
  -H "Authorization: Bearer $MANIFEST_WEBHOOK_SECRET"
```

Вызов из Snoika после publish — в roadmap; пока cron/poll или ручной POST.

## 5. Конфликт path

Пути из manifest **всегда** отдаются с template (Snoika-first), даже если у клиента есть свой `app/...` с тем же URL.