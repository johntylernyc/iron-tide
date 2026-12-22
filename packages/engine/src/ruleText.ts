/** Small wording helpers so rule text states numbers from the engine instead of typing them (#270). */
const ORD = ["zeroth", "first", "second", "third", "fourth", "fifth", "sixth", "seventh", "eighth", "ninth", "tenth"];
/** 4 -> "fourth". */
export const ordinal = (n: number) => ORD[n] ?? `${n}th`;
/** 2 -> "half", 3 -> "a third", 4 -> "a quarter". */
export const part = (divisor: number) => divisor === 2 ? "half" : divisor === 3 ? "a third" : divisor === 4 ? "a quarter" : `1/${divisor}`;
/** ["a", "b", "c"] -> "a, b and c". */
export const listAnd = (xs: readonly string[]) => xs.length <= 1 ? (xs[0] ?? "") : `${xs.slice(0, -1).join(", ")} and ${xs.at(-1)}`;
/** ["a", "b", "c"] -> "a, b or c". */
export const listOr = (xs: readonly string[]) => xs.length <= 1 ? (xs[0] ?? "") : `${xs.slice(0, -1).join(", ")} or ${xs.at(-1)}`;
/** 1 -> "1 infantry", 2 -> "2 infantry"; with a plural, 2 -> "2 credits". */
export const count = (n: number, one: string, many = one) => `${n} ${n === 1 ? one : many}`;
/** Winter rounds up to the turn limit, e.g. "4, 8, 12 and 16". */
export const winterRounds = (perYear: number, limit: number) => listAnd(Array.from({ length: Math.floor(limit / perYear) }, (_, i) => String((i + 1) * perYear)));
