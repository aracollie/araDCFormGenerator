// Mutations and how are they found on genos
export const mutationRules: Array<[string, RegExp]> = [
  ['Albino', /\balbino\b/i],
  ['Bloodmarked', /\bbloodmark(?:ed)?\b/i],
  ['Bronze Cross', /\bbronze cross\b/i],
  ['Chimerism', /\b(?:chimerism|chimera)\b/i],
  ['Gold Cross', /\bgold cross\b/i],
  ['Harlequin', /\bharlequin\b/i],
  ['Iridescent', /\b(?:iridescent|iridescence)\b/i],
  ['Leucistic', /\bleucistic\b/i],
  ['Marbled', /\bmarbled\b/i],
  ['Melanistic', /\bmelanistic\b/i],
  ['Obsidian', /\bobsidian\b/i],
  ['Reversal', /\breversal\b/i],
  ['Silver Cross', /\bsilver cross\b/i],
];

// Only the names of the mutations
export const mutationNames: string[] = mutationRules.map(([name]) => name);
