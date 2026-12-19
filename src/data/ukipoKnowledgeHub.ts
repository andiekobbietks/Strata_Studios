/**
 * Pluggable UKIPO, Nice Classification, Print Preflight & Accessibility Citation Hub.
 * Structured as a clean JSON-serializable schema so the studio owner can connect
 * any headless CMS (Sanity, Contentful, Strapi, Notion) or export/import updates offline.
 */

export interface CitationEntry {
  /** Stable citation key referenced by superscript footnotes */
  id: string;
  /** Superscript footnote number displayed inline (1, 2, 3...) */
  footnoteNumber: number;
  /** Short editorial title */
  title: string;
  /** Official issuing authority */
  authority: string;
  /** Exact section, edition, or standard identifier */
  referenceCode: string;
  /** Direct verbatim excerpt / authoritative quote */
  quote: string;
  /** Practical guidance for Strata Studio designers & brand owners */
  studioTakeaway: string;
  /** Direct official documentation URL or bundled local PDF asset */
  documentUrl: string;
  /** Label for the direct PDF/source link */
  documentLabel: string;
  /** Category for Knowledge Hub filtering */
  category: 'ukipo' | 'nice-classes' | 'print-preflight' | 'accessibility';
  /** ISO date last verified */
  verifiedAt: string;
}

export interface NiceClassDefinition {
  classNumber: number;
  category: 'Goods' | 'Services';
  shortLabel: string;
  officialHeading: string;
  commonExamples: string;
}

export interface UkipoTm3FilingMeta {
  applicantName: string;
  markTitle: string;
  markType: 'Figurative' | 'Word + Figurative' | 'Series of 2';
  jurisdiction: 'UKIPO (United Kingdom)' | 'EUIPO (European Union)' | 'WIPO Madrid Protocol';
  niceClasses: number[];
  goodsSummary: string;
  seriesNote: string;
  filingDate: string;
}

export interface ClientApprovalRecord {
  status: 'pending' | 'approved' | 'revisions';
  reviewerName: string;
  reviewerRole: string;
  notes: string;
  updatedAt: string | null;
}

export const NICE_CLASS_CATALOG: NiceClassDefinition[] = [
  {
    classNumber: 9,
    category: 'Goods',
    shortLabel: 'Software & Tech Gear',
    officialHeading: 'Scientific, research, audiovisual, optical and information technology apparatus; downloadable software; protective cases for smartphones and earbuds.',
    commonExamples: 'DevOps & AI platforms, mobile apps, wireless audio cases, smart hardware accessories',
  },
  {
    classNumber: 14,
    category: 'Goods',
    shortLabel: 'Jewellery & Objects',
    officialHeading: 'Precious metals and their alloys; jewellery, precious and semi-precious stones; horological instruments.',
    commonExamples: 'Pins, enamel badges, studio editions, fine jewellery',
  },
  {
    classNumber: 16,
    category: 'Goods',
    shortLabel: 'Print & Monographs',
    officialHeading: 'Paper and cardboard; printed matter; bookbinding material; photographs; stationery and office requisites.',
    commonExamples: 'Exhibition catalogues, monographs, lookbooks, art prints, packaging sleeves',
  },
  {
    classNumber: 18,
    category: 'Goods',
    shortLabel: 'Totes & Leather Goods',
    officialHeading: 'Leather and imitations of leather; luggage and carrying bags; umbrellas and parasols.',
    commonExamples: 'Organic canvas gallery totes, reusable grocery bags, studio carryalls',
  },
  {
    classNumber: 25,
    category: 'Goods',
    shortLabel: 'Apparel & Merch',
    officialHeading: 'Clothing, footwear, headwear.',
    commonExamples: 'Heavyweight crewnecks, screenprinted T-shirts, aprons, studio apparel',
  },
  {
    classNumber: 29,
    category: 'Goods',
    shortLabel: 'Preserved & Pantry Foods',
    officialHeading: 'Meat, fish, poultry and game; preserved, frozen, dried and cooked fruits and vegetables; jellies, jams, compotes; oils and fats for food.',
    commonExamples: 'Artisanal olive oils, antipasti jars, preserved tomatoes, Italian pantry staples',
  },
  {
    classNumber: 30,
    category: 'Goods',
    shortLabel: 'Pasta, Coffee & Bakery',
    officialHeading: 'Coffee, tea, cocoa; rice, pasta and noodles; flour and preparations made from cereals; bread, pastries and confectionery; sauces and condiments.',
    commonExamples: 'Bronze-die pasta, espresso roasts, panettone, pesto & artisan sauces',
  },
  {
    classNumber: 35,
    category: 'Services',
    shortLabel: 'Retail & Brand Direction',
    officialHeading: 'Advertising; business management, organization and administration; office functions; retail services.',
    commonExamples: 'In-store & online grocery retail, creative agency direction, merch pop-ups',
  },
  {
    classNumber: 41,
    category: 'Services',
    shortLabel: 'Exhibitions & Workshops',
    officialHeading: 'Education; providing of training; entertainment; sporting and cultural activities.',
    commonExamples: 'Gallery exhibitions, creative community workshops, photography panels & cultural events',
  },
  {
    classNumber: 42,
    category: 'Services',
    shortLabel: 'Design & Creative Tech',
    officialHeading: 'Scientific and technological services; industrial analysis; design and development of computer hardware and software; graphic arts design.',
    commonExamples: 'Brand identity design, visual direction, digital exhibitions & design systems',
  },
];

export const DEFAULT_UKIPO_CITATIONS: CitationEntry[] = [
  {
    id: 'ukipo-representation',
    footnoteNumber: 1,
    title: 'Clear & Precise Representation (Sieckmann Criteria)',
    authority: 'UK Intellectual Property Office (UKIPO)',
    referenceCode: 'Trade Marks Act 1994, s.1(1) & Manual of Trade Marks Practice',
    quote:
      'A trade mark must be capable of being represented in the register in a manner which enables the registrar and other competent authorities and the public to determine the clear and precise subject matter of the protection afforded to the proprietor.',
    studioTakeaway:
      'Submit Sheet 9 as pure solid black (#0B0B0B) vector paths with zero embedded rasters, drop-shadow blurs, or halftone gradients so the register reproduction stays crisp at every scale.',
    documentUrl: '/assets/sharon/Sharon_Kostini_Design_Rights_and_UKIPO_Pack.pdf',
    documentLabel: 'Open Sharon Kostini 9-Sheet UKIPO Vector Pack (PDF)',
    category: 'ukipo',
    verifiedAt: '2026-12-17',
  },
  {
    id: 'ukipo-bw-scope',
    footnoteNumber: 2,
    title: 'Filing in Black & White vs. Colour Claim (CP4 Practice)',
    authority: 'UKIPO / European Trade Mark Convergence Programme',
    referenceCode: 'UKIPO Examination Guide · Monochrome Marks & Common Practice CP4',
    quote:
      'A trade mark filed in black and white is not automatically identical to the same sign in colour unless the differences in colour are so insignificant that they may go unnoticed by an average consumer; however, solid monochrome filing provides the cleanest baseline representation when no colour limitation is claimed.',
    studioTakeaway:
      'Always archive both Sheet 1 (full spot-colour master) and Sheet 9 (solid black monochrome master) in your TM3 filing pack and decide whether to file a Series of 2 marks.',
    documentUrl: '/assets/aistudio/Nostalgia_D_Italia_Design_Righs_and_Trademarkings_740bf233.pdf',
    documentLabel: 'Open Nostalgia D’Italia 9-Sheet UKIPO Exemplar (PDF)',
    category: 'ukipo',
    verifiedAt: '2026-12-17',
  },
  {
    id: 'ukipo-series-rule',
    footnoteNumber: 3,
    title: 'Series of Trade Marks (Section 41(2))',
    authority: 'UK Intellectual Property Office (UKIPO)',
    referenceCode: 'Trade Marks Act 1994, s.41(2) · Series Applications',
    quote:
      'A series of trade marks means a number of trade marks which resemble each other as to their material particulars and differ only as to matters of a non-distinctive character not substantially affecting the identity of the trade mark.',
    studioTakeaway:
      'Pairing your full-colour crest (Sheet 1) and monochrome solid-black version (Sheet 9) is a textbook candidate for a UKIPO Series of 2 filing—provided layout and lettering stay identical.',
    documentUrl: '/assets/sharon/Sharon_Kostini_Design_Rights_and_UKIPO_Pack.pdf',
    documentLabel: 'Inspect Sheet 1 vs Sheet 9 in Vector Pack (PDF)',
    category: 'ukipo',
    verifiedAt: '2026-12-17',
  },
  {
    id: 'nice-classification',
    footnoteNumber: 4,
    title: 'Nice Classification Specification & Class Headings',
    authority: 'WIPO / UKIPO Nice Classification (12th Edition)',
    referenceCode: 'Nice Agreement · TM3 Goods & Services Classification',
    quote:
      'Goods and services must be identified by the applicant with sufficient clarity and precision to enable competent authorities and economic operators to determine the extent of the protection sought.',
    studioTakeaway:
      'Select only classes matching active or 5-year planned trading (e.g. Classes 29, 30, 35 for Italian groceries; Classes 25, 35, 41, 42 for Sharon Kostini’s apparel, gallery & creative direction).',
    documentUrl: '/assets/aistudio/Sharonkostini_09431469.pdf',
    documentLabel: 'Open Sharon Kostini Site Capture Reference (PDF)',
    category: 'nice-classes',
    verifiedAt: '2026-12-17',
  },
  {
    id: 'iso-print-tac',
    footnoteNumber: 5,
    title: 'Total Area Coverage (TAC) & Screenprint Spot Separations',
    authority: 'ISO 12647-2 / Screenprint Production Specification',
    referenceCode: 'ISO 12647-2 Offset Lithography & Plastisol Exposure Standards',
    quote:
      'To prevent ink set-off, drying failures, and muddy shadows on uncoated paper or cotton textiles, total CMYK area coverage should remain under 300% on coated stock and 240%–260% on uncoated porous substrates; screenprint films must output 100% solid opaque black (#000000) per spot channel.',
    studioTakeaway:
      'Strip drop-shadow slivers before exposing apparel screens (Editions A–D) and export individual 100% black films from Brand Kit -> Sheet 7.',
    documentUrl: '/assets/aistudio/Nostalgia_D_Italia_Design_Righs_and_Trademarkings_740bf233.pdf',
    documentLabel: 'View Sheet 7 Separation Plates Exemplar (PDF)',
    category: 'print-preflight',
    verifiedAt: '2026-12-17',
  },
  {
    id: 'wcag-contrast',
    footnoteNumber: 6,
    title: 'Minimum Visual Contrast for Digital & Signage Applications',
    authority: 'W3C Web Content Accessibility Guidelines (WCAG 2.1)',
    referenceCode: 'WCAG 2.1 Success Criterion 1.4.3 (Level AA)',
    quote:
      'The visual presentation of text and images of text has a contrast ratio of at least 4.5:1, except for large-scale text and images of large-scale text which require a contrast ratio of at least 3:1.',
    studioTakeaway:
      'When placing dark logos on dark storefronts or garments, activate Sheet 2 (linen/cream crest backing) or Editions A–C reversed inks so contrast stays well above 4.5:1.',
    documentUrl: '/assets/sharon/Sharon_Kostini_Design_Rights_and_UKIPO_Pack.pdf',
    documentLabel: 'Inspect Reversed Contrast Sheets 2–5 (PDF)',
    category: 'accessibility',
    verifiedAt: '2026-12-17',
  },
];

export const DEFAULT_TM3_BY_BRAND: Record<string, UkipoTm3FilingMeta> = {
  nostalgia: {
    applicantName: "Nostalgia D'Italia Ltd",
    markTitle: "Nostalgia D'Italia Authentic Italian Groceries Crest",
    markType: 'Series of 2',
    jurisdiction: 'UKIPO (United Kingdom)',
    niceClasses: [29, 30, 35],
    goodsSummary:
      'Preserved Italian pantry goods & olive oils (29); artisan pasta, coffee & sauces (30); in-store & online Italian grocery retail (35).',
    seriesNote:
      'Mark 1: Full spot-colour heritage crest (Sheet 1). Mark 2: Identical solid black monochrome representation (Sheet 9).',
    filingDate: '2026-12-17',
  },
  sharon: {
    applicantName: 'Sharon Kostini / Shade of Beauty',
    markTitle: 'KS Interlocking Monogram & SHARON KOSTINI Wordmark',
    markType: 'Series of 2',
    jurisdiction: 'UKIPO (United Kingdom)',
    niceClasses: [16, 18, 25, 35, 41, 42],
    goodsSummary:
      'Exhibition monographs (16); organic canvas totes (18); studio apparel (25); creative retail (35); The Creative Plug gallery exhibitions & workshops (41); visual direction (42).',
    seriesNote:
      'Mark 1: Obsidian KS monogram with Shade of Beauty Sienna frame & Champagne Gold rule (Sheet 1). Mark 2: Solid 100% black UKIPO representation (Sheet 9).',
    filingDate: '2026-12-17',
  },
  aktops: {
    applicantName: 'Andrea Kwabena Technologies (ANDIEKOBBIETECH.)',
    markTitle: 'AK Circuit Monogram & ANDIEKOBBIETECH. Wordmark',
    markType: 'Series of 2',
    jurisdiction: 'UKIPO (United Kingdom)',
    niceClasses: [9, 18, 25, 35, 42],
    goodsSummary:
      'DevOps software, mobile & audio cases (9); tactical duffel bags & commuter backpacks (18); Men’s & Women’s techwear hoodies, activewear & headwear (25); online apparel & tech retail (35); software engineering & AKTOps brand systems (42).',
    seriesNote:
      'Mark 1: White A + Logo Green #19E660 K with PCB bus on Deep Ink (Sheet 1). Mark 2: Pure 100% solid black monochrome filing mark (Sheet 9).',
    filingDate: '2026-12-18',
  },
  strata: {
    applicantName: 'Strata Studio / ANDIEKOBBIETECH',
    markTitle: 'STRATA STUDIO Monolith Plate Emblem, Wordmark & Folded S Monogram',
    markType: 'Series of 2',
    jurisdiction: 'UKIPO (United Kingdom)',
    niceClasses: [9, 16, 25, 35, 42],
    goodsSummary:
      'Vector design & brand preflight software (9); audit monographs & print specs (16); studio apparel (25); brand direction & retail (35); graphic & software design services (42).',
    seriesNote:
      'Mark 1: Full 4-plate Carbon/Cypress/Brass/Vermilion Monolith Lockup (Sheet 1). Mark 2: Identical solid 100% black #0B0B0B representation inside statutory 80×80mm box (Sheet 9).',
    filingDate: '2026-12-18',
  },
};

export function createDefaultApproval(): ClientApprovalRecord {
  return {
    status: 'pending',
    reviewerName: '',
    reviewerRole: 'Brand Owner / Creative Director',
    notes: '',
    updatedAt: null,
  };
}

/**
 * Validates and merges a CMS-imported JSON array of citations cleanly.
 */
export function parseCmsCitationsJson(rawJson: string): CitationEntry[] {
  const parsed = JSON.parse(rawJson);
  const list = Array.isArray(parsed) ? parsed : parsed?.citations;
  if (!Array.isArray(list) || list.length === 0) {
    throw new Error('JSON must be an array of citation objects or { "citations": [...] }.');
  }
  return list.map((item, idx) => {
    if (!item || typeof item !== 'object') {
      throw new Error(`Citation entry #${idx + 1} is invalid.`);
    }
    return {
      id: String(item.id || `cms-citation-${idx + 1}`),
      footnoteNumber: Number(item.footnoteNumber) || idx + 1,
      title: String(item.title || 'Untitled Reference'),
      authority: String(item.authority || 'External CMS Source'),
      referenceCode: String(item.referenceCode || 'CMS Reference'),
      quote: String(item.quote || ''),
      studioTakeaway: String(item.studioTakeaway || ''),
      documentUrl: String(item.documentUrl || '#'),
      documentLabel: String(item.documentLabel || 'Open Reference'),
      category: ['ukipo', 'nice-classes', 'print-preflight', 'accessibility'].includes(item.category)
        ? item.category
        : 'ukipo',
      verifiedAt: String(item.verifiedAt || new Date().toISOString().slice(0, 10)),
    };
  });
}
