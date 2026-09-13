/**
 * Роадмап обучения: фазы, темы и критерий «что значит знать» у каждой темы.
 *
 * Статичное содержимое, а не часть документа: в облаке хранятся только отметки
 * (`doc.study.roadmap`, id темы → момент). Id тем стабильны — по ним же
 * отмечалось на странице-артефакте, с которой роадмап переехал в приложение
 * (13.09.2026). Переименовать тему можно, менять id — нет: отметка пропадёт.
 *
 * Иконки: у фазы — из набора интерфейса, у группы и темы — настоящий логотип
 * технологии, и только если он есть. У «Замыканий» или «HTTP» логотипа нет —
 * значит, и иконки нет: эмодзи вместо логотипов не подставляем.
 */

import type { BrandId } from './brands'
import type { IconName } from './nav'

export interface RoadmapTopic {
  id: string
  /** свой логотип темы, если он отличается от логотипа группы: Zod у «Сервера», Vitest у «Тестов» */
  brand: BrandId | null
  title: string
  /** критерий: что нужно уметь, чтобы поставить галочку */
  hint: string
}

export interface RoadmapGroup {
  name: string
  /** логотип технологии группы: React, Docker; у «HTTP» или «Auth» его нет */
  brand: BrandId | null
  items: RoadmapTopic[]
}

export interface RoadmapPhase {
  id: string
  icon: IconName
  title: string
  /** срок словами: «месяцы 1–2» */
  when: string
  /** окно недель плана, когда фаза считается текущей; to = null — без конца */
  from: number
  to: number | null
  groups: RoadmapGroup[]
}

/** Плановая длина пути — 9 месяцев */
export const PLAN_WEEKS = 39

/** Дата старта плана по умолчанию — день, когда роадмап был составлен */
export const PLAN_START_DEFAULT = '2026-09-13'

type Tuple = readonly [id: string, title: string, hint: string, brand?: BrandId]
interface RawGroup {
  name: string
  brand?: BrandId
  items: readonly Tuple[]
}
interface RawPhase {
  id: string
  icon: IconName
  title: string
  when: string
  from: number
  to: number | null
  groups: readonly RawGroup[]
}

const RAW: readonly RawPhase[] = [
    { id: 'base', icon: 'blocks', title: 'База', when: '1–2 недели', from: 1, to: 2, groups: [
      { name: 'HTML', brand: 'html5', items: [
        ['html-semantic', 'Семантика: header, nav, main, article', 'Объясняю, зачем скринридеру nav, а не div'],
        ['html-forms', 'Формы: типы input, name/value, валидация', 'Форма уходит на сервер без JS, и я знаю, что именно уйдёт'],
        ['html-a11y', 'Доступность: label, alt, aria-*, порядок фокуса', 'Прохожу свою страницу только с клавиатуры'] ] },
      { name: 'CSS', brand: 'css', items: [
        ['css-flex', 'Flexbox: justify, align, grow/shrink/basis, gap', 'Раскладываю шапку с меню без margin-хаков'],
        ['css-grid', 'Grid: template-columns, auto-fit + minmax, areas', 'Делаю адаптивную сетку карточек одной строкой'],
        ['css-position', 'Position и стек: relative, absolute, sticky, z-index', 'Знаю, что такое stacking context и почему z-index не сработал'],
        ['css-specificity', 'Каскад и специфичность, наследование', 'Считаю вес селектора и знаю, когда !important это ошибка'],
        ['css-vars', 'CSS-переменные и темы, prefers-color-scheme', 'Тёмная тема через токены, без дублирования правил'],
        ['css-responsive', 'Адаптив: media и container queries, rem, mobile-first', 'Объясняю, почему mobile-first, а не наоборот'],
        ['css-anim', 'Анимации: transition, keyframes, transform', 'Анимирую transform/opacity и знаю, почему не width'] ] },
      { name: 'JavaScript', brand: 'javascript', items: [
        ['js-closures', 'Замыкания и области видимости', 'Пишу счётчик на замыкании и объясняю, где живёт переменная'],
        ['js-this', 'this, call/apply/bind, стрелочные функции', 'Предсказываю this в методе, колбэке и стрелке'],
        ['js-proto', 'Прототипы и классы', 'Объясняю, что делает extends под капотом'],
        ['js-event-loop', 'Event loop: стек, микро- и макрозадачи', 'Объясняю, почему setTimeout(0) сработает после Promise.then'],
        ['js-promises', 'Промисы, async/await, Promise.all / allSettled', 'Ловлю ошибку в цепочке и знаю, где она потеряется'],
        ['js-modules', 'ES-модули: import/export, динамический import', 'Объясняю tree-shaking и почему default-экспорт хуже'],
        ['js-destr', 'Деструктуризация, spread, optional chaining', 'Пишу без подглядывания'],
        ['js-array', 'map / filter / reduce / find / some', 'Группирую массив по полю через reduce без подсказок'] ] },
      { name: 'TypeScript', brand: 'typescript', items: [
        ['ts-generics', 'Generics: <T>, extends, вывод типов', 'Пишу типизированную функцию groupBy'],
        ['ts-unions', 'Union / intersection, narrowing, discriminated union', 'Типизирую состояние запроса idle/loading/error/success'],
        ['ts-utility', 'Utility types: Partial, Pick, Omit, Record, ReturnType', 'Знаю, когда Omit, а когда новый тип'],
        ['ts-unknown', 'unknown vs any, type guards, satisfies', 'Парсю JSON без any'],
        ['ts-config', 'tsconfig: strict, paths, moduleResolution', 'Объясняю каждый флаг в своём tsconfig'] ] },
      { name: 'Браузер', items: [
        ['br-dom', 'DOM: выборка, создание узлов, dataset', 'Делаю список с удалением на чистом JS'],
        ['br-events', 'События: всплытие, делегирование, preventDefault', 'Объясняю, почему один обработчик на ul лучше сотни на li'],
        ['br-storage', 'localStorage, sessionStorage, cookies', 'Знаю, что где хранить и что уходит на сервер'],
        ['br-fetch', 'fetch: Request, Response, AbortController', 'Отменяю запрос при размонтировании'],
        ['br-cors', 'CORS: origin, preflight, credentials', 'Объясняю, почему браузер режет запрос, а curl нет'] ] },
      { name: 'Git', brand: 'git', items: [
        ['git-branch', 'Ветки, merge vs rebase, fast-forward', 'Объясняю, когда rebase опасен'],
        ['git-conflicts', 'Конфликты: ours/theirs, разрешение руками', 'Решил конфликт без паники и без ИИ'],
        ['git-tools', 'stash, cherry-pick, reset vs revert, reflog', 'Вернул «потерянный» коммит через reflog'],
        ['git-flow', 'PR-процесс: ветка, PR, ревью, squash', 'Веду свои проекты через PR даже в одиночку', 'github'] ] } ] },

    { id: 'net', icon: 'globe', title: 'Сеть и бэкенд', when: 'месяцы 1–2', from: 1, to: 8, groups: [
      { name: 'HTTP', items: [
        ['http-methods', 'Методы и идемпотентность', 'Объясняю, почему PUT можно повторить, а POST нет'],
        ['http-status', 'Статусы: 2xx / 3xx / 4xx / 5xx', 'Знаю разницу 401 и 403, 400 и 422'],
        ['http-headers', 'Заголовки, cookies, Content-Type', 'Читаю вкладку Network и понимаю каждую строку'],
        ['http-cache', 'Кэш: Cache-Control, ETag, 304', 'Объясняю, почему картинка не обновилась'] ] },
      { name: 'REST API', items: [
        ['rest-design', 'Ресурсы и URL: /users/:id/orders', 'Проектирую API для магазина на бумаге'],
        ['rest-errors', 'Формат ошибок, версии, пагинация', 'Объясняю cursor vs offset и когда что'] ] },
      { name: 'Клиент', items: [
        ['axios-basics', 'axios / обёртка над fetch: baseURL, интерсепторы', 'Подставляю токен и обновляю его в одном месте', 'axios'],
        ['axios-errors', 'Ошибки и retry: сеть vs 4xx vs 5xx', 'Знаю, что повторять, а что нет', 'axios'] ] },
      { name: 'Node.js', brand: 'nodedotjs', items: [
        ['node-runtime', 'Рантайм: модули, process.env, npm-скрипты', 'Объясняю разницу dependencies и devDependencies'],
        ['node-fs', 'fs, path, streams базово', 'Читаю большой файл потоком, а не целиком'],
        ['node-async', 'Однопоточность и блокирующий код', 'Объясняю, почему один цикл положил весь сервер'] ] },
      { name: 'Сервер', items: [
        ['srv-express', 'Express / Next Route Handlers: роутинг, middleware', 'Объясняю порядок middleware и next()', 'express'],
        ['srv-validation', 'Валидация входа через zod', 'Любой невалидный запрос получает понятную 400', 'zod'],
        ['srv-layers', 'Слои: route, service, repository', 'Показываю, где бизнес-логика, а где транспорт'] ] },
      { name: 'Auth', items: [
        ['auth-sessions', 'Сессии vs JWT, httpOnly cookie', 'Объясняю, почему токен в localStorage это риск'],
        ['auth-refresh', 'Access / refresh-токены, ротация, logout', 'Рисую диаграмму обновления токена', 'jsonwebtokens'],
        ['auth-oauth', 'OAuth 2.0 / OIDC: «Войти через Google»', 'Рассказываю поток по шагам: redirect, code, token'],
        ['auth-hash', 'Хэширование паролей: bcrypt / argon2, соль', 'Объясняю, почему не sha256'] ] },
      { name: 'Serverless', items: [
        ['sls-model', 'Функции Vercel: холодный старт, без состояния', 'Знаю, почему нельзя хранить кэш в переменной', 'vercel'],
        ['sls-conn', 'Соединения с БД в serverless, пул, pgbouncer', 'Объясняю, откуда «too many connections»'] ] },
      { name: 'Безопасность', items: [
        ['sec-xss', 'XSS: экранирование, dangerouslySetInnerHTML, CSP', 'Нахожу XSS в чужом коде'],
        ['sec-csrf', 'CSRF: SameSite, токены', 'Объясняю, как работает атака и что её ломает'],
        ['sec-sqli', 'SQL-инъекции: параметризованные запросы', 'Показываю инъекцию на примере и защиту'],
        ['sec-limits', 'Rate limit, секреты в env, .env вне git', 'Ни один ключ не лежит в репозитории'] ] } ] },

    { id: 'db', icon: 'database', title: 'Базы данных', when: 'месяцы 2–3', from: 5, to: 13, groups: [
      { name: 'SQL', items: [
        ['sql-select', 'SELECT, WHERE, ORDER BY, LIMIT', 'Пишу без подсказок'],
        ['sql-joins', 'JOIN: inner / left', 'Объясняю, почему строки задвоились'],
        ['sql-group', 'GROUP BY, HAVING, агрегаты', 'Считаю выручку по месяцам одним запросом'],
        ['sql-sub', 'Подзапросы и CTE (WITH)', 'Переписываю вложенный запрос в CTE'],
        ['sql-index', 'Индексы: b-tree, составные, покрывающие', 'Знаю, когда индекс не поможет'],
        ['sql-explain', 'EXPLAIN ANALYZE', 'Вижу seq scan и понимаю, что делать'] ] },
      { name: 'Postgres', brand: 'postgresql', items: [
        ['pg-types', 'Типы: uuid, timestamptz, jsonb, numeric', 'Объясняю, почему деньги не в float'],
        ['pg-tx', 'Транзакции и уровни изоляции', 'Объясняю, что будет при двух одновременных списаниях'],
        ['pg-constraints', 'Constraints: PK / FK / unique / check, ON DELETE', 'Знаю, что случится при удалении родителя'],
        ['pg-migrations', 'Миграции вперёд и назад, без даунтайма', 'Добавляю NOT NULL колонку в живую таблицу правильно'] ] },
      { name: 'Prisma', brand: 'prisma', items: [
        ['prisma-schema', 'schema.prisma: модели, relations, @@index', 'Пишу схему магазина без ИИ'],
        ['prisma-under', 'Что генерирует под капотом', 'Смотрю SQL в логах и понимаю его'],
        ['prisma-n1', 'N+1: include vs select', 'Нахожу N+1 в своём коде'],
        ['prisma-migrate', 'migrate dev / deploy, seed', 'Объясняю разницу dev и deploy'] ] },
      { name: 'Supabase', brand: 'supabase', items: [
        ['sb-rls', 'RLS-политики', 'Пишу policy «пользователь видит только своё» сам'],
        ['sb-auth', 'Auth, storage, realtime', 'Знаю, что где живёт и как это дёргать'],
        ['sb-edge', 'Edge functions vs Vercel functions', 'Объясняю, когда что'] ] },
      { name: 'Redis', brand: 'redis', items: [
        ['redis-cache', 'Кэш с TTL, инвалидация', 'Кэширую тяжёлый запрос и сбрасываю при изменении'],
        ['redis-queue', 'Очереди и rate limit на Redis', 'Делаю лимит 10 запросов в минуту'] ] },
      { name: 'Моделирование', items: [
        ['model-norm', 'Нормализация: 1NF–3NF', 'Знаю, когда денормализовать'],
        ['model-rel', '1:N и M:N через junction-таблицу', 'Рисую схему «пользователи, курсы, записи»'],
        ['model-soft', 'Soft delete, created_at / updated_at', 'Объясняю плюсы и минусы soft delete'] ] } ] },

    { id: 'infra', icon: 'server', title: 'Инфраструктура', when: 'месяцы 3–4', from: 9, to: 17, groups: [
      { name: 'Docker', brand: 'docker', items: [
        ['docker-file', 'Dockerfile для Node: слои, multi-stage', 'Образ меньше 200 МБ и собирается с кэшем'],
        ['docker-compose', 'compose: app + postgres + redis', 'Проект поднимается одной командой'],
        ['docker-volumes', 'Volumes, сети, env', 'Данные не теряются при пересборке'] ] },
      { name: 'CI/CD', items: [
        ['ci-actions', 'GitHub Actions: lint, test, build на PR', 'Красный PR нельзя смержить', 'githubactions'],
        ['ci-secrets', 'Секреты, кэш зависимостей', 'Пайплайн проходит за пару минут'],
        ['ci-deploy', 'Деплой по merge в main', 'Объясняю разницу CI и CD'] ] },
      { name: 'Деплой', items: [
        ['dep-vercel', 'Vercel: env по окружениям, preview-деплои', 'У каждого PR своя ссылка', 'vercel'],
        ['dep-vps', 'Railway / Fly / VPS: процесс, порт, логи', 'Задеплоил бэкенд не на Vercel'],
        ['dep-domain', 'Домены, DNS, HTTPS', 'Объясняю, что такое A-запись и откуда сертификат'] ] },
      { name: 'Тесты', items: [
        ['test-unit', 'vitest: unit-тесты чистых функций', 'Пишу тест до фикса бага', 'vitest'],
        ['test-tl', 'Testing Library: роли, userEvent', 'Тестирую форму как пользователь, не по классам', 'testinglibrary'],
        ['test-e2e', 'Playwright: e2e основного сценария', 'Сценарий «регистрация, покупка» гоняется в CI'],
        ['test-mocks', 'Моки: msw, vi.mock', 'Знаю, когда мок вредит'] ] },
      { name: 'Наблюдаемость', items: [
        ['obs-logs', 'Структурные логи (pino), уровни', 'По логу нахожу запрос пользователя'],
        ['obs-sentry', 'Sentry: ошибки с контекстом', 'Ошибка приходит с юзером и стеком', 'sentry'],
        ['obs-health', 'healthcheck, uptime', 'Есть /health и мониторинг'] ] },
      { name: 'Качество', items: [
        ['q-lint', 'eslint / oxlint + prettier', 'Конфиг свой, а не скопированный', 'eslint'],
        ['q-hooks', 'husky + lint-staged + commitlint', 'Плохой коммит не проходит'] ] } ] },

    { id: 'front', icon: 'layout', title: 'Фронтенд глубже', when: 'месяцы 3–5', from: 9, to: 21, groups: [
      { name: 'React', brand: 'react', items: [
        ['react-render', 'Рендер и реконсиляция', 'Объясняю, почему компонент перерисовался'],
        ['react-memo', 'memo / useMemo / useCallback', 'Знаю, когда они вредят'],
        ['react-effects', 'useEffect: зависимости, cleanup, гонки', 'Убираю гонку запросов при быстром вводе'],
        ['react-suspense', 'Suspense, lazy, error boundaries', 'Ошибка одного виджета не роняет страницу'],
        ['react-rsc', 'Server vs Client Components', 'Объясняю, где проходит граница use client'] ] },
      { name: 'Next.js', brand: 'nextdotjs', items: [
        ['next-router', 'App Router: layouts, loading, error', 'Строю вложенные layout без дублирования'],
        ['next-render', 'SSR / SSG / ISR / CSR', 'Для каждой страницы выбираю и объясняю почему'],
        ['next-actions', 'Server actions, формы, revalidate', 'Форма без API-роута и без клиентского fetch'],
        ['next-cache', 'Кэширование fetch, revalidateTag', 'Отвечаю на «почему данные старые»'],
        ['next-middleware', 'middleware: auth-редиректы, i18n', 'Закрываю раздел для неавторизованных'] ] },
      { name: 'Состояние', items: [
        ['state-choice', 'Где живёт состояние: URL, локальное, Zustand, React Query', 'Обосновываю выбор для каждого куска'],
        ['state-query', 'React Query: кэш, staleTime, mutations, optimistic', 'Делаю optimistic update с откатом', 'reactquery'] ] },
      { name: 'Формы', items: [
        ['forms-rhf', 'react-hook-form + zod', 'Одна схема на клиент и сервер', 'reacthookform'] ] },
      { name: 'Производительность', items: [
        ['perf-lh', 'Lighthouse, Web Vitals: LCP / CLS / INP', 'Объясняю каждую метрику и как её улучшить', 'lighthouse'],
        ['perf-split', 'Code splitting, bundle analyzer', 'Нашёл и выкинул тяжёлую зависимость'],
        ['perf-img', 'Изображения: next/image, форматы, lazy', 'Страница с картинками грузится быстро на 3G'] ] },
      { name: 'PWA', brand: 'pwa', items: [
        ['pwa-sw', 'Service worker, manifest, offline', 'Объясняю стратегии кэша и их ловушки'] ] },
      { name: 'Архитектура', items: [
        ['arch-fsd', 'Слои и границы модулей', 'Новый человек находит код по названию папки'],
        ['arch-logic', 'Бизнес-логика в чистых функциях', 'Логика тестируется без React'] ] } ] },

    { id: 'ai', icon: 'sparkles', title: 'ИИ-фичи', when: 'месяцы 5–9', from: 18, to: 39, groups: [
      { name: 'API моделей', items: [
        ['ai-api', 'Вызов Claude / OpenAI: messages, system, temperature', 'Первый запрос из своего бэкенда', 'claude'],
        ['ai-stream', 'Стриминг ответа в UI', 'Текст появляется по мере генерации'],
        ['ai-cost', 'Токены и стоимость', 'Считаю цену фичи до запуска'] ] },
      { name: 'Structured output', items: [
        ['ai-json', 'JSON-схема ответа + zod-валидация', 'Модель не может сломать мой тип'] ] },
      { name: 'Tool use', items: [
        ['ai-tools', 'Функции, которые вызывает модель', 'Модель сама достаёт данные из моей БД'] ] },
      { name: 'RAG', items: [
        ['ai-embed', 'Эмбеддинги и cosine similarity', 'Объясняю на пальцах, что такое вектор текста'],
        ['ai-pgvector', 'pgvector в Supabase: индекс, запрос', 'Поиск по смыслу в своих заметках', 'postgresql'],
        ['ai-chunk', 'Чанкинг документов, реранкинг', 'Знаю, почему ответ не нашёл нужный кусок'] ] },
      { name: 'Агенты', items: [
        ['ai-agent', 'Цикл «подумай, вызови, проверь», лимиты шагов', 'Агент не уходит в бесконечный цикл'],
        ['ai-mcp', 'MCP базово', 'Написал сервер с одним инструментом', 'modelcontextprotocol'] ] },
      { name: 'Evals', items: [
        ['ai-evals', 'Тест-кейсы и метрики для ИИ-фичи', 'Есть набор из 30+ примеров с ожидаемым ответом'],
        ['ai-regress', 'Регрессии при смене промпта или модели', 'Смена промпта прогоняется через evals в CI'] ] },
      { name: 'Инструменты', items: [
        ['ai-cc', 'Claude Code / Cursor осознанно', 'Планирую, ревьюю, понимаю каждую строку', 'claude'],
        ['ai-review', 'Ревью сгенерированного кода', 'Нахожу ошибки ИИ до того, как они уйдут в прод'] ] } ] },

    { id: 'always', icon: 'repeat', title: 'Постоянно', when: 'каждый день', from: 1, to: null, groups: [
      { name: 'Английский', items: [
        ['en-daily', '30–45 минут в день: Anki + документация', 'Привычка держится 30 дней подряд'],
        ['en-a2', 'A2', 'Читаю документацию без переводчика'],
        ['en-b1', 'B1', 'Созвон 20 минут на английском о своём проекте'] ] },
      { name: 'Алгоритмы', items: [
        ['algo-basics', 'Массивы, хэш-мапы, строки, two pointers', 'Решаю easy без подсказок'],
        ['algo-weekly', '2 задачи LeetCode в неделю', 'Держится 30 дней', 'leetcode'] ] },
      { name: 'Умение объяснять', items: [
        ['talk-weekly', 'Раз в неделю объясняю модуль вслух', 'Как на собеседовании, с встречными вопросами'],
        ['talk-journal', 'Журнал «что понял»', 'Запись после каждого разбора'] ] } ] },

    { id: 'later', icon: 'hourglass', title: 'Потом', when: 'после 9 месяцев', from: 40, to: null, groups: [
      { name: 'Go', brand: 'go', items: [
        ['go-http', 'net/http, роутинг', 'CRUD-сервис без фреймворка'],
        ['go-db', 'pgx / sqlc, миграции', 'Типобезопасные запросы'],
        ['go-conc', 'Горутины, каналы, context', 'Объясняю, откуда утечка горутин'],
        ['go-grpc', 'gRPC базово', 'Сервис общается с другим по proto'] ] },
      { name: 'Остальное', items: [
        ['gql', 'GraphQL: схема, резолверы', 'Знаю, когда он не нужен', 'graphql'],
        ['ws', 'WebSockets / SSE', 'Чат или live-обновления'],
        ['queues', 'Очереди (BullMQ)', 'Тяжёлая задача уходит в фон'],
        ['k8s', 'Kubernetes базово', 'Понимаю pod, deployment, service', 'kubernetes'] ] } ] },

    { id: 'ms', icon: 'flag', title: 'Контрольные точки', when: 'вехи плана', from: 1, to: null, groups: [
      { name: 'Вехи', items: [
        ['ms-1', 'Месяц 1', 'Модуль «Системы жизни» переписан руками и объяснён на «собеседовании»'],
        ['ms-3', 'Месяц 3', 'CRUD-сервис с Postgres написан с нуля без ИИ'],
        ['ms-6', 'Месяц 6', 'Свой фуллстек-проект задеплоен, в резюме «Fullstack TypeScript»'],
        ['ms-9', 'Месяц 9', 'ИИ-фича с evals в продакшене, пересмотр рынка'] ] } ] }
  ]

export const ROADMAP: RoadmapPhase[] = RAW.map((p) => ({
  id: p.id,
  icon: p.icon,
  title: p.title,
  when: p.when,
  from: p.from,
  to: p.to,
  groups: p.groups.map((g) => ({
    name: g.name,
    brand: g.brand ?? null,
    items: g.items.map(([id, title, hint, brand]) => ({ id, title, hint, brand: brand ?? null })),
  })),
}))

/** Тема в общем списке: с id фазы и логотипом группы */
export type RoadmapEntry = RoadmapTopic & { phase: string; groupBrand: BrandId | null }

/** Все темы подряд — для счётчиков и «следующей темы» */
export const ROADMAP_TOPICS: RoadmapEntry[] = ROADMAP.flatMap((p) =>
  p.groups.flatMap((g) => g.items.map((t) => ({ ...t, phase: p.id, groupBrand: g.brand }))),
)

/** Множество допустимых id — нормализация выбрасывает отметки по незнакомым */
export const ROADMAP_IDS: ReadonlySet<string> = new Set(ROADMAP_TOPICS.map((t) => t.id))

/** Номер недели плана: 1 в день старта, дальше по семь дней */
export function planWeek(startedAt: string, now: number): number {
  const start = new Date(startedAt + 'T00:00:00').getTime()
  if (!Number.isFinite(start)) return 1
  const w = Math.floor((now - start) / (7 * 864e5)) + 1
  return w < 1 ? 1 : w
}

/** Фаза «сейчас»: окно недель накрывает текущую; служебные фазы без окна не считаются */
export function isPhaseNow(p: RoadmapPhase, week: number): boolean {
  if (p.id === 'always' || p.id === 'ms') return false
  return week >= p.from && (p.to === null || week <= p.to)
}

/** Первая неотмеченная тема, начиная с текущих фаз, затем по порядку */
export function nextTopic(done: Record<string, string>, week: number): RoadmapEntry | null {
  const now = ROADMAP.filter((p) => isPhaseNow(p, week)).map((p) => p.id)
  const ordered = [...ROADMAP_TOPICS].sort((a, b) => Number(now.includes(b.phase)) - Number(now.includes(a.phase)))
  return ordered.find((t) => !done[t.id]) ?? null
}
