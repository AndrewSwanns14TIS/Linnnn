#!/usr/bin/env bash
# Smoke-тесты API после развертывания/обновления.
# Использование: ./deploy/smoke.sh https://shop-api.example.com
# Выход: 0, если все проверки пройдены; 1 — если хотя бы одна упала.
set -euo pipefail

BASE="${1:-http://localhost:3000}"
EMAIL="smoke-$(date +%s)@test.kz"
PASSWORD="smoke-password-123"
FAILED=0

check() { # имя, ожидаемый_код, фактический_код
  if [ "$3" == "$2" ]; then
    echo "  ✓ $1 (HTTP $3)"
  else
    echo "  ✗ $1 — ожидался HTTP $2, получен $3"
    FAILED=1
  fi
}

echo "Smoke-тесты API: $BASE"

# 1. Состояние сервиса и базы
HEALTH_CODE=$(curl -s -o /tmp/health.json -w "%{http_code}" "$BASE/api/health")
check "GET /api/health" 200 "$HEALTH_CODE"
grep -q '"db":true' /tmp/health.json \
  && echo "  ✓ база данных отвечает" \
  || { echo "  ✗ база данных недоступна"; FAILED=1; }

# 2. Каталог публично доступен
CODE=$(curl -s -o /dev/null -w "%{http_code}" "$BASE/api/products?limit=5")
check "GET /api/products" 200 "$CODE"

# 3. Категории
CODE=$(curl -s -o /dev/null -w "%{http_code}" "$BASE/api/categories")
check "GET /api/categories" 200 "$CODE"

# 4. Регистрация нового пользователя
CODE=$(curl -s -o /tmp/reg.json -w "%{http_code}" -X POST "$BASE/api/auth/register" \
  -H "Content-Type: application/json" \
  -d "{\"name\":\"Smoke\",\"email\":\"$EMAIL\",\"password\":\"$PASSWORD\"}")
check "POST /api/auth/register" 201 "$CODE"
TOKEN=$(node -e "try{console.log(JSON.parse(require('fs').readFileSync('/tmp/reg.json')).token||'')}catch{console.log('')}" 2>/dev/null || echo "")

# 5. Повторная регистрация — 409
CODE=$(curl -s -o /dev/null -w "%{http_code}" -X POST "$BASE/api/auth/register" \
  -H "Content-Type: application/json" \
  -d "{\"name\":\"Smoke2\",\"email\":\"$EMAIL\",\"password\":\"$PASSWORD\"}")
check "повторная регистрация (ожидаем 409)" 409 "$CODE"

# 6. Неверный пароль — 401
CODE=$(curl -s -o /dev/null -w "%{http_code}" -X POST "$BASE/api/auth/login" \
  -H "Content-Type: application/json" \
  -d "{\"email\":\"$EMAIL\",\"password\":\"wrong\"}")
check "неверный пароль (ожидаем 401)" 401 "$CODE"

# 7. Защищенный маршрут с токеном
CODE=$(curl -s -o /dev/null -w "%{http_code}" "$BASE/api/auth/me" \
  -H "Authorization: Bearer $TOKEN")
check "GET /api/auth/me с токеном" 200 "$CODE"

# 8. Админ-маршрут без прав — 403
CODE=$(curl -s -o /dev/null -w "%{http_code}" -X POST "$BASE/api/products" \
  -H "Content-Type: application/json" -H "Authorization: Bearer $TOKEN" \
  -d '{"name":"smoke","price":1}')
check "создание товара без прав админа (ожидаем 403)" 403 "$CODE"

# 9. Клиентская страница доступна
CODE=$(curl -s -o /dev/null -w "%{http_code}" "$BASE/")
check "клиентское приложение GET /" 200 "$CODE"

if [ "$FAILED" == "0" ]; then
  echo "Все проверки пройдены ✓"
else
  echo "Есть проваленные проверки — обновление считать неудавшимся!"
  exit 1
fi
