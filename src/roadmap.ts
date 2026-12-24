/**
 * Роадмап обучения: фазы, темы, шаг «что сделать» и критерий «готово, когда»
 * у каждой темы.
 *
 * Версия от 24.12.2026: путь урезан со 148 тем на девять месяцев до 57 пунктов
 * на 24 недели и направлен на fullstack TypeScript (Next.js, NestJS,
 * PostgreSQL, ИИ-фичи). Первые недели — разбор собственного серверного кода.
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
  /** что сделать: конкретный шаг — какой файл открыть, что прочитать, что написать */
  how: string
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
  /** срок словами: «недели 4–9» */
  when: string
  /** зачем эта фаза — одна строка под заголовком */
  goal: string
  /** окно недель плана, когда фаза считается текущей; to = null — без конца */
  from: number
  to: number | null
  groups: RoadmapGroup[]
}

/** Плановая длина пути — 24 недели, около пяти с половиной месяцев */
export const PLAN_WEEKS = 24

/** День, когда составлена текущая версия плана: недели считаются не раньше него */
export const PLAN_START_DEFAULT = '2026-12-24'

/**
 * Точка отсчёта недель. Старт, записанный в документе до пересборки плана
 * (сентябрь 2026), относится к прежнему роадмапу — новый путь идёт с даты
 * пересборки. Более поздний старт («Начать заново» после неё) берётся как есть.
 */
export function planStart(startedAt: string): string {
  return startedAt && startedAt > PLAN_START_DEFAULT ? startedAt : PLAN_START_DEFAULT
}

type Tuple = readonly [id: string, title: string, how: string, hint: string, brand?: BrandId]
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
  goal: string
  groups: readonly RawGroup[]
}

const RAW: readonly RawPhase[] = [
    { id: 'base', icon: 'blocks', title: 'Свой бэкенд', when: 'недели 1–3', from: 1, to: 3,
      goal: 'Понять серверную часть «Системы жизни», которую писал ИИ. Новый код не пишем, читаем свой.', groups: [
      { name: 'Запрос и ответ', items: [
        ['http-methods', 'Методы HTTP: GET, PUT, DELETE',
          'Открой api/doc.ts и найди три ветки: req.method GET, PUT и DELETE. Прочитай на MDN страницу «HTTP request methods».',
          'Объясняю, почему сохранение у меня PUT и что будет, если запрос повторится'],
        ['http-status', 'Статусы ответа',
          'Выпиши все res.status(...) из api/doc.ts: 200, 400, 401, 404, 405, 409, 503. Про каждый скажи, в каком случае он уходит.',
          'Называю разницу между 400, 401 и 409 на примере своего кода'],
        ['http-headers', 'Заголовки и вкладка Network',
          'Открой приложение, DevTools → Network. Сохрани любую запись и разбери запрос к /api/doc: метод, заголовки, тело, ответ.',
          'Читаю запрос в Network и объясняю каждую строку'] ] },
      { name: 'Функция на Vercel', brand: 'vercel', items: [
        ['sls-model', 'Serverless-функция: от запроса до ответа',
          'Прочитай api/doc.ts сверху вниз: handler, req, res, подключение к базе. Документация Vercel, раздел Functions.',
          'Рассказываю путь запроса и почему нельзя хранить данные в переменной между вызовами'],
        ['sec-limits', 'Переменные окружения и секреты',
          'Найди в папке api все обращения к env: DATABASE_URL, ACCESS_CODES, TELEGRAM_BOT_TOKEN и остальные. Про каждую запиши, что в ней лежит и где она задаётся.',
          'Знаю, где живёт каждый ключ и почему его нет в git'] ] },
      { name: 'База в моём проекте', brand: 'postgresql', items: [
        ['own-schema', 'Мои таблицы: docs и doc_versions',
          'Открой sql/schema.sql. Объясни каждую колонку и её тип: text, jsonb, integer, timestamptz, primary key, unique.',
          'Рисую обе таблицы на бумаге по памяти'],
        ['own-cas', 'Сохранение без затирания: номер версии',
          'Найди в api/doc.ts запрос с on conflict ... do update. Проследи по шагам, что случится, если сохранить с телефона и компьютера одновременно.',
          'Объясняю вслух, как сервер отклоняет устаревшее сохранение и откуда берётся 409'] ] },
      { name: 'Telegram-бот', items: [
        ['own-bot', 'Бот: путь сообщения',
          'Прочитай api/telegram.ts и api/tgLogic.ts: как сообщение из Telegram попадает в функцию, как разбирается и что пишется в базу.',
          'Рассказываю путь сообщения от Telegram до документа без подглядывания'] ] } ] },

    { id: 'net', icon: 'globe', title: 'Node и API', when: 'недели 4–9', from: 4, to: 9,
      goal: 'Написать свой сервер руками: сначала на Express, потом на NestJS. Его чаще всего просят в fullstack-вакансиях.', groups: [
      { name: 'Node.js', brand: 'nodedotjs', items: [
        ['node-async', 'Один поток и блокирующий код',
          'nodejs.org → Learn → Asynchronous Work. Напиши сервер с тяжёлым циклом в одном роуте и проверь, что второй запрос ждёт.',
          'Объясняю, почему один цикл остановил весь сервер'] ] },
      { name: 'Первый сервер', items: [
        ['srv-express', 'Express: роуты и middleware',
          'Напиши руками API заметок: GET, POST, PUT, DELETE для /notes, данные в массиве. ИИ не пишет код, только отвечает на вопросы.',
          'Объясняю порядок middleware и что делает next()', 'express'],
        ['rest-design', 'REST: ресурсы и адреса',
          'Спроектируй на бумаге API магазина: товары, корзина, заказы. Для каждого действия выбери метод, адрес и статус ответа.',
          'Защищаю каждый адрес: почему такой метод и такой статус'],
        ['srv-validation', 'Проверка входных данных через zod',
          'Добавь в API заметок схему zod. Отправь мусор вместо тела запроса и добейся понятного ответа 400.',
          'Любой неверный запрос получает понятную ошибку, сервер не падает', 'zod'] ] },
      { name: 'NestJS', items: [
        ['nest-basics', 'Модуль, контроллер, сервис',
          'docs.nestjs.com: First steps, Controllers, Providers, Modules. Перепиши API заметок на NestJS.',
          'Объясняю, что лежит в контроллере, что в сервисе и зачем их разделять'],
        ['nest-di', 'Dependency Injection',
          'В том же проекте вынеси хранение заметок в отдельный сервис и подключи его в контроллер через конструктор.',
          'Объясняю, кто создаёт сервис и как он попадает в контроллер'],
        ['nest-pipes', 'Pipes и Guards',
          'docs.nestjs.com: Pipes, Guards. Добавь проверку тела запроса и роут, закрытый от запросов без ключа.',
          'Знаю, в каком порядке запрос проходит guard, pipe и контроллер'] ] },
      { name: 'Вход и пароли', items: [
        ['auth-hash', 'Хэширование паролей',
          'Добавь регистрацию: пароль хранится как хэш bcrypt или argon2. Посмотри в базе, что именно записалось.',
          'Объясняю, почему не sha256 и зачем нужна соль'],
        ['auth-sessions', 'Сессии и JWT, httpOnly cookie',
          'Добавь вход. Сначала положи токен в localStorage, потом переделай на httpOnly cookie и сравни в DevTools.',
          'Объясняю, чем рискует токен в localStorage'],
        ['auth-refresh', 'Access- и refresh-токены',
          'Нарисуй схему обновления токена по шагам и реализуй её в своём API.',
          'Рисую схему по памяти и показываю её в коде', 'jsonwebtokens'] ] },
      { name: 'Безопасность', items: [
        ['sec-sqli', 'SQL-инъекции',
          'Найди в api/doc.ts значения $1, $2 в запросах. Напиши в учебном проекте запрос склейкой строк и сломай его инъекцией.',
          'Показываю инъекцию на примере и объясняю, как от неё защищают параметры'] ] } ] },

    { id: 'db', icon: 'database', title: 'Базы данных', when: 'недели 8–13', from: 8, to: 13,
      goal: 'Писать SQL без подсказок и понимать, что делает Prisma. Про базу спрашивают на каждом собеседовании.', groups: [
      { name: 'SQL', items: [
        ['sql-select', 'SELECT, WHERE, ORDER BY, LIMIT',
          'Заведи учебный проект в Supabase. В SQL Editor создай таблицы users, products, orders и наполни их. Пиши запросы руками.',
          'Пишу выборку с фильтром и сортировкой без подсказок'],
        ['sql-joins', 'JOIN: inner и left',
          'На тех же таблицах выведи заказы с именем покупателя, потом покупателей без заказов.',
          'Объясняю, почему строки задвоились и чем left отличается от inner'],
        ['sql-group', 'GROUP BY и агрегаты',
          'Посчитай выручку по месяцам и трёх самых активных покупателей.',
          'Считаю итог по группам одним запросом'],
        ['sql-index', 'Индексы и EXPLAIN',
          'Вставь в таблицу сто тысяч строк, сравни EXPLAIN ANALYZE до и после create index.',
          'Вижу в плане Seq Scan и знаю, когда индекс поможет, а когда нет'] ] },
      { name: 'Postgres', brand: 'postgresql', items: [
        ['pg-types', 'Типы: uuid, timestamptz, jsonb, numeric',
          'Документация PostgreSQL, глава Data Types. Сверь с типами в своём sql/schema.sql.',
          'Объясняю, почему деньги не хранят во float и зачем timestamptz'],
        ['pg-constraints', 'Ограничения: первичный и внешний ключ, unique',
          'Добавь внешний ключ orders → users и проверь, что будет при удалении покупателя с разными on delete.',
          'Знаю, что случится со строками-потомками при удалении родителя'],
        ['pg-tx', 'Транзакции',
          'Напиши перевод денег между двумя счетами: begin, два update, commit. Оборви его посередине и посмотри на данные.',
          'Объясняю, что будет при двух одновременных списаниях'] ] },
      { name: 'Prisma', brand: 'prisma', items: [
        ['prisma-schema', 'Схема, связи и миграции',
          'Документация Prisma: Get started, Prisma Schema, Prisma Migrate. Подключи базу к проекту на NestJS и опиши те же таблицы.',
          'Пишу schema.prisma для магазина сам и применяю миграцию'],
        ['prisma-n1', 'Проблема N+1: include и select',
          'Включи вывод SQL в Prisma и посчитай, сколько запросов уходит на список заказов с покупателями.',
          'Нахожу N+1 в своём коде по логам запросов'] ] } ] },

    { id: 'front', icon: 'layout', title: 'Вопросы с собеседований', when: 'недели 10–14', from: 10, to: 14,
      goal: 'Фронтенд ты знаешь. Здесь то, что спрашивают вслух, а ответить без подготовки трудно.', groups: [
      { name: 'JavaScript', brand: 'javascript', items: [
        ['js-closures', 'Замыкания',
          'Напиши счётчик и функцию once на замыкании. Расскажи вслух, где живёт переменная.',
          'Объясняю замыкание своими словами за две минуты'],
        ['js-event-loop', 'Event loop: микро- и макрозадачи',
          'Реши пять задач «что выведет консоль» с setTimeout, Promise и async/await. Сначала ответ на бумаге, потом запуск.',
          'Предсказываю порядок вывода и объясняю его'],
        ['js-promises', 'Промисы и async/await',
          'Напиши свой Promise.all. Найди в коде приложения место, где ошибка запроса может потеряться.',
          'Ловлю ошибку в цепочке и знаю, где она пропадёт'] ] },
      { name: 'TypeScript', brand: 'typescript', items: [
        ['ts-generics', 'Generics',
          'TypeScript Handbook, глава Generics. Напиши типизированные groupBy и pick.',
          'Пишу функцию с generic и объясняю, как выводится тип'],
        ['ts-unions', 'Union, narrowing, discriminated union',
          'TypeScript Handbook, глава Narrowing. Опиши типом состояние запроса: idle, loading, error, success.',
          'Объясняю, как TypeScript сужает тип внутри if и switch'] ] },
      { name: 'React', brand: 'react', items: [
        ['react-render', 'Когда и почему компонент перерисовывается',
          'react.dev → Learn → Render and Commit. Открой React DevTools Profiler на своём приложении и найди лишнюю перерисовку.',
          'Объясняю, почему компонент перерисовался, глядя в Profiler'],
        ['react-effects', 'useEffect: зависимости, очистка, гонки',
          'react.dev → Learn → You Might Not Need an Effect. Найди в своём коде эффект, который можно убрать.',
          'Убираю гонку запросов при быстром вводе'] ] },
      { name: 'Next.js', brand: 'nextdotjs', items: [
        ['next-render', 'SSR, SSG, ISR, CSR, серверные и клиентские компоненты',
          'Документация Next.js: Server and Client Components. Сделай четыре страницы, по одной на каждый способ рендера.',
          'Для любой страницы выбираю способ рендера и объясняю почему'] ] } ] },

    { id: 'infra', icon: 'server', title: 'Свой проект и деплой', when: 'недели 13–18', from: 13, to: 18,
      goal: 'Один небольшой fullstack-проект, который ты можешь показать и объяснить целиком. Он пойдёт в резюме.', groups: [
      { name: 'Проект', items: [
        ['proj-fullstack', 'Проект: Next.js, NestJS, PostgreSQL',
          'Выбери простую задачу, например запись к мастеру: услуги, свободное время, бронь, вход для владельца. Каждую часть пишешь сам, ИИ проверяет.',
          'Проект работает, и я объясняю любой файл в нём'],
        ['test-unit', 'Тесты на логику',
          'Вынеси расчёт свободного времени в чистую функцию и покрой её тестами на vitest.',
          'Пишу тест до того, как чиню ошибку', 'vitest'] ] },
      { name: 'Docker', brand: 'docker', items: [
        ['docker-file', 'Dockerfile для сервера',
          'docs.docker.com → Get started. Собери образ своего NestJS-сервера и запусти его.',
          'Объясняю каждую строку своего Dockerfile'],
        ['docker-compose', 'compose: сервер и база одной командой',
          'Опиши в compose.yaml сервер и Postgres с volume, чтобы данные не пропадали.',
          'Проект поднимается одной командой на чистой машине'] ] },
      { name: 'Выкладка', items: [
        ['ci-actions', 'GitHub Actions: проверки на каждый PR',
          'Документация GitHub Actions, Quickstart. Добавь workflow: линт, тесты, сборка.',
          'Изменение с упавшим тестом нельзя влить в main', 'githubactions'],
        ['dep-vps', 'Деплой сервера',
          'Выложи NestJS-сервер на Railway, Fly.io или VPS, фронт на Vercel. Найди в логах свой запрос.',
          'Проект открыт по ссылке, и я знаю, где смотреть логи'] ] } ] },

    { id: 'ai', icon: 'sparkles', title: 'ИИ-фичи', when: 'недели 17–22', from: 17, to: 22,
      goal: 'Встроить модель в свой проект. Этого ждут от разработчика в вакансиях с AI в названии.', groups: [
      { name: 'Модель в продукте', brand: 'claude', items: [
        ['ai-api', 'Первый запрос к модели из своего сервера',
          'Документация Claude API: первый запрос через Messages API. Добавь в проект роут, который отвечает на вопрос клиента о записи.',
          'Объясняю, что такое messages, system и откуда берётся цена запроса'],
        ['ai-stream', 'Стриминг ответа в интерфейс',
          'Включи потоковую выдачу и покажи текст в React по мере генерации.',
          'Текст появляется по частям, и я объясняю, как он доходит до браузера'],
        ['ai-json', 'Ответ строго по схеме',
          'Заставь модель вернуть JSON с полями услуга, дата, время и проверь его через zod.',
          'Кривой ответ модели не ломает мой код'],
        ['ai-tools', 'Инструменты: модель вызывает мои функции',
          'Дай модели функцию «свободное время на дату», которая читает твою базу.',
          'Модель сама достаёт данные из моей базы, и я объясняю цикл вызова'],
        ['ai-review', 'Ревью кода, который написал ИИ',
          'Возьми любой файл из папки api, который писал ИИ. Найди в нём три места, которые ты бы изменил, и объясни почему.',
          'Нахожу ошибки ИИ до того, как они ушли в прод'] ] } ] },

    { id: 'job', icon: 'flag', title: 'Работа', when: 'с недели 10', from: 10, to: 24,
      goal: 'Откликаться параллельно с учёбой, не дожидаясь конца плана. Старт от 400–600 $.', groups: [
      { name: 'Отклики', items: [
        ['job-resume', 'Резюме и три кейса',
          'Собери резюме на одну страницу и опиши три проекта: что делает, из чего собран, что сделал ты. На русском и английском.',
          'Резюме лежит на hh.uz и в LinkedIn'],
        ['job-apply', 'Отклики каждый день',
          'С десятой недели 3–5 откликов в день: hh.uz, Telegram-каналы с вакансиями, LinkedIn. К каждому короткое письмо под вакансию.',
          'Отправлено 100 откликов'],
        ['talk-weekly', 'Раз в неделю рассказываю тему вслух',
          'Выбери одну отмеченную тему и объясни её вслух за пять минут, как на собеседовании. ИИ задаёт встречные вопросы.',
          'Держится четыре недели подряд'],
        ['job-upwork', 'Профиль на Upwork',
          'Собери профиль из тех же кейсов и отправляй 5–7 откликов в неделю. Граница опыта: 50 откликов.',
          'Профиль заполнен, отправлено 50 откликов'] ] } ] },

    { id: 'always', icon: 'repeat', title: 'Каждый день', when: 'весь план', from: 1, to: null,
      goal: 'Английский решает, сколько ты будешь зарабатывать через год.', groups: [
      { name: 'Английский', items: [
        ['en-daily', '30–45 минут в день',
          'Раздел English в приложении: грамматика, речь, слушание. День засчитан при двух блоках из трёх.',
          'Привычка держится 30 дней подряд'],
        ['en-a2', 'Уровень A2',
          'Читай документацию из тем роадмапа на английском, незнакомые слова складывай в Anki.',
          'Читаю документацию без переводчика'] ] } ] },

    { id: 'ms', icon: 'star', title: 'Контрольные точки', when: 'вехи плана', from: 1, to: null,
      goal: 'Четыре проверки, по которым видно, что план идёт.', groups: [
      { name: 'Вехи', items: [
        ['ms-1', 'Неделя 3',
          'Расскажи вслух, как устроена серверная часть «Системы жизни»: запрос, функция, база, бот.',
          'Объяснил свой бэкенд за десять минут без подглядывания'],
        ['ms-3', 'Неделя 9',
          'Напиши с нуля API на NestJS с входом по паролю. ИИ только проверяет.',
          'Сервер написан руками и работает'],
        ['ms-6', 'Неделя 18',
          'Выложи свой fullstack-проект и поставь в резюме «Fullstack TypeScript».',
          'Проект открыт по ссылке и описан в резюме'],
        ['ms-offer', 'Неделя 24',
          'Подведи итог: сколько откликов, собеседований, предложений. По нему решаем, что усиливать.',
          'Есть оффер или первый оплаченный заказ'] ] } ] }
  ]

export const ROADMAP: RoadmapPhase[] = RAW.map((p) => ({
  id: p.id,
  icon: p.icon,
  title: p.title,
  when: p.when,
  goal: p.goal,
  from: p.from,
  to: p.to,
  groups: p.groups.map((g) => ({
    name: g.name,
    brand: g.brand ?? null,
    items: g.items.map(([id, title, how, hint, brand]) => ({ id, title, how, hint, brand: brand ?? null })),
  })),
}))

/** Тема в общем списке: с id фазы и логотипом группы */
export type RoadmapEntry = RoadmapTopic & { phase: string; groupBrand: BrandId | null }

/** Все темы подряд — для счётчиков и «следующей темы» */
export const ROADMAP_TOPICS: RoadmapEntry[] = ROADMAP.flatMap((p) =>
  p.groups.flatMap((g) => g.items.map((t) => ({ ...t, phase: p.id, groupBrand: g.brand }))),
)

/**
 * Темы прежнего роадмапа, которых в урезанном нет. В списке их не видно и в
 * счётчики они не идут, но отметки по ним нормализация не выбрасывает: если
 * тему вернут, дата изучения окажется на месте.
 */
// prettier-ignore
const LEGACY_IDS: readonly string[] = [
  'ai-agent', 'ai-cc', 'ai-chunk', 'ai-cost', 'ai-embed', 'ai-evals', 'ai-mcp', 'ai-pgvector', 'ai-regress', 'algo-basics', 'algo-weekly', 'arch-fsd', 'arch-logic', 'auth-oauth', 'axios-basics', 'axios-errors', 'br-cors', 'br-dom', 'br-events', 'br-fetch', 'br-storage', 'ci-deploy', 'ci-secrets', 'css-anim', 'css-flex', 'css-grid', 'css-position', 'css-responsive', 'css-specificity', 'css-vars', 'dep-domain', 'dep-vercel', 'docker-volumes', 'en-b1', 'forms-rhf', 'git-branch', 'git-conflicts', 'git-flow', 'git-tools', 'go-conc', 'go-db', 'go-grpc', 'go-http', 'gql', 'html-a11y', 'html-forms', 'html-semantic', 'http-cache', 'js-array', 'js-destr', 'js-modules', 'js-proto', 'js-this', 'k8s', 'model-norm', 'model-rel', 'model-soft', 'ms-9', 'next-actions', 'next-cache', 'next-middleware', 'next-router', 'node-fs', 'node-runtime', 'obs-health', 'obs-logs', 'obs-sentry', 'perf-img', 'perf-lh', 'perf-split', 'pg-migrations', 'prisma-migrate', 'prisma-under', 'pwa-sw', 'q-hooks', 'q-lint', 'queues', 'react-memo', 'react-rsc', 'react-suspense', 'redis-cache', 'redis-queue', 'rest-errors', 'sb-auth', 'sb-edge', 'sb-rls', 'sec-csrf', 'sec-xss', 'sls-conn', 'sql-explain', 'sql-sub', 'srv-layers', 'state-choice', 'state-query', 'talk-journal', 'test-e2e', 'test-mocks', 'test-tl', 'ts-config', 'ts-unknown', 'ts-utility', 'ws',
]

/** Множество допустимых id — нормализация выбрасывает отметки по незнакомым */
export const ROADMAP_IDS: ReadonlySet<string> = new Set([...ROADMAP_TOPICS.map((t) => t.id), ...LEGACY_IDS])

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
