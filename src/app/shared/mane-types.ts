export type ManeRarity = 'Common' | 'Uncommon' | 'Rare' | 'Very Rare';

export const MANE_WITH_RARITY = [
  { name: 'Natural', rarity: 'Common' },

  { name: 'Half', rarity: 'Uncommon' },
  { name: 'Rough', rarity: 'Uncommon' },
  { name: 'Short', rarity: 'Uncommon' },
  { name: 'Bison', rarity: 'Uncommon' },
  { name: 'Caribou', rarity: 'Uncommon' },
  { name: 'Silky', rarity: 'Uncommon' },

  { name: 'Curly', rarity: 'Rare' },
  { name: 'Razor', rarity: 'Rare' },
  { name: 'Long', rarity: 'Rare' },
  { name: 'Sphinx', rarity: 'Rare' },

  { name: 'Barbary', rarity: 'Very Rare' },
  { name: 'Crested', rarity: 'Very Rare' },
  { name: 'Wire', rarity: 'Very Rare' },
  { name: 'Wrinkle', rarity: 'Very Rare' },
  { name: 'Yeti', rarity: 'Very Rare' },
  { name: 'Regal', rarity: 'Very Rare' },
] as const satisfies readonly { name: string; rarity: ManeRarity }[];

export type ManeTypeConfig = (typeof MANE_WITH_RARITY)[number];
export type RawManeType = ManeTypeConfig['name'];

export const RAW_MANE_TYPES = MANE_WITH_RARITY.map((mane) => mane.name) as readonly RawManeType[];

export const VARIANT_MANE_TYPES = [
  'Natural (Spicy)',
  'Half (Royal)',
  'Sphinx (Xolo)',
  'Razor (Mop)',
  'Razor (Royal)',
  'Long (Gala)',
  'Wrinkle (Devon)',
] as const;

export const MANE_TYPES: readonly (
  (typeof RAW_MANE_TYPES)[number] | (typeof VARIANT_MANE_TYPES)[number]
)[] = [...RAW_MANE_TYPES, ...VARIANT_MANE_TYPES].sort();
