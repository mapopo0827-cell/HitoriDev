// Object.keys / entries の、キーの型が残る版。undefined なら空
export const keys = <T extends object>(o: T | undefined | null) => Object.keys(o ?? {}) as Extract<keyof T, string>[];
export const entries = <T extends object>(o: T) => Object.entries(o) as [Extract<keyof T, string>, NonNullable<T[keyof T]>][];
