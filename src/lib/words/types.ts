/**
 * The word cloud's model, shared by the home section and both backends (demo and Supabase).
 * Guests answer a prompt (`wedding.words.prompts`) in a word or two; the cloud shows every
 * answer, sized by how many guests gave it. One answer per prompt per device: answering again
 * changes it. The database checks every answer again by the same rules (validate.ts).
 */

/** One answer in the cloud and how many guests gave it. `text` is normalized (validate.ts). */
export type WordCount = { text: string; count: number }

export type WordsErrorReason = 'invalid' | 'throttled' | 'network' | 'unknown'

export class WordsError extends Error {
  constructor(
    readonly reason: WordsErrorReason,
    message: string,
  ) {
    super(message)
  }
}

export interface WordsBackend {
  kind: 'demo' | 'supabase'
  /** The cloud as the build knows it before anything loads: sample words in the demo, nothing from Supabase. */
  initial(promptId: string): WordCount[]
  list(promptId: string): Promise<WordCount[]>
  /** Saves this device's answer to the prompt (replacing an earlier one) and returns the cloud after it. */
  submit(promptId: string, text: string): Promise<WordCount[]>
}
