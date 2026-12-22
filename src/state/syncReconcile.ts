import { sameDoc } from '../logic/merge'
import type { Doc } from '../types'

export type SyncPlan =
  /** в облаке пусто — заливаем то, что накопилось на устройстве */
  | { kind: 'push-initial' }
  /** берём облако как есть: свежее устройство либо расхождение, которое нечем слить */
  | { kind: 'apply-cloud'; version: number }
  /** облако и устройство совпадают — остаётся освежить точку согласования */
  | { kind: 'in-sync'; version: number }
  /** облако на нашей версии, а документы разошлись — уезжает наше */
  | { kind: 'push-local'; version: number }
  /** облако ушло вперёд, база есть — объединяем обе стороны */
  | { kind: 'merge'; version: number }

/**
 * Что делать с ответом облака при загрузке. Чистая таблица: в хуке не должно
 * остаться ни одного нетривиального решения — React-окружения в тестах нет,
 * поэтому всё, что ветвится, живёт здесь и проверяется в node.
 *
 * Ключевое отличие от прежней версии: «есть ли неотправленные правки» больше не
 * флаг в памяти вкладки, а факт — локальный документ отличается от базы. Флаг
 * умирал вместе с вкладкой, и правка, не успевшая уехать до закрытия, на
 * следующей загрузке выглядела как «ничего своего нет» и молча заменялась
 * облаком. Именно так пропал вечерний сериал.
 *
 * `known === 0` остаётся особым случаем: устройство видит облако впервые, а
 * локально лежит стартовый документ — заливать его поверх живого аккаунта
 * нельзя ни при каких обстоятельствах.
 */
export function planSync(
  pulled: { doc: Doc | null; version: number },
  known: number,
  base: Doc | null,
  local: Doc,
): SyncPlan {
  if (!pulled.doc) return { kind: 'push-initial' }
  if (known === 0) return { kind: 'apply-cloud', version: pulled.version }

  if (pulled.version > known) {
    // без базы объединять нечем: аддитивное слияние воскресило бы всё, что
    // удалили на другом устройстве, — уступаем облаку, как раньше
    return base ? { kind: 'merge', version: pulled.version } : { kind: 'apply-cloud', version: pulled.version }
  }

  // облако не новее нашего: его содержимое и есть наша база
  if (sameDoc(pulled.doc, local)) return { kind: 'in-sync', version: pulled.version }
  return { kind: 'push-local', version: pulled.version }
}

/**
 * Стоит ли перечитать облако при возврате на вкладку.
 *
 * Вкладку могут не закрывать сутками: без этого макбук показывал бы вчерашнее
 * состояние до перезагрузки. Неотправленные правки чтению больше не мешают —
 * они не теряются, а участвуют в слиянии.
 */
export function shouldPullOnResume(opts: { enabled: boolean; busy: boolean }): boolean {
  return opts.enabled && !opts.busy
}

/**
 * Пропускать ли отправку, когда документ совпал с базой.
 *
 * Обычно совпадение значит «в облаке ровно это и лежит» — отправлять нечего.
 * Но если последняя отправка была keepalive при уходе со страницы, ответ никто
 * не читал и точка согласования не сдвинулась: в облаке уже другое тело, а
 * база осталась прежней. Тогда молчание стирает откат — например «Отменить»
 * сразу после удаления, — и запись исчезает во второй раз, уже насовсем.
 */
export function shouldSkipPush(sameAsBase: boolean, flushedUnconfirmed: boolean): boolean {
  return sameAsBase && !flushedUnconfirmed
}

/**
 * Где сейчас лежит текущий документ — для отметки «сохранено» у кнопок.
 *
 * - `synced` — облако подтвердило ровно это тело;
 * - `pending` — отправка идёт или запланирована, подтверждения ещё нет;
 * - `local` — облака нет (не настроено, нет сети, код не в списке), документ
 *   записан в хранилище браузера;
 * - `cloud-error` — облако ответило ошибкой, документ записан в браузере;
 * - `failed` — облако не подтвердило, и в браузер записать не удалось.
 */
export type SaveState = 'synced' | 'pending' | 'local' | 'cloud-error' | 'failed'

export function saveStateOf(
  status: 'off' | 'denied' | 'idle' | 'saving' | 'error',
  /** облако подтвердило именно текущий документ, а не один из прежних */
  syncedIsCurrent: boolean,
  /** последняя запись в хранилище браузера удалась */
  localOk: boolean,
): SaveState {
  if (status === 'saving') return 'pending'
  // «idle» без подтверждения — правка ждёт отправки: пауза перед запросом ещё идёт
  if (status === 'idle') return syncedIsCurrent ? 'synced' : 'pending'
  if (!localOk) return 'failed'
  return status === 'error' ? 'cloud-error' : 'local'
}
