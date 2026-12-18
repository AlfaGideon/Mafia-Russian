// Пулы имён для автозаполнения лобби
export const RU_NAMES = ['Аня','Борис','Вера','Гена','Дина','Егор','Женя','Зина','Иван','Катя','Лёва','Маша','Нина','Олег','Паша','Рита','Слава','Таня','Ульяна','Фёдор','Элла','Юрий','Яна','Костя','Лена','Миша','Настя','Гоша','Соня','Витя']
export const EN_NAMES = ['Anna','Boris','Vera','Gene','Dina','Egor','Zhenya','Zina','Ivan','Kate','Lev','Masha','Nina','Oleg','Pasha','Rita','Slava','Tanya','Ulyana','Fyodor','Ella','Yuri','Yana','Kostya','Lena','Misha','Nastya','Gosha','Sonya','Vitya']

export function randomNames(count: number, lang: string): string[] {
  const pool = lang === 'en' ? EN_NAMES : RU_NAMES
  const shuffled = [...pool]
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]]
  }
  const out: string[] = []
  for (let i = 0; i < count; i++) out.push(shuffled[i % shuffled.length] + (i >= pool.length ? ` ${Math.floor(i / pool.length) + 1}` : ''))
  return out
}
