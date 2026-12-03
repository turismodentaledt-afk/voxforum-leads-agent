// Asnjëherë mos i dërgo hash-et e fjalëkalimeve te browser-i (as admini). Kthen "hasPassword".
export function stripSecrets<T extends { passwordHash?: string | null }>(p: T): Omit<T, 'passwordHash'> & { hasPassword: boolean } {
  const { passwordHash, ...rest } = p
  return { ...rest, hasPassword: !!passwordHash }
}
