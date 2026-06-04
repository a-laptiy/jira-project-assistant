# Jira Project Assistant (Atlassian Forge)

Forge-приложение для управления проектом в Jira: показывает проблемные задачи и
помогает быстро их исправить — точечно (кнопка **Fix**) или массово
(**Auto-assign**).

Реализовано как **Forge Custom UI** (React + MUI), backend — **Forge-резолверы**
(`@forge/resolver` + `@forge/api`), общение фронт↔бэк через `@forge/bridge`.

---

## Стек

| Слой | Технологии |
|---|---|
| Backend (Forge functions) | TypeScript, `@forge/resolver`, `@forge/api`, Jira REST **V3** |
| Frontend (Custom UI) | TypeScript, React 18 (функц. компоненты), **MUI 6**, Vite |
| State manager | **Zustand** |
| Платформа | **Atlassian Forge** (`jira:globalPage`) |
| Инфраструктура | **Docker** + docker-compose (среда сборки/деплоя) |

> **Почему Custom UI, а не UI Kit?** ТЗ требует MUI, а UI Kit допускает только
> собственные Forge-компоненты. MUI работает исключительно в Custom UI.

---

## Структура проекта

```
manifest.yml              # модули, scopes, ресурсы Forge
package.json              # backend + скрипты сборки/деплоя
tsconfig.json             # конфиг backend (CommonJS)
src/                      # Forge backend (резолверы)
  index.ts                # регистрация резолверов + handler
  jiraClient.ts           # обёртки над Jira V3 API
  domain.ts               # детекция проблем, статистика, авто-назначение
  types.ts                # типы API/доменной модели
static/frontend/          # Custom UI (отдельный Vite-проект)
  src/
    App.tsx               # каркас: AppBar, табы Tasks/Team
    store.ts              # Zustand store (вся бизнес-логика UI)
    api/bridge.ts         # типобезопасные вызовы резолверов через invoke()
    domain.ts             # детекция проблем/статистика на клиенте
    theme.ts              # MUI-тема (палитра под Atlassian)
    components/
      ControlPanel.tsx    # статистика + dropdown проекта + Auto-assign
      TasksTable.tsx      # таблица задач с подсветкой + кнопка Fix
      FixDialog.tsx       # модалка Fix (назначение / повышение приоритета)
      TeamTab.tsx         # вкладка Team
      ConfirmDialog.tsx   # подтверждение массовых действий
  dist/                   # билд Custom UI (ресурс, который грузит Forge)
Dockerfile                # Node + Forge CLI (воспроизводимая сборка)
docker-compose.yml        # сервисы forge / frontend-preview
```

---

## Функционал (по ТЗ)

### 1. Таблица задач
Колонки `Key · Summary · Status · Assignee · Priority · Actions`. Подсветка
проблемных строк:
- 🔴 **без исполнителя** (`assignee == null`, задача не Done);
- 🟡 **низкий приоритет + близкий дедлайн** (Low/Lowest и `dueDate` ≤ 7 дней).

В колонке Actions у проблемных задач — кнопка **Fix**.

### 2. Автоисправления (Fix)
- **Без исполнителя** → модалка со списком активных участников проекта.
- **Низкий приоритет + дедлайн** → выбор повышения до **Medium/High**.
- После действия задача обновляется через Jira API; UI обновляется
  **оптимистично** (сразу), с откатом при ошибке.

### 3. Панель управления
- Общая статистика проекта (total / to do / in progress / done / unassigned /
  low-prio-due-soon).
- **Auto-assign unassigned** — массово назначает задачи без исполнителя
  случайным активным участникам (round-robin для баланса). С подтверждающим
  диалогом.
- **Dropdown выбора проекта**.

### 4. Вкладка Team
Список участников: статус (active/inactive), число назначенных задач, число
закрытых (Done) и **активность** — доля задач, обновлённых за последние 14 дней
(`activeCount / assignedCount`).

### Требования к коду
- ✅ Типизация всех запросов/ответов (общие типы в `src/types.ts` ↔
  `static/frontend/src/types.ts`).
- ✅ Резолверы возвращают единый конверт `{ ok, data | error }`.
- ✅ Loading/error на каждое действие (skeleton, спиннеры, Alert + Retry).
- ✅ Оптимистичные обновления (assign / raise priority) с откатом.
- ✅ Подтверждающие диалоги для массовых действий.

---

## Запуск

### Предварительно
1. Аккаунт Atlassian с правами разработчика и сайт Jira Cloud
   (можно бесплатный dev-сайт).
2. API-токен: <https://id.atlassian.com/manage-profile/security/api-tokens>.

### Вариант A — через Docker (рекомендуется)

Контейнер содержит Node + Forge CLI, поэтому ничего ставить локально не нужно.

```bash
cp .env.example .env        # вписать FORGE_EMAIL и FORGE_API_TOKEN

# Регистрация приложения (один раз) — подставит app id в manifest.yml:
docker compose run --rm forge forge register

# Деплой в окружение development:
docker compose run --rm forge forge deploy

# Установка приложения на ваш Jira-сайт:
docker compose run --rm forge forge install
# → выбрать продукт Jira и указать <your-site>.atlassian.net

# Live-разработка с горячей перезагрузкой:
docker compose run --rm --service-ports forge forge tunnel
```

Изолированный предпросмотр верстки Custom UI (без Forge bridge):

```bash
docker compose up frontend-preview     # http://localhost:3000
```

### Вариант B — локально (без Docker)

```bash
npm install -g @forge/cli
npm install                 # backend deps
npm run install:frontend    # frontend deps

forge login                 # ввести email + API token
npm run build               # собрать Custom UI в static/frontend/dist
forge register              # один раз — записывает app id в manifest.yml
forge deploy
forge install               # выбрать Jira + указать сайт
forge tunnel                # для разработки
```

После установки откройте Jira → в боковом меню/Apps появится
**Project Assistant**.

---

## Полезные команды

| Команда | Что делает |
|---|---|
| `npm run build` | Установить frontend-deps и собрать Custom UI в `dist/` |
| `npm run deploy` | Сборка + `forge deploy` |
| `npm run tunnel` | Сборка + `forge tunnel` (горячая разработка) |
| `npm run lint` | `tsc --noEmit` для backend и frontend |

---

## Архитектурные заметки

- **Docker и Forge.** Forge-функции исполняются на хостинге Atlassian (FaaS), а
  не в контейнере. Поэтому Docker здесь — это **воспроизводимая среда сборки и
  деплоя** (Node + Forge CLI + сохранённые креды в volume), а не рантайм
  приложения. Это самая честная интерпретация требования «Docker обязательно»
  для Forge-приложения.
- **Jira V3 API.** Задачи читаются через enhanced JQL search
  (`POST /rest/api/3/search/jql`, токен-пагинация). Назначение —
  `PUT /rest/api/3/issue/{key}/assignee`, приоритет —
  `PUT /rest/api/3/issue/{key}`.
- **Scopes:** `read:jira-work`, `write:jira-work`, `read:jira-user`.
- **CSP:** для inline-стилей Emotion/MUI в manifest включён
  `permissions.content.styles: [unsafe-inline]`.
- Все вызовы Jira идут `asUser()` — приложение действует от имени текущего
  пользователя и уважает его права в проекте.
