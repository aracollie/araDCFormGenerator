import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MANE_TYPES } from '../shared/mane-types';
import { BUILD_TYPES } from '../shared/builds';
import { ADDABLE_PHYSICAL_TRAIT_NAMES, BASE_COAT_ORDER, BaseName, DECOR_NAMES, HEALTH_DEFECTS, HEALTH_STATUSES, SPECIAL_BASE_COATS } from './dc-data';
import { mutationRules } from '../shared/mutations';


const GENOTYPE_LINE_PATTERN =
  /^(?:Genotype\s*:\s*)?[A-Za-z0-9+.-]+(?:\/[A-Za-z0-9+.-]+)+(?:\s*\/\/\s*[A-Za-z0-9+.-]+(?:\/[A-Za-z0-9+.-]+)+)?$/i;

type BaseCoatOption = { base: BaseName; name: string; selected: boolean };
type DecorOption = { name: string; checked: boolean; quantity: number | null };
type DecorGroup = { type: string; options: DecorOption[] };
type GenoPhysicalTrait = { name: string; carried: boolean };
type AddablePhysicalTrait = { name: string; selected: boolean; carried: boolean };
type GenderChangeMethod = 'potaToken' | 'metamorphosisMixture';

@Component({
  imports: [FormsModule],
  selector: 'app-dcforms',
  templateUrl: './dcforms.html',
})
export class DCForms {
  protected readonly title = signal('DC Form Generator');
  protected geno = '';
  protected genoPhysicalTraits: GenoPhysicalTrait[] = [];
  protected addingTraits = false;
  protected addablePhysicalTraits: AddablePhysicalTrait[] = ADDABLE_PHYSICAL_TRAIT_NAMES.map(
    (name) => ({ name, selected: false, carried: false }),
  );
  protected litter = '';
  protected proofOfOwnership = '';
  protected registeredName = '';
  protected nicknames = '';
  protected ownerOrTribe = '';
  protected tribeOwned = false;
  protected soulPool = false;
  protected useHpTokens = false;
  protected usePotaRevive = false;
  protected usePotaMarkings = false;
  protected genderChangeMethod: GenderChangeMethod | '' = '';
  protected potaTokenQuantity: number | null = 1;
  protected finalGenoAndPheno = '';
  protected formType = 'Main Thread Form';
  protected decorGroups: DecorGroup[] = DECOR_NAMES.map((group) => ({
    type: group.type,
    options: group.names.map((name) => ({ name, checked: false, quantity: 1 })),
  }));
  protected specialBaseCoat = false;
  protected baseCoatOptions: BaseCoatOption[] = BASE_COAT_ORDER.flatMap((base: BaseName) =>
    SPECIAL_BASE_COATS[base].map((name) => ({ base, name, selected: false })),
  );
  protected designer = '';
  protected collaborativeDesigner = '';
  protected editsBy = '';
  protected resourcesBy = '';
  protected result = '';
  protected formResult = '';
  protected massRemoveResult = '';

  protected get selectedBaseCoatCount(): number {
    const detectedBases = new Set(this.getBaseCoatSelection().bases);
    return this.baseCoatOptions.filter(
      (option) => option.selected && detectedBases.has(option.base),
    ).length;
  }

  protected get maximumBaseCoats(): number {
    return this.getBaseCoatSelection().maxSelections;
  }

  protected get selectedBgStoneCount(): number {
    return (
      this.decorGroups
        .find((group) => group.type === 'BG Stones')
        ?.options.filter((option) => option.checked).length ?? 0
    );
  }

  protected get additionalPhysicalTraits(): AddablePhysicalTrait[] {
    const genoTraitNames = new Set(
      this.genoPhysicalTraits.map((trait) => trait.name.toLowerCase()),
    );
    return this.addablePhysicalTraits.filter(
      (trait) => !genoTraitNames.has(trait.name.toLowerCase()),
    );
  }

  protected get selectedAddedPhysicalTraits(): AddablePhysicalTrait[] {
    return this.addingTraits ? this.additionalPhysicalTraits.filter((trait) => trait.selected) : [];
  }

  protected get ownerHasSpaces(): boolean {
    return /\s/.test(this.ownerOrTribe);
  }

  protected get isSubmissive(): boolean {
    return (
      /^\s*(?:\d+\)\s*)?Submissive\s*-\s*(?:Healthy|Inbred)\b/im.test(this.geno) ||
      /^\s*Hierarchy(?:\s+Status)?\s*:\s*Submissive\b/im.test(this.geno)
    );
  }

  protected get hasDeceasedMarker(): boolean {
    const lines = this.geno.split(/\r?\n/).map((line) => line.trim());
    const statusLine = lines.find((line) =>
      /^(?:Average|Submissive)\s*-\s*(?:Healthy|Inbred)\b/i.test(line),
    );
    if (statusLine && /\bDECEASED\b/i.test(statusLine)) return true;

    const healthLabelIndex = lines.findIndex((line) => /^Health Status\s*:/i.test(line));
    if (healthLabelIndex < 0) return false;

    const inlineHealth = lines[healthLabelIndex].match(/^Health Status\s*:\s*(.*)$/i)?.[1].trim();
    if (inlineHealth) return /\bDECEASED\b/i.test(inlineHealth);

    const nextHealthLine = lines.slice(healthLabelIndex + 1).find(Boolean);
    return Boolean(nextHealthLine && /^(?:Healthy|Inbred)\b.*\bDECEASED\b/i.test(nextHealthLine));
  }

  protected get availableBaseCoatGroups(): { base: BaseName; options: BaseCoatOption[] }[] {
    const detectedBases = new Set(this.getBaseCoatSelection().bases);
    return BASE_COAT_ORDER.filter((base) => detectedBases.has(base)).map((base) => ({
      base,
      options: this.baseCoatOptions.filter((option) => option.base === base),
    }));
  }

  // Form needs to be Soul Pool if adding traits or HP tokens,
  // or  selected to add any other item
  protected setSoulPool(enabled: boolean): void {
    this.soulPool = enabled || this.addingTraits || this.useHpTokens;
    if (this.soulPool) this.formType = 'Soul Pool Form';
  }

  protected setUseHpTokens(enabled: boolean): void {
    this.useHpTokens = enabled && this.isSubmissive;
    if (this.useHpTokens) this.setSoulPool(true);
  }

  // If user decide use Adding traits -> Set Soul Pool true
  // If they checked back to none, set all the traits to false
  protected setAddingTraits(enabled: boolean): void {
    this.addingTraits = enabled;
    if (enabled) {
      this.setSoulPool(true);
    } else {
      this.addablePhysicalTraits.forEach((trait) => {
        trait.selected = false;
        trait.carried = false;
      });
    }
  }

  protected setAddedPhysicalTraitSelected(trait: AddablePhysicalTrait, selected: boolean): void {
    trait.selected = selected;
    if (selected) {
      this.setSoulPool(true);
    } else {
      trait.carried = false;
    }
  }

  protected setGeno(value: string): void {
    const carriedTraits = new Map<string, boolean>();
    this.genoPhysicalTraits.forEach((trait) => carriedTraits.set(trait.name, trait.carried));
    this.geno = value;
    if (!this.isSubmissive) this.useHpTokens = false;
    if (!this.hasDeceasedMarker) this.usePotaRevive = false;
    this.genoPhysicalTraits = this.sectionValues(value, 'Physical Traits')
      .map((trait) => this.normalizePhysicalTrait(trait))
      .filter(Boolean)
      .map((name) => ({ name, carried: carriedTraits.get(name) ?? false }));
    const genoTraitNames = new Set(
      this.genoPhysicalTraits.map((trait) => trait.name.toLowerCase()),
    );
    this.addablePhysicalTraits.forEach((trait) => {
      if (genoTraitNames.has(trait.name.toLowerCase())) {
        trait.selected = false;
        trait.carried = false;
      }
    });
  }

  protected clearForm(): void {
    this.geno = '';
    this.genoPhysicalTraits = [];
    this.addingTraits = false;
    this.addablePhysicalTraits.forEach((trait) => {
      trait.selected = false;
      trait.carried = false;
    });
    this.litter = '';
    this.proofOfOwnership = '';
    this.registeredName = '';
    this.nicknames = '';
    this.ownerOrTribe = '';
    this.tribeOwned = false;
    this.soulPool = false;
    this.useHpTokens = false;
    this.usePotaRevive = false;
    this.usePotaMarkings = false;
    this.genderChangeMethod = '';
    this.potaTokenQuantity = 1;
    this.finalGenoAndPheno = '';
    this.formType = 'Main Thread Form';
    this.specialBaseCoat = false;
    this.designer = '';
    this.collaborativeDesigner = '';
    this.editsBy = '';
    this.resourcesBy = '';
    this.result = '';
    this.formResult = '';
    this.massRemoveResult = '';
    this.decorGroups
      .flatMap((group) => group.options)
      .forEach((option) => {
        option.checked = false;
        option.quantity = 1;
      });
    this.baseCoatOptions.forEach((option) => {
      option.selected = false;
    });
  }

  private getBaseCoatSelection(): {
    bases: BaseName[];
    maxSelections: number;
  } {
    const phenotype = this.extractPhenotype() ?? this.geno;
    const isChimera = /\bchimer(?:a|ism)\b/i.test(this.geno) || this.hasChimericGenotype() || phenotype.includes('//');

    console.log({ isChimera, phenotype, sides: phenotype.split('//') });

    let possibleBases : BaseName[] = [];
    let max = 0;

    // If is Chimera both sides must be checked for bases
    if (isChimera) {
      const sides = phenotype.split('//');
      for (const side of sides) {
        let sideBases = this.getBasesForSide(side.trim());
        possibleBases = possibleBases.concat(sideBases);
        max += sideBases.length;

      }
      possibleBases = Array.from(new Set(possibleBases)) as BaseName[];
    }
    else{
      possibleBases = this.getBasesForSide(phenotype);
      max = possibleBases.length
    }

    return { bases: possibleBases, maxSelections: max };
  }

  private getBasesForSide(phenotype: string): BaseName[]{
    const hasMutation = (targetName: string) =>
      mutationRules.some(([name, pattern]) => name === targetName && pattern.test(phenotype));

    // Muts that cover the base coat entirely so there is no possibility of show Special Base
    const hidingMutations = ['Albino', 'Leucistic', 'Melanistic'];
    if (hidingMutations.some(hasMutation)) {
      return [];
    }

    const harlequin = hasMutation('Harlequin');
    const bloodmarked = hasMutation('Bloodmarked');

    // Harlequin only show bases if bloodmark is present
    if (harlequin) {
      if (bloodmarked) {
        return ['Tundra', 'Brown'];
      } else {
        return [];
      }
    }

    // Must be seal, not restricted seal
    const seal = /\bseal\b/i.test(phenotype) && !/\brestricted\s+seal\b/i.test(phenotype);

    // Seal only show bases if bloodmark is present
    if (seal) {
      if (bloodmarked) {
        return ['Tundra', 'Brown'];
      } else {
        return [];
      }
    }

    // Bloodmark and Cross show two bases
    if (bloodmarked) {
      return ['Tundra', 'Brown'];
    }

    const crossBases: Record<string, BaseName[]> = {
      'Silver Cross': ['Tundra', 'Black'],
      'Gold Cross': ['Tawny', 'Black'],
      'Bronze Cross': ['Brown', 'Black'],
    };
    const crossRule = mutationRules.find(
      ([name, pattern]) => name in crossBases && pattern.test(phenotype),
    );

    if (crossRule) {
      return crossBases[crossRule[0]];
    }

    const roanBases: Array<[RegExp, BaseName]> = [
      [/\bsnow\s+roan\b/i, 'Tundra'],
      [/\bsand\s+roan\b/i, 'Tawny'],
      [/\bchocolate\s+roan\b/i, 'Brown'],
      [/\bslate\s+roan\b/i, 'Black'],
    ];
    const roan = roanBases.find(([pattern]) => pattern.test(phenotype));
    if (roan) return [roan[1]];

    const base = this.findBase(phenotype);
    return base ? [base] : [];
  }

  private findBase(text: string): BaseName | undefined {
    return BASE_COAT_ORDER.find((base) => new RegExp(`\\b${base}\\b`, 'i').test(text));
  }

  private normalizePhysicalTrait(value: string): string {
    return value
      .trim()
      .replace(/^Physical Trait\s*-\s*/i, '')
      .replace(/^-\s*/, '')
      .trim();
  }

  private normalizeTrait(value: string): string {
    return value
      .trim()
      .replace(/^Trait\s*-\s*/i, '')
      .replace(/^(?:-\s*)+/, '')
      .trim();
  }

  private sectionValues(source: string, heading: string): string[] {
    const lines = source.split(/\r?\n/);
    const headerName = (line: string): string =>
      line
        .trim()
        .replace(/^--\s*/, '')
        .replace(/\s*--$/, '')
        .split(':')[0]
        .trim()
        .toLowerCase();
    const start = lines.findIndex((line) => headerName(line) === heading.toLowerCase());
    if (start < 0) return [];

    const isSectionHeading = (value: string): boolean =>
      /^(?:build|breed|gender|mane(?: type)?|genotype|phenotype|hierarchy(?: status)?|health status|lineage|mutations?|non-physical traits|physical traits|hereditary traits|traits|base coats?)$/i.test(
        headerName(value),
      );
    const values: string[] = [];
    for (const line of lines.slice(start + 1)) {
      const value = line.trim();
      if (!value) continue;
      if (
        headerName(value) !== value.toLowerCase() ||
        isSectionHeading(value) ||
        /^(?:SS|SD|DS|DD|SSS|SSD|SDS|SDD|DSS|DSD|DDS|DDD|Sire|Dam)\s*:/i.test(value)
      ) {
        break;
      }
      values.push(value);
    }
    return values;
  }

  private extractPhenotype(): string | undefined {
    const labeledPhenotype = this.geno.match(/^\s*Phenotype\s*:\s*(.+)$/im)?.[1]?.trim();
    if (labeledPhenotype) return labeledPhenotype;

    const lines = this.geno.split(/\r?\n/).map((line) => line.trim());
    const phenotypeLabelIndex = lines.findIndex((line) => /^Phenotype\s*:\s*$/i.test(line));
    if (phenotypeLabelIndex >= 0) {
      for (const line of lines.slice(phenotypeLabelIndex + 1)) {
        if (!line) continue;
        if (
          /^(?:--|Build|Breed|Gender|Mane(?: Type)?|Genotype|Hierarchy(?: Status)?|Health Status|Physical Traits|Non-Physical Traits|Hereditary Traits|Traits|Base Coats?|Lineage)\s*:?\s*$/i.test(
            line,
          )
        ) {
          return undefined;
        }
        return line;
      }
      return undefined;
    }

    const genotypeIndex = lines.findIndex((line) => GENOTYPE_LINE_PATTERN.test(line));
    if (genotypeIndex < 0) return undefined;

    for (const line of lines.slice(genotypeIndex + 1)) {
      if (!line) continue;
      if (
        /^(?:--|Build|Breed|Gender|Mane(?: Type)?|Phenotype|Hierarchy(?: Status)?|Health Status|Hereditary Traits|Non-Physical Traits|Physical Traits|Traits|Base Coats?|Lineage)\s*:?\s*$/i.test(
          line,
        )
      ) {
        return undefined;
      }
      return line;
    }
    return undefined;
  }

  private hasChimericGenotype(): boolean {
    return this.geno
      .split(/\r?\n/)
      .some((line) => GENOTYPE_LINE_PATTERN.test(line.trim()) && line.includes('//'));
  }

  protected generarResultado(): void {
    var error = false;
    this.result = '';
    this.formResult = '';
    this.massRemoveResult = '';
    const finalGenoAndPhenoLines = this.usePotaMarkings
      ? this.finalGenoAndPheno
          .split(/\r?\n/)
          .map((line) => line.trim())
          .filter(Boolean)
      : [];
    const hasValidFinalGenoAndPheno =
      finalGenoAndPhenoLines.length === 2 && GENOTYPE_LINE_PATTERN.test(finalGenoAndPhenoLines[0]);
    if (this.usePotaMarkings && !hasValidFinalGenoAndPheno) {
      this.result +=
        '<br>FINAL GENO AND PHENO must contain a valid genotype and phenotype on two lines.<br>Remember to use the Official POTA Calculator.';
      error = true;
    }
    const finalGenotype = hasValidFinalGenoAndPheno
      ? finalGenoAndPhenoLines[0].replace(/^Genotype\s*:\s*/i, '')
      : undefined;
    const finalPhenotype = hasValidFinalGenoAndPheno
      ? finalGenoAndPhenoLines[1].replace(/^Phenotype\s*:\s*/i, '').trim()
      : undefined;
    const missingRequiredFields: string[] = [];
    if (!this.geno.trim()) missingRequiredFields.push('Geno');
    if (!this.litter.trim()) missingRequiredFields.push('Litter or lineage information ');
    if (!this.proofOfOwnership.trim()) missingRequiredFields.push('Proof of Ownership');
    if (!this.ownerOrTribe.trim()) {
      missingRequiredFields.push(this.tribeOwned ? 'Tribe' : 'Owner - Tokotna Username');
    }
    if (!this.designer.trim()) missingRequiredFields.push('Designer');
    if (missingRequiredFields.length > 0) {
      this.result += `Please fill all the required values before generating:<ul>${missingRequiredFields.map((field) => `<li>${field}</li>`).join('')}</ul>`;
      error = true;
    }
    if (!this.tribeOwned && this.ownerHasSpaces) {
      this.result += '<br>Owner usernames cannot contain spaces.';
      error = true;
    }
    const selectedDecor = this.decorGroups
      .flatMap((group) => group.options)
      .filter((option) => option.checked);
    const selectedAddedTraits = this.selectedAddedPhysicalTraits;
    if (this.addingTraits && selectedAddedTraits.length === 0) {
      this.result += '<br>Select at least one physical trait to add.';
      error = true;
    }
    const selectedBgStones =
      this.decorGroups
        .find((group) => group.type === 'BG Stones')
        ?.options.filter((option) => option.checked) ?? [];
    if (selectedBgStones.length > 1 || selectedBgStones.some((option) => option.quantity !== 1)) {
      this.result += '<br>Select only one BG stone with a quantity of 1.';
      error = true;
    }
    if (
      this.soulPool &&
      selectedDecor.length === 0 &&
      selectedAddedTraits.length === 0 &&
      !this.addingTraits &&
      !this.usePotaRevive &&
      !this.usePotaMarkings &&
      !this.genderChangeMethod &&
      !this.useHpTokens
    ) {
      this.result +=
        '<br>Select at least one item for Soul Pool. If you are not using any, uncheck the checkbox.';
      error = true;
    }
    if (
      this.soulPool &&
      this.usePotaMarkings &&
      (!Number.isInteger(this.potaTokenQuantity) ||
        this.potaTokenQuantity === null ||
        this.potaTokenQuantity < 1)
    ) {
      this.result += '<br>Enter a whole quantity of at least 1 for PotA Tokens.';
      error = true;
    }
    if (
      this.soulPool &&
      selectedDecor.some(
        (option) =>
          !Number.isInteger(option.quantity) || option.quantity === null || option.quantity < 1,
      )
    ) {
      this.result += '<br>Enter a whole quantity of at least 1 for each selected decor item.';
      error = true;
    }
    const baseCoatSelection = this.getBaseCoatSelection();
    const detectedBases = new Set(baseCoatSelection.bases);
    if (this.specialBaseCoat && detectedBases.size === 0) {
      this.result += '<br>No base could be detected. Please provide a clearer Geno.';
      error = true;
    }
    if (this.specialBaseCoat) {
      const staleSelections = this.baseCoatOptions.filter(
        (option) => option.selected && !detectedBases.has(option.base),
      );
      if (staleSelections.length > 0) {
        staleSelections.forEach((option) => (option.selected = false));
        this.result += '<br>Selections for bases not present in this Geno were cleared.';
        error = true;
      }
    }
    const selectedBaseCoats = this.baseCoatOptions.filter(
      (option) => option.selected && detectedBases.has(option.base),
    );
    if (this.specialBaseCoat && selectedBaseCoats.length === 0) {
      this.result +=
        '<br>Select at least one special base coat from the detected bases, or uncheck special bases.';
      error = true;
    }
    if (this.specialBaseCoat && selectedBaseCoats.length > baseCoatSelection.maxSelections) {
      this.result += `<br>Select no more than ${baseCoatSelection.maxSelections} base coat${baseCoatSelection.maxSelections === 1 ? '' : 's'} for this Geno.`;
      error = true;
    }
    const genoLines = this.geno.split(/\r?\n/).map((line) => line.trim());
    const fieldLabelPattern =
      /^(?:Build|Breed|Gender|Mane(?: Type)?|Genotype|Phenotype|Hierarchy(?: Status)?|Health Status|Physical Traits|Non-Physical Traits|Hereditary Traits|Traits|Base Coats?|Lineage|Sire|Dam)\s*:?\s*$/i;
    const ancestryLabelPattern = /^(?:SS|SD|DS|DD|SSS|SSD|SDS|SDD|DSS|DSD|DDS|DDD)\s*:\s*$/i;
    const getValue = (source: string, label: string): string | undefined => {
      const lines = source.split(/\r?\n/);
      const labelPattern = new RegExp(`^\\s*${label}\\s*:\\s*(.*)$`, 'i');
      const index = lines.findIndex((line) => labelPattern.test(line));
      if (index < 0) return undefined;

      const inlineValue = lines[index].match(labelPattern)?.[1]?.trim();
      if (inlineValue) return inlineValue;

      for (const line of lines.slice(index + 1)) {
        const value = line.trim();
        if (!value) continue;
        if (
          fieldLabelPattern.test(value) ||
          ancestryLabelPattern.test(value) ||
          /^--.*--$/.test(value)
        ) {
          return undefined;
        }
        return value;
      }
      return undefined;
    };
    const escapeHtml = (value: string): string =>
      value.replace(/[&<>"'*\[\]]/g, (character) => {
        const entities: Record<string, string> = {
          '&': '&amp;',
          '<': '&lt;',
          '>': '&gt;',
          '"': '&quot;',
          "'": '&#39;',
          '*': '&#42;',
          '[': '&#91;',
          ']': '&#93;',
        };
        return entities[character];
      });
    const identityLine = genoLines.find((line) =>
      /^(?:\d+\)\s*)?(?:Male|Female)\s*(?:-|,)\s*.+\bMane\b/i.test(line),
    );
    const identity = identityLine?.match(
      /^(?:\d+\)\s*)?(Male|Female)\s*(?:-|,)\s*(.+?)\s*Mane\b(?:\s*\(([^)]+?)\s+Variant\))?/i,
    );
    const originalGender = getValue(this.geno, 'Gender') ?? identity?.[1];
    let gender = originalGender;
    if (this.genderChangeMethod) {
      if (/^female$/i.test(originalGender?.trim() ?? '')) {
        gender = 'Male';
      } else if (/^male$/i.test(originalGender?.trim() ?? '')) {
        gender = 'Female';
      } else {
        this.result += '<br>Gender must be Male or Female to change it.';
        error = true;
      }
    }
    const rawManeType =
      getValue(this.geno, 'Mane Type') ??
      getValue(this.geno, 'Mane') ??
      (identity ? `${identity[2]}${identity[3] ? ` (${identity[3]})` : ''}` : undefined);
    const maneType = MANE_TYPES.find(
      (mane) => mane.toLowerCase() === rawManeType?.trim().toLowerCase(),
    );
    const maneTypePlaceholder = `(${MANE_TYPES.join('/')})`;
    const statusLine = genoLines.find((line) =>
      /^(?:Submissive|Average)\s*-\s*(?:Healthy|Inbred)\b/i.test(line),
    );
    const status = statusLine?.match(
      /^(Submissive|Average)\s*-\s*(Healthy|Inbred)(?:\s*-\s*(.+))?/i,
    );
    const normalizeBuildLine = (line: string): string =>
      line
        .trim()
        .toLowerCase()
        .replace(/\s*-\s*/g, '-')
        .replace(/\s+/g, ' ');
    const buildType = BUILD_TYPES.find((build) =>
      genoLines.some((line) =>
        normalizeBuildLine(line).includes(normalizeBuildLine(build.genoLine)),
      ),
    );
    const breed = buildType?.breed ?? getValue(this.geno, 'Breed');
    const genotypeIndex = genoLines.findIndex((line) => GENOTYPE_LINE_PATTERN.test(line));
    const originalGenotype =
      getValue(this.geno, 'Genotype') ??
      (genotypeIndex >= 0 ? genoLines[genotypeIndex].replace(/^Genotype\s*:\s*/i, '') : undefined);
    const genotype = finalGenotype ?? originalGenotype;
    const originalPhenotype = getValue(this.geno, 'Phenotype') ?? this.extractPhenotype();
    const phenotype = finalPhenotype ?? originalPhenotype;
    let mutations: string[] = [];

    // If not chimera, all nmutations goes with Mutation -
    if (!this.hasChimericGenotype()) {
      mutations = mutationRules
        .filter(([name, pattern]) => pattern.test(phenotype ?? ''))
        .map(([name]) => `Mutation - ${name}`);
    }
    // If there are mutations on the left side of the geno, it goes with Chimera Mutation -
    else {
      const phenoSides = (phenotype ?? '').split('//');
      const leftMutations = mutationRules
        .filter(([_, pattern]) => pattern.test(phenoSides[0] ?? ''))
        .map(([name]) => `Mutation - ${name}`);

      const rightMutations = mutationRules
        .filter(([_, pattern]) => pattern.test(phenoSides[1] ?? ''))
        .map(([name]) => `Chimera Mutation - ${name}`);
      mutations = ['Mutation - Chimerism', ...leftMutations, ...rightMutations];
    }

    const lineageSources = [this.litter, this.geno];
    const ancestryKeys = [
      'SS',
      'SD',
      'DS',
      'DD',
      'SSS',
      'SSD',
      'SDS',
      'SDD',
      'DSS',
      'DSD',
      'DDS',
      'DDD',
    ] as const;
    const ancestry = new Map<string, string>();
    for (const source of lineageSources) {
      const lines = source.split(/\r?\n/);
      for (let index = 0; index < lines.length; index++) {
        const match = lines[index].match(
          /^\s*(SS|SD|DS|DD|SSS|SSD|SDS|SDD|DSS|DSD|DDS|DDD)\s*:\s*(.*?)\s*$/i,
        );
        if (!match || ancestry.has(match[1].toUpperCase())) continue;

        const inlineValue = match[2].trim();
        const nextLine = lines
          .slice(index + 1)
          .map((line) => line.trim())
          .find(Boolean);
        const nextValue =
          nextLine &&
          !fieldLabelPattern.test(nextLine) &&
          !ancestryLabelPattern.test(nextLine) &&
          !/^--.*--$/.test(nextLine)
            ? nextLine
            : undefined;
        const value = inlineValue || nextValue;
        if (value) ancestry.set(match[1].toUpperCase(), value);
      }
    }
    const parentLine = this.litter
      .split(/\r?\n/)
      .map((line) => line.trim())
      .find((line) => /\s+[x×]\s+/i.test(line));
    const parents = parentLine?.match(/^(.+?)\s+[x×]\s+(.+)$/i);
    const sire =
      lineageSources.map((source) => getValue(source, 'Sire')).find((value) => value) ??
      parents?.[1]?.trim();
    const dam =
      lineageSources.map((source) => getValue(source, 'Dam')).find((value) => value) ??
      parents?.[2]?.trim();
    const formatLineageValue = (value: string | undefined): string => {
      if (!value) return 'Unknown';
      const link = value.match(
        /^\[([^\]]+)\]\((https:\/\/(?:www\.)?tokotna\.com\/imports\/index\.php\?id=\d+)\)$/i,
      );
      if (link) {
        return `<a href="${escapeHtml(link[2])}" target="_blank" rel="noopener noreferrer">${escapeHtml(link[1])}</a>`;
      }

      const numberedParent = value.match(/^(.+?)\s+(\d+)$/);
      if (!numberedParent) return escapeHtml(value);
      return `<a href="https://tokotna.com/imports/index.php?id=${numberedParent[2]}" target="_blank" rel="noopener noreferrer">${escapeHtml(value)}</a>`;
    };
    const ancestryLines = ancestryKeys.flatMap((key) => {
      const value = ancestry.get(key);
      return value && !/^unknown$/i.test(value) ? [`${key}: ${formatLineageValue(value)}`] : [];
    });
    const physicalTraits =
      this.sectionValues(this.litter, 'Physical Traits').length > 0
        ? this.sectionValues(this.litter, 'Physical Traits')
        : this.sectionValues(this.geno, 'Physical Traits');
    const importedPhysicalTraits = [
      ...physicalTraits.map((trait) => {
        const name = this.normalizePhysicalTrait(trait);
        const carried = this.genoPhysicalTraits.some(
          (genoTrait) => genoTrait.name.toLowerCase() === name.toLowerCase() && genoTrait.carried,
        );
        return `Physical Trait - ${escapeHtml(name)}${carried ? ' (Carried)' : ''}`;
      }),
      ...selectedAddedTraits.map(
        (trait) => `Physical Trait - ${escapeHtml(trait.name)}${trait.carried ? ' (Carried)' : ''}`,
      ),
    ];
    const traits = [
      ...this.sectionValues(this.geno, 'Hereditary Traits'),
      ...this.sectionValues(this.geno, 'Non-Physical Traits'),
      ...this.sectionValues(this.geno, 'Traits'),
    ];
    const baseCoats = this.specialBaseCoat
      ? selectedBaseCoats.map((option) => `Base Coat - ${option.name}`)
      : ['Base Coat - Guide Swatch'];
    const healthFromStatus = status?.[3] ? `${status[2]} - ${status[3]}` : status?.[2];
    const healthFromField = getValue(this.geno, 'Health Status');
    const rawHealth =
      healthFromField?.includes('-') || !status?.[3]
        ? (healthFromField ?? healthFromStatus)
        : healthFromStatus;
    const hasDeceasedMarker =
      this.hasDeceasedMarker && Boolean(rawHealth && /\bDECEASED\b/i.test(rawHealth));
    if (this.usePotaRevive && !hasDeceasedMarker) {
      this.result +=
        '<br>To use a PotA Token to revive, the Geno must include DECEASED in its Health Status.';
      error = true;
    }
    const healthForNormalization =
      this.usePotaRevive && rawHealth
        ? (() => {
            const match = rawHealth.trim().match(/^(Healthy|Inbred)(?:\s*-\s*(.+))?$/i);
            if (!match || match[2] === undefined) return rawHealth;

            const remainingDefects = match[2]
              .split(',')
              .map((defect) => defect.trim())
              .filter((defect) => !/^DECEASED$/i.test(defect));
            return `${match[1]}${remainingDefects.length ? ` - ${remainingDefects.join(', ')}` : ''}`;
          })()
        : rawHealth;
    const normalizeHealth = (value: string): string | undefined => {
      const match = value.trim().match(/^(Healthy|Inbred)(?:\s*-\s*(.+))?$/i);
      if (!match) return undefined;

      const healthStatus = HEALTH_STATUSES.find(
        (option) => option.toLowerCase() === match[1].toLowerCase(),
      );
      if (!healthStatus) return undefined;
      if (match[2] === undefined) return healthStatus;

      const defectNames = match[2].split(',').map((defect) => defect.trim());
      if (defectNames.some((defect) => !defect)) return undefined;

      const normalizedDefects: string[] = [];
      for (const defectName of defectNames) {
        const defect = HEALTH_DEFECTS.find(
          (option) => option.toLowerCase() === defectName.toLowerCase(),
        );
        if (!defect || normalizedDefects.includes(defect)) return undefined;
        normalizedDefects.push(defect);
      }

      return `${healthStatus} - ${normalizedDefects.join(', ')}`;
    };
    const health =
      healthForNormalization?.trim() && !/^unknown$/i.test(healthForNormalization.trim())
        ? normalizeHealth(healthForNormalization)
        : undefined;
    if (
      healthForNormalization?.trim() &&
      !/^unknown$/i.test(healthForNormalization.trim()) &&
      !health
    ) {
      this.result += `<br>Health Status must be Healthy or Inbred, optionally followed by a comma-separated list of: ${HEALTH_DEFECTS.join(', ')}.`;
      error = true;
    }
    if (error) {
      this.formResult = this.result;
      return;
    }
    const healthPlaceholder = `(${HEALTH_STATUSES.join('/')}) - (${HEALTH_DEFECTS.join(', ')})`;
    const hierarchyStatus = this.useHpTokens
      ? 'Average'
      : (getValue(this.geno, 'Hierarchy Status') ??
        getValue(this.geno, 'Hierarchy') ??
        status?.[1]);
    const redPlaceholder = (value: string): string =>
      `<span class="text-danger">${escapeHtml(value)}</span>`;
    const renderValue = (value: string | undefined, placeholder: string): string =>
      value?.trim() && !/^unknown$/i.test(value.trim())
        ? escapeHtml(value)
        : redPlaceholder(placeholder);
    const informationPlaceholder = redPlaceholder('add information here');
    const ownerOrTribe = this.ownerOrTribe.trim()
      ? escapeHtml(this.ownerOrTribe.trim())
      : informationPlaceholder;
    const registeredName = escapeHtml(this.registeredName.trim());
    const nicknames = escapeHtml(this.nicknames.trim());
    const bracketedName = (value: string): string => {
      const trimmed = value.trim();
      const bracketed = trimmed.startsWith('[') && trimmed.endsWith(']') ? trimmed : `[${trimmed}]`;
      return escapeHtml(bracketed);
    };
    const formatProofOfOwnership = (value: string): string => {
      const trimmed = value.trim();
      const markdownLink = trimmed.match(/^\[([^\]]+)\]\((https:\/\/[^\s)]+)\)$/i);
      if (markdownLink) {
        return `<a href="${escapeHtml(markdownLink[2])}" target="_blank" rel="noopener noreferrer">${escapeHtml(markdownLink[1])}</a>`;
      }
      if (/^https:\/\/[^\s<>]+$/i.test(trimmed)) {
        const safeUrl = escapeHtml(trimmed);
        return `<a href="${safeUrl}" target="_blank" rel="noopener noreferrer">${safeUrl}</a>`;
      }
      return escapeHtml(trimmed);
    };

    const profile = [
      `**Registered Name:** ${registeredName}`,
      `**Nickname(s):** ${nicknames}`,
      this.tribeOwned ? `**Tribe:** ${ownerOrTribe}` : `**Owner:** ${ownerOrTribe}`,
      '**Species:** [Tokotas](https://www.deviantart.com/tokotas)',
      `**Breed:** ${renderValue(breed, 'add information here')}`,
      `**Gender:** ${renderValue(gender, '(Male/Female)')}`,
      `**Mane Type:** ${renderValue(maneType, maneTypePlaceholder)}`,
      `**Genotype:** ${renderValue(genotype, 'add information here')}`,
      `**Phenotype:** ${renderValue(phenotype, 'add information here')}`,
      `**Hierarchy Status:** ${renderValue(hierarchyStatus, '(Submissive/Average)')}`,
      `**Health Status:** ${renderValue(health, healthPlaceholder)}`,
      '**Mutations:**',
      ...mutations,
      '',
      ...(this.soulPool
        ? [
            '**-- SOUL POOL ONLY --',
            'Items:**',
            ...selectedDecor.map(
              (option) =>
                `Decor - ${escapeHtml(option.name)} x${option.quantity} <span class="text-danger">(Decor Comment Here)</span>`,
            ),
            '**-- SOUL POOL ONLY -- Remove for Main Thread**',
            '',
          ]
        : []),
      '',
      '**Physical Traits:**',
      ...(importedPhysicalTraits.length > 0
        ? importedPhysicalTraits
        : ['Copy and Paste from [Import Item References](https://tokotna.com/refs/)']),
      '',
      '**Traits:**',
      ...(traits.length > 0
        ? traits.map((trait) => `Trait - ${escapeHtml(this.normalizeTrait(trait))}`)
        : ['Copy and Paste from [Import Item References](https://tokotna.com/refs/)']),
      '',
      '**Base Coats:**',
      ...(baseCoats.length > 0
        ? baseCoats.map(escapeHtml)
        : ['Copy and Paste from [Import Item References](https://tokotna.com/refs/)']),
      '',
      '**Lineage:**',
      `Sire: ${formatLineageValue(sire)}`,
      `Dam: ${formatLineageValue(dam)}`,
      ...ancestryLines,
      '',
      `**Designer:** ${bracketedName(this.designer.trim() || '[da name]')}`,
      ...(this.collaborativeDesigner.trim()
        ? [`and: ${bracketedName(this.collaborativeDesigner)}`]
        : []),
      ...(this.editsBy.trim() ? [`with edits by: ${bracketedName(this.editsBy)}`] : []),
      ...(this.resourcesBy.trim()
        ? [`using resources by: ${bracketedName(this.resourcesBy)}`]
        : []),
    ].join('\n');

    const normalizedGeno = this.geno
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean)
      .join('\n');

    if (this.formType === 'Soul Pool Form') {
      const potaTokenQuantity =
        (this.usePotaRevive ? 1 : 0) +
        (this.usePotaMarkings ? (this.potaTokenQuantity ?? 0) : 0) +
        (this.genderChangeMethod === 'potaToken' ? 1 : 0);
      const massRemoveItems = [
        ...(potaTokenQuantity > 0 ? [`PotA Token x ${potaTokenQuantity}`] : []),
        ...(this.genderChangeMethod === 'metamorphosisMixture'
          ? ['Metamorphosis Mixture x 1']
          : []),
        ...(selectedAddedTraits.length > 0
          ? [`Soul Pool Water x ${selectedAddedTraits.length}`]
          : []),
        ...(this.useHpTokens ? ['HP Token x 35'] : []),
        ...selectedDecor.map((option) => `${option.name} x ${option.quantity}`),
      ];
      this.massRemoveResult = massRemoveItems.join(', ');
    }
    const formTemplate = [
      this.tribeOwned
        ? '**Bonuses & Monthly Limits**: <span class="text-danger">(Provide link to your Tokotna Bonuses & Monthly Limits Page)</span>'
        : `**Bonuses & Monthly Limits**: [${escapeHtml(this.ownerOrTribe.trim())}'s Bonuses & Monthly Limits](https://tokotna.com/profile/limits/index.php?user=${encodeURIComponent(this.ownerOrTribe.trim())})`,
      ...(this.formType === 'Soul Pool Form'
        ? ['**-- Using Dire Dunks Macchiato**: <span class="text-danger">Yes/No</span>']
        : []),
      '**Full Geno**:',
      escapeHtml(normalizedGeno),
      `**Proof of Ownership**: ${formatProofOfOwnership(this.proofOfOwnership)}`,
      ...(this.formType === 'Design Den Form'
        ? [
            '**Design Requests**: <span class="text-danger">(eye color, choice of free background, design preferences, etc.)</span>',
          ]
        : [
            this.specialBaseCoat
              ? `**Base coat from**: ${selectedBaseCoats.map((option) => option.name).join(' / ')} <span class="text-danger">Swatch available due to [Sire/DS/SDD/etc.] [Tokotna link] **OR** Directly picked from [Sire/DS/SDD/etc.] [Tokotna link]</span>`
              : '**Base coat from**: Guide Swatch',
          ]),
      ...(this.formType === 'Soul Pool Form'
        ? [
            '**Items Using**:',
            '**-- Special**: ',
            ...(this.usePotaRevive ? ['x1 PotA Token (Revive)'] : []),
            ...(this.usePotaMarkings
              ? [
                  `x${this.potaTokenQuantity} PotA Token <span class="text-danger">(List all the added and/or removed markings)</span>`,
                ]
              : []),
            ...(this.genderChangeMethod === 'potaToken' ? ['x1 PotA Token (Gender Change)'] : []),
            ...(this.genderChangeMethod === 'metamorphosisMixture'
              ? ['x1 Metamorphosis Mixture (Gender Change)']
              : []),
            ...(selectedAddedTraits.length > 0
              ? [
                  `x${selectedAddedTraits.length} SPW (${selectedAddedTraits.map((trait) => escapeHtml(trait.name)).join(', ')})`,
                ]
              : []),
            ...(this.useHpTokens ? ['x35 HP Tokens'] : []),
            '**-- Decor**:',
            ...selectedDecor.map(
              (option) =>
                `x${option.quantity} ${escapeHtml(option.name)} <span class="text-danger">(Decor Comment Here)</span>`,
            ),
            '',
            '**Remove/Buy for You?**:  <span class="text-danger">Yes/No</span> ([See description](https://tokotna.com/tokopedia/index.php?name=Design+Central+Rules#spbuy))',
            '',
            ...(this.usePotaRevive || this.usePotaMarkings
              ? [
                  '<span class="text-danger">PotAing Double Merle? [Add these lines to your form](https://tokotna.com/tokopedia/index.php?name=Design+Central+Rules#mrlmrl)</span>',
                ]
              : []),
            [],
            ['**Admin Mass Remove**:'],
            [this.massRemoveResult],
          ]
        : []),
    ].join('\n');

    const renderText = (text: string): string =>
      text
        .replace(
          /\[([^\]]+)\]\((https:\/\/[^\s)]+)\)/g,
          '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>',
        )
        .replace(/\*\*([\s\S]+?)\*\*/g, '<strong>$1</strong>')
        .replace(/\r?\n/g, '<br>');
    this.result = renderText(profile);
    this.formResult = renderText(formTemplate);
  }
}
