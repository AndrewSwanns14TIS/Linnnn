# Контрольный список обновления и проверки API после развертывания

Процедура применяется при каждом обновлении приложения на Ubuntu-сервере
(и аналогично проверяется деплой на Render после push).

## 1. Подготовка (перед обновлением)

- [ ] Убедиться, что в CI (GitHub Actions) последний push зелёный: тесты и миграции прошли.
- [ ] Проверить статус сервиса: `systemctl status shop-api`.
- [ ] Зафиксировать текущий коммит: `cd /opt/shop-api && git rev-parse HEAD`.
- [ ] Сделать резервную копию базы:
      `pg_dump -U shop -h localhost shop > /tmp/shop-backup-$(date +%F-%H%M).sql`
- [ ] Проверить свободное место: `df -h /opt /var`.

## 2. Обновление

```bash
cd /opt/shop-api
sudo -u shop git pull origin main      # 2.1 получить код
sudo -u shop npm ci                    # 2.2 установить зависимости
sudo -u shop npx prisma generate       # 2.3 сгенерировать Prisma Client (Prisma ORM 7)
sudo -u shop npx prisma migrate deploy # 2.4 применить миграции БД
sudo systemctl restart shop-api        # 2.5 перезапустить сервис
```

## 3. Smoke-тесты сразу после рестарта

- [ ] `./deploy/smoke.sh http://localhost:3000` — все проверки зелёные
      (health, каталог, регистрация, 401/403/409 на ожидаемых маршрутах).
- [ ] `journalctl -u shop-api -n 50 --no-pager` — в логе нет трейсов ошибок.
- [ ] `curl -s http://localhost:3000/api/health` вернул `"status":"ok","db":true`.
- [ ] Главная страница клиентского приложения открывается в браузере.

## 4. Проверка через внешний контур

- [ ] API доступен снаружи: `https://<домен>/api/health` (через Nginx).
- [ ] Nginx возвращает 200 и не выдаёт 502: `curl -I https://<домен>/`.
- [ ] Загрузка изображения администратором проходит (лимит Nginx 10 МБ не режет файлы 5 МБ).
- [ ] Вход в клиентском приложении работает, токен сохраняется, корзина наполняется.

## 5. Откат при неудачном обновлении

```bash
cd /opt/shop-api
sudo -u shop git checkout <прошлый_коммит>   # вернуть код
sudo -u shop npm ci && sudo -u shop npx prisma generate
sudo systemctl restart shop-api
# если миграции необратимо изменили БД:
psql -U shop -h localhost shop < /tmp/shop-backup-<метка>.sql
```

- [ ] После отката повторить smoke-тесты (пункт 3).

## 6. Мониторинг после обновления (первые 30 минут)

- [ ] Проверить health каждые 5 минут: `watch -n 300 curl -s http://localhost:3000/api/health`.
- [ ] Следить за логами: `journalctl -u shop-api -f` (остановить Ctrl+C).
- [ ] Убедиться, что нет роста ошибок 500 в ответах API.

## Порядок обновления на Render (для сравнения)

1. `git push origin main` — CI прогоняет тесты.
2. Render автоматически пересобирает сервис: `npm ci && prisma generate && prisma migrate deploy`.
3. Health check `/api/health` — Render не переключает трафик, пока не получит 200.
4. Ручной smoke: `./deploy/smoke.sh https://<render-адрес>`.
5. Откат — Deploy → Rollback в панели Render (мгновенный, к предыдущему билду).
