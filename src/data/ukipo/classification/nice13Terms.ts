import normalizedNcl13 from './nice13-2026.terms.json';
export interface NiceTerm{term:string;classNumber:number;basicNumber?:string;type:'goods'|'services';status:'official'|'custom';language?:string;isSynonym?:boolean;sortExpression?:string;alternateSortExpressions?:string[];}
export interface NiceEditionData{edition:'NCL 13-2026';effectiveFrom:'2026-01-01';source:'WIPO';completeTerms:boolean;terms:NiceTerm[];}
export interface Nice13Reconciliation{reconciled:boolean;taxonomyBasicNumbers:number;languages:string[];sourceChecksums:Array<{name:string;sha256:string;bytes:number;url:string}>;termRecords:number;masterTerms:number;synonymTerms:number;}
export const NICE13_CLASS_HEADINGS=[
'Chemicals for use in industry, science and photography, as well as in agriculture, horticulture and forestry; unprocessed artificial resins, unprocessed plastics; fire extinguishing and fire prevention compositions; tempering and soldering preparations; substances for tanning animal skins and hides; adhesives for use in industry; putties and other paste fillers; compost, manures, fertilizers; biological preparations for use in industry and science.',
'Paints, varnishes, lacquers; preservatives against rust and against deterioration of wood; colorants, dyes; inks for printing, marking and engraving; raw natural resins; metals in foil and powder form for use in painting, decorating, printing and art.',
'Non-medicated cosmetics and toiletry preparations; non-medicated dentifrices; perfumery, essential oils; bleaching preparations and other substances for laundry use; cleaning, polishing, scouring and abrasive preparations.',
'Industrial oils and greases, wax; lubricants; dust absorbing, wetting and binding compositions; fuels and illuminants; candles and wicks for lighting.',
'Pharmaceuticals, medical and veterinary preparations; sanitary preparations for medical purposes; dietetic food and substances adapted for medical or veterinary use; food for babies; dietary supplements for humans and animals; plasters, materials for dressings; material for stopping teeth, dental wax; disinfectants; preparations for destroying vermin; fungicides, herbicides.',
'Common metals and their alloys, ores; metal materials for building and construction; transportable buildings of metal; non-electric cables and wires of common metal; small items of metal hardware; metal containers for storage or transport; safes.',
'Machines, machine tools, power-operated tools; motors and engines, except for land vehicles; machine coupling and transmission components, except for land vehicles; agricultural implements, other than hand-operated hand tools; incubators for eggs; automatic vending machines.',
'Hand tools and implements, hand-operated; cutlery; side arms, except firearms; razors.',
'Scientific, research, navigation, surveying, photographic, cinematographic, audiovisual, optical, weighing, measuring, signalling, detecting, testing, inspecting, life-saving and teaching apparatus and instruments; apparatus and instruments for conducting, switching, transforming, accumulating, regulating or controlling the distribution or use of electricity; apparatus and instruments for recording, transmitting, reproducing or processing sound, images or data; recorded and downloadable media, computer software; blank digital or analogue recording and storage media; mechanisms for coin-operated apparatus; cash registers, calculating devices; computers and computer peripheral devices; diving suits, divers’ masks, ear plugs for divers, nose clips for divers and swimmers, gloves for divers, breathing apparatus for underwater swimming; fire-extinguishing apparatus.',
'Artificial limbs, eyes and teeth; orthopaedic articles; suture materials; therapeutic and assistive devices adapted for persons with disabilities; massage apparatus; apparatus, devices and articles for nursing infants; sexual activity apparatus, devices and articles.',
'Surgical, medical, dental and veterinary apparatus and instruments; artificial limbs, eyes and teeth; orthopaedic articles; suture materials; therapeutic and assistive devices adapted for persons with disabilities; massage apparatus; apparatus, devices and articles for nursing infants; sexual activity apparatus, devices and articles.',
'Apparatus and installations for lighting, heating, cooling, steam generating, cooking, drying, ventilating, water supply and sanitary purposes.',
'Vehicles; apparatus for locomotion by land, air or water.',
'Firearms; ammunition and projectiles; explosives; fireworks.',
'Precious metals and their alloys; jewellery, precious and semi-precious stones; horological and chronometric instruments.',
'Musical instruments; music stands and stands for musical instruments; conductors’ batons.',
'Paper and cardboard; printed matter; bookbinding material; photographs; stationery and office requisites, except furniture; adhesives for stationery or household purposes; drawing materials and materials for artists; paintbrushes; instructional and teaching materials; plastic sheets, films and bags for wrapping and packaging; printers’ type, printing blocks.',
'Unprocessed and semi-processed rubber, gutta-percha, gum, asbestos, mica and substitutes for all these materials; plastics and resins in extruded form for use in manufacture; packing, stopping and insulating materials; flexible pipes, tubes and hoses, not of metal.',
'Leather and imitations of leather; animal skins and hides; luggage and carrying bags; umbrellas and parasols; walking sticks; whips, harness and saddlery; collars, leashes and clothing for animals.',
'Building materials, not of metal; rigid pipes, not of metal, for building; asphalt, pitch, tar and bitumen; transportable buildings, not of metal; monuments, not of metal.',
'Furniture, mirrors, picture frames; containers, not of metal, for storage or transport; bone, horn, whalebone or mother-of-pearl, unworked or semi-worked; shells; meerschaum; yellow amber.',
'Household or kitchen utensils and containers; cookware and tableware, except forks, knives and spoons; combs and sponges; brushes, except paintbrushes; brush-making materials; articles for cleaning purposes; unworked or semi-worked glass, except building glass; glassware, porcelain and earthenware.',
'Ropes and string; nets; tents and tarpaulins; awnings of textile or synthetic materials; sails; sacks for the transport and storage of materials in bulk; padding, cushioning and stuffing materials, except of paper, cardboard, rubber or plastics; raw fibrous textile materials and substitutes therefor.',
'Yarns and threads, for textile use.',
'Textiles and substitutes for textiles; household linen; curtains of textile or plastic.',
'Clothing, footwear, headwear.',
'Lace, braid and embroidery, and haberdashery ribbons and bows; buttons, hooks and eyes, pins and needles; artificial flowers; hair decorations; false hair.',
'Carpets, rugs, mats and matting, linoleum and other materials for covering existing floors; wall hangings, not of textile.',
'Games, toys and playthings; video game apparatus; gymnastic and sporting articles; decorations for Christmas trees.',
'Meat, fish, poultry and game; meat extracts; preserved, frozen, dried and cooked fruits and vegetables; jellies, jams, compotes; eggs; milk, cheese, butter, yoghurt and other milk products; oils and fats for food.',
'Coffee, tea, cocoa and substitutes therefor; rice, pasta and noodles; tapioca and sago; flour and preparations made from cereals; bread, pastries and confectionery; chocolate; ice cream, sorbets and other edible ices; sugar, honey, treacle; yeast, baking-powder; salt, seasonings, spices, preserved herbs; vinegar, sauces and other condiments; ice (frozen water).',
'Raw and unprocessed agricultural, aquacultural, horticultural and forestry products; raw and unprocessed grains and seeds; fresh fruits and vegetables, fresh herbs; natural plants and flowers; bulbs, seedlings and seeds for planting; live animals, birds and fish; foodstuffs and beverages for animals; malt.',
'Beers; non-alcoholic beverages; mineral and aerated waters; fruit beverages and fruit juices; syrups and other preparations for making non-alcoholic beverages.',
'Alcoholic beverages, except beers; alcoholic preparations for making beverages.',
'Tobacco and tobacco substitutes; cigarettes and cigars; electronic cigarettes and oral vaporizers for smokers; smokers’ articles; matches.',
'Advertising; business management, organization and administration; office functions.',
'Insurance; financial affairs; monetary affairs; real estate affairs.',
'Building construction; repair; installation services.',
'Telecommunication services.',
'Transport; packaging and storage of goods; travel arrangement.',
'Treatment of materials; recycling of waste and trash; air purification and treatment of water; printing services; food and drink preservation.',
'Education; providing of training; entertainment; sporting and cultural activities.',
'Scientific and technological services and research and design relating thereto; industrial analysis, industrial research and industrial design services; quality control and authentication services; design and development of computer hardware and software.',
'Services for providing food and drink; temporary accommodation.',
'Medical services; veterinary services; hygienic and beauty care for human beings or animals; agriculture, aquaculture, horticulture and forestry services.',
'Legal services; security services for the physical protection of tangible property and individuals; personal and social services rendered by others to meet the needs of individuals.'
] as const;
export const NICE13_CLASS_INDEX=NICE13_CLASS_HEADINGS.map((heading,index)=>({classNumber:index+1,kind:index<34?'goods':'services',heading}));
export const NICE13_EDITION='NCL 13-2026';
export const NICE13_EFFECTIVE_FROM='2026-01-01';
export const NICE13_WIPO_DOWNLOAD_BASE='https://www.wipo.int/classifications/data/nice/ITSupport_and_download_area/20260101/MasterFiles/';
export const NICE13_IMPORT_REQUIRED_FILES=['ncl-20260101-classification_texts-20260715.zip','ncl-20260101-classification_top_structure-20250610.zip','ncl-20260101-classification_information_files-20251117.zip'];
const normalizedData=normalizedNcl13 as {completeTerms?:boolean;reconciled?:boolean;terms?:unknown[];reconciliation?:unknown};
export const NICE13_TERMS:NiceTerm[]=(normalizedData.terms??[]) as NiceTerm[];
export const NICE13_DATA:NiceEditionData={edition:'NCL 13-2026',effectiveFrom:'2026-01-01',source:'WIPO',completeTerms:normalizedData.completeTerms===true&&normalizedData.reconciled===true,terms:NICE13_TERMS};
export const NICE13_RECONCILIATION=(normalizedData.reconciliation??null) as Nice13Reconciliation|null;
export function searchNiceTerms(query:string,terms:NiceTerm[]=NICE13_TERMS){const q=query.trim().toLocaleLowerCase();if(q.length<2)return[];return terms.filter(t=>(!t.language||t.language==='en')&&t.term.toLocaleLowerCase().includes(q)).slice(0,100);}
