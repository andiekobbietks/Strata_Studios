export interface UKIPORuleSetVersion {id:string;effectiveFrom:string;effectiveTo:string|null;status:'candidate'|'reviewed'|'published';jurisdiction:'GB';niceEdition:string;sourceIds:string[];sourcePins:Array<{sourceId:string;sha256:string}>;rules:{tm3:string;df2a:string;classification:string;fees:string};notes:string;}
export const UKIPO_RULESET_HISTORY:UKIPORuleSetVersion[]=[
{id:'ukipo-gb-2026.12.1',effectiveFrom:'2026-12-19',effectiveTo:null,status:'candidate',jurisdiction:'GB',niceEdition:'NCL 13-2026',sourceIds:['ukipo-tm3-form','ukipo-trade-mark-classification','ukipo-trade-mark-fees','ukipo-df2a-form','ukipo-design-illustrations-guide','ukipo-design-fees','nice-classification-13-2026'],sourcePins:[],rules:{tm3:'tm3-rules-2026.1',df2a:'df2a-rules-2026.1',classification:'ncl-13-2026',fees:'gb-ukipo-fees-2026-04-01'},notes:'Candidate ruleset. Official source snapshots and checksum-level review must be completed before publication.'}
];
export function resolveRuleSet(date:string){return UKIPO_RULESET_HISTORY.filter(r=>r.effectiveFrom<=date&&(!r.effectiveTo||date<=r.effectiveTo)).sort((a,b)=>b.effectiveFrom.localeCompare(a.effectiveFrom))[0];}

export function canPublishRuleSet(ruleSet:UKIPORuleSetVersion){return ruleSet.status==='reviewed'&&ruleSet.sourceIds.every(id=>ruleSet.sourcePins.some(pin=>pin.sourceId===id&&/^[a-f0-9]{64}$/i.test(pin.sha256)));}
