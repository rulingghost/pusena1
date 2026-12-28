/**
 * Pusena Editorial Typography System
 * Serif display headings (Lora) paired with humanist geometric UI sans (Plus Jakarta Sans).
 * Full Turkish diacritic coverage (ç, ğ, ı, İ, ö, ş, ü).
 */
export const Fonts = {
  serifMedium: 'Lora_500Medium',
  serifSemiBold: 'Lora_600SemiBold',
  serifBold: 'Lora_700Bold',
  sansRegular: 'PlusJakartaSans_400Regular',
  sansMedium: 'PlusJakartaSans_500Medium',
  sansSemiBold: 'PlusJakartaSans_600SemiBold',
  sansBold: 'PlusJakartaSans_700Bold',
} as const;

export const FontAssets = {
  Lora_500Medium: require('@/assets/fonts/Lora_500Medium.ttf'),
  Lora_600SemiBold: require('@/assets/fonts/Lora_600SemiBold.ttf'),
  Lora_700Bold: require('@/assets/fonts/Lora_700Bold.ttf'),
  PlusJakartaSans_400Regular: require('@/assets/fonts/PlusJakartaSans_400Regular.ttf'),
  PlusJakartaSans_500Medium: require('@/assets/fonts/PlusJakartaSans_500Medium.ttf'),
  PlusJakartaSans_600SemiBold: require('@/assets/fonts/PlusJakartaSans_600SemiBold.ttf'),
  PlusJakartaSans_700Bold: require('@/assets/fonts/PlusJakartaSans_700Bold.ttf'),
};
