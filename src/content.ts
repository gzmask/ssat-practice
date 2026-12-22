import wordBank from './words.json' with { type: 'json' }
import analogyBank from './analogies.json' with { type: 'json' }

const option = (text: string, explanation: string) => ({
  id: text.replaceAll(' ', '-'),
  text,
  explanation,
})
export type Option = ReturnType<typeof option>
export interface Item {
  id: string
  key: string
  options: Option[]
  variant: number
  senseId: string | null
}

export const senses = wordBank.map((word) => {
  const variants = word.synonyms.map((answer, variant): Item => {
    const best = option(answer, word.gloss)
    return {
      id: word.id + ':' + variant,
      senseId: word.id,
      variant,
      key: best.id,
      options: [
        best,
        ...Object.entries(word.distractors[variant]).map(([label, why]) =>
          option(label, why as string),
        ),
      ],
    }
  })
  return { ...word, variants }
})
export const analogies = analogyBank.map((a) => ({
  ...a,
  id: 'pair:' + a.from + ':' + a.stem,
  variant: 0,
  senseId: null,
  options: [a.key, ...a.others].map((label) => option(label, a.explanation)),
}))
export const bySense = Object.fromEntries(senses.map((s) => [s.id, s]))
export const byAnalogy = Object.fromEntries(analogies.map((a) => [a.id, a]))
export const items: Record<string, Item> = Object.fromEntries(
  [...senses.flatMap((s) => s.variants), ...analogies].map((q) => [q.id, q]),
)
