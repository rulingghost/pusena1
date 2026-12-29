export type AppGender = 'female' | 'male' | 'other';

export function userGender(user?: { gender?: string | null } | null): AppGender | null {
  const raw = user?.gender;
  if (!raw) return null;
  const g = String(raw).trim().toLowerCase();
  if (g === 'male' || g === 'erkek') return 'male';
  if (g === 'female' || g === 'kadin' || g === 'kadın') return 'female';
  if (g === 'other') return 'other';
  return null;
}

export function isMaleUser(user?: { gender?: string | null } | null): boolean {
  return userGender(user) === 'male';
}

export function isFemaleUser(user?: { gender?: string | null } | null): boolean {
  return userGender(user) === 'female';
}

export function genderLabelTr(gender?: string | null): string {
  const g = userGender({ gender });
  if (g === 'male') return 'Erkek';
  if (g === 'female') return 'Kadın';
  return 'Belirtilmedi';
}

/**
 * Erkek hesaplarda regl/gebelik modülleri gösterilmez.
 * Kadın hesaplarda geçmişten kalan boş veya sadece relationship durumu varsa
 * otomatik olarak döngü modülü de kurtarılır.
 */
export function filterModulesForGender(modules: string[] | undefined, gender?: string | null): string[] {
  const g = userGender({ gender });
  const list = Array.isArray(modules) ? [...modules] : [];
  if (g === 'male') {
    return ['relationship'];
  }
  if (!list.includes('period') && !list.includes('pregnancy')) {
    return ['period', ...list];
  }
  return list;
}

export function defaultModulesForGender(gender?: string | null): string[] {
  if (userGender({ gender }) === 'male') return ['relationship'];
  return ['period'];
}
