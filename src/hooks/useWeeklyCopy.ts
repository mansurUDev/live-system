import { useCallback, useEffect, useState } from 'react'
import { dueForCopy, listCopies, saveCopy } from '../logic/copies'
import type { CopyInfo } from '../logic/copies'
import { useData } from '../state/DataProvider'

/** Проверку «не пора ли» делаем один раз за запуск, сколько бы мест ни спросило */
let checked = false

/**
 * Еженедельная копия документа на это устройство.
 *
 * Хук зовут из двух мест: в App — ради самой копии, в «Ещё» — ради списка и
 * кнопки «Сохранить сейчас». Поэтому автосохранение защищено флагом: два
 * вызова не должны делать две копии подряд.
 */
export function useWeeklyCopy(): {
  copies: CopyInfo[]
  last: number | null
  saving: boolean
  saveNow: () => Promise<void>
  refresh: () => Promise<void>
} {
  const { state } = useData()
  const [copies, setCopies] = useState<CopyInfo[]>([])
  const [saving, setSaving] = useState(false)

  const refresh = useCallback(async () => {
    setCopies(await listCopies())
  }, [])

  const saveNow = useCallback(async () => {
    setSaving(true)
    await saveCopy(state.doc)
    await refresh()
    setSaving(false)
  }, [state.doc, refresh])

  useEffect(() => {
    let alive = true
    void (async () => {
      const list = await listCopies()
      if (!alive) return
      setCopies(list)
      if (checked) return
      checked = true
      if (!dueForCopy(list[0]?.at ?? null)) return
      await saveCopy(state.doc)
      if (alive) setCopies(await listCopies())
    })()
    return () => {
      alive = false
    }
    // только при запуске: копия раз в неделю, а не на каждую правку документа
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return { copies, last: copies[0]?.at ?? null, saving, saveNow, refresh }
}
