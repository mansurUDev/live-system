/**
 * Сравнение названий «по-человечески»: для человека «Хиромия» и «хиромия. » —
 * одна и та же запись, и дубль он заводит именно так, не заметив первую.
 * Поэтому регистр, лишние пробелы, ё/е и хвостовая пунктуация при сравнении
 * не считаются: они не меняют смысла названия.
 */
export function normTitle(s: string): string {
  return s
    .trim()
    .replace(/\s+/g, ' ')
    .toLowerCase()
    .replace(/ё/g, 'е')
    .replace(/[.!?…:;,]+$/, '')
    .trim()
}

/** Одно ли это название. Пустое не совпадает ни с чем — иначе дублем стало бы всё */
export function sameTitle(a: string, b: string): boolean {
  const x = normTitle(a)
  return x !== '' && x === normTitle(b)
}

/**
 * Есть ли уже такое название в списке. Возвращается запись **как она записана**:
 * человеку показывают его же название из списка, а не приведённую форму —
 * так он узнаёт запись и понимает, что дубль не выдуман.
 */
export function findDuplicate(title: string, existing: readonly string[]): string | null {
  return existing.find((x) => sameTitle(title, x)) ?? null
}
