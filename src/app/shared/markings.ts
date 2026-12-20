export const genesMap = {
        M: { pheno: "marked", rarity: "Extremely Common", place: "start", placeOrder: 0 },
        C: { pheno: "collared", rarity: "Extremely Common", place: "start", placeOrder: 1 },
        A: { pheno: "accents", rarity: "Extremely Common", place: "end", placeOrder: 0 },
        G: { pheno: "greying", rarity: "Common", place: "start", placeOrder: 2 },
        Cr: { pheno: "cream", rarity: "Common", place: "start", placeOrder: 3 },
        Png: { pheno: "pangare", rarity: "Common", place: "end", placeOrder: 1 },
        Sd: { pheno: "saddle", rarity: "Common", place: "end", placeOrder: 7 },
        Bl: { pheno: "blanket", rarity: "Common", place: "end", placeOrder: 8 },
        Sbl: { pheno: "sable", rarity: "Common", place: "start", placeOrder: 5 },
        Sl: { pheno: "seal", rarity: "Common", place: "start", placeOrder: 4 },
        Rm: { pheno: "rainmarks", rarity: "Common", place: "end", placeOrder: 2 },
        Br: { pheno: "bearmarks", rarity: "Common", place: "end", placeOrder: 4 },
        Fl: { pheno: "flecking", rarity: "Common", place: "end", placeOrder: 5 },
        Pb: { pheno: "piebald", rarity: "Uncommon", place: "middle", placeOrder: 2 },
        D: { pheno: "dun", rarity: "Uncommon", place: "start", placeOrder: 6 },
        Sm: { pheno: "starmarks", rarity: "Uncommon", place: "end", placeOrder: 6 },
        Dp: { pheno: "dapples", rarity: "Uncommon", place: "end", placeOrder: 14 },
        Mrl: { pheno: "merle", rarity: "Uncommon", place: "middle", placeOrder: 3 },
        P: { pheno: "points", rarity: "Uncommon", place: "end", placeOrder: 9 },
        Q: { pheno: "quagga", rarity: "Uncommon", place: "end", placeOrder: 10 },
        Thy: { pheno: "thylacine", rarity: "Uncommon", place: "start", placeOrder: 7 },
        Ot: { pheno: "ottermarks", rarity: "Common", place: "end", placeOrder: 18 },
    };

    export const pointColors = {
      t: { pheno: 'tan' },
      l: { pheno: 'liver' },
      b: { pheno: 'black' },
      c: { pheno: 'lilac' },
      s: { pheno: 'rose' },
      o: { pheno: 'moss' },
    };

    export type PointColorKey = keyof typeof pointColors;

    export interface PointColorOption {
      code: PointColorKey;
      pheno: string;
    }
    export const pointColorOptions: PointColorOption[] = (
  Object.entries(pointColors) as [PointColorKey, (typeof pointColors)[PointColorKey]][]
).map(([code, meta]) => ({ code, pheno: meta.pheno }));

    export const needsPointColor = (marking: MarkingOption): boolean => {
      return marking.gene === 'Mrl' || marking.gene === 'P';
    };

    export type MarkingRarity = 'Extremely Common' | 'Common' | 'Uncommon';

    export interface MarkingOption {
      gene: keyof typeof genesMap;
      pheno: string;
      rarity: MarkingRarity;
      place: 'start' | 'middle' | 'end';
      placeOrder: number;
      selected: boolean;
      pointColor?: PointColorKey;
    }

    export interface MarkingGroup {
      rarity: MarkingRarity;
      markings: MarkingOption[];
    }

    const RARITY_ORDER: readonly MarkingRarity[] = ['Extremely Common', 'Common', 'Uncommon'];

    export const buildMarkingGroups = (selectedGenes = new Set<string>()): MarkingGroup[] => {
      const entries = (
        Object.entries(genesMap) as [
          keyof typeof genesMap,
          (typeof genesMap)[keyof typeof genesMap],
        ][]
      ).sort(([, a], [, b]) => a.pheno.localeCompare(b.pheno, 'en', { sensitivity: 'base' }));

      return RARITY_ORDER.map((rarity) => ({
        rarity,
        markings: entries
          .filter(([, meta]) => meta.rarity === rarity)
          .map(([gene, meta]) => ({
            gene,
            pheno: meta.pheno,
            rarity: meta.rarity as MarkingRarity,
            place: meta.place as 'start' | 'middle' | 'end',
            placeOrder: meta.placeOrder,
            selected: selectedGenes.has(gene),
          })),
      })).filter((group) => group.markings.length > 0);
    };
