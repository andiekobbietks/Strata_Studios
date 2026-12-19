import type {TM3Application,ComplianceCheck} from '../../types/compliance/ukipo';
import {buildComplianceReport,makeCheck,requiredText} from './ruleEngine';
import {NICE13_DATA,NICE13_TERMS} from '../../data/ukipo/classification/nice13Terms';
export function validateTM3(app:TM3Application){
 const checks:ComplianceCheck[]=[]; const a=app.applicant;
 const applicantOk=requiredText(a.legalName)&&!!a.applicantType&&requiredText(a.addressForService,8)&&requiredText(a.country);
 checks.push(makeCheck('TM3-APP-001','Applicant identity and address for service',applicantOk?'pass':'block',applicantOk?'Applicant identity fields are populated.':'Enter legal applicant name, applicant type, full address for service and country.',['ukipo-tm3-form','ukipo-tm3-publication']));
 const r=app.representation; const repOk=requiredText(app.markName)&&requiredText(r.fileName)&&/^image\/(png|jpeg|webp|svg\+xml)$/.test(r.mimeType)&&r.isLegible&&r.isSingleRepresentation&&!r.containsMultipleSigns&&!!r.markType;
 checks.push(makeCheck('TM3-MARK-001','Mark identity and representation',repOk?'pass':'block',repOk?'A single legible mark representation is described.':'Supply one legible supported representation, identify its type and remove multiple signs or unrelated content.',['ukipo-tm3-form','ukipo-trade-mark-online-application']));
 checks.push(makeCheck('TM3-MARK-002','Colour claim consistency',r.colourClaim==='unknown'?'review':'review',r.colourClaim==='unknown'?'Choose colour or no-colour claim; Strata cannot infer legal scope from pixels.':'Choice recorded; consistency of the claim and representation requires human review.',['ukipo-trade-mark-online-application']));
 const classes=new Set<number>(); let malformed=false;
 for(const item of app.goodsServices){if(!Number.isInteger(item.classNumber)||item.classNumber<1||item.classNumber>45||!requiredText(item.wording,2))malformed=true;classes.add(item.classNumber);}
 const goodsOk=app.goodsServices.length>0&&!malformed;
 checks.push(makeCheck('TM3-CLASS-001','Goods and services schedule',goodsOk?'review':'block',goodsOk?'Captured '+app.goodsServices.length+' wording item(s) across '+classes.size+' class(es). Verify exact wording and scope using the official search.':'Add exact goods/services wording and a valid Nice class (1–45). A class heading alone is not a specification.',['ukipo-trade-mark-classification','ukipo-trade-mark-manual-classification','nice-classification-13-2026']));
 checks.push(makeCheck('TM3-CLASS-002','Classification edition',app.niceVersion==='NCL 13-2026'?'pass':'block',app.niceVersion==='NCL 13-2026'?'Tagged to NCL 13-2026; confirm edition effective on filing date.':'Select the correct Nice edition for the filing date.',['nice-classification-13-2026']));
 const normalizeTerm=(value:string)=>value.trim().replace(/\\s+/g,' ').toLocaleLowerCase('en-GB');
 const termChecks=app.goodsServices.map(item=>{const matches=NICE13_TERMS.filter(term=>(!term.language||term.language==='en')&&normalizeTerm(term.term)===normalizeTerm(item.wording));return{item,matches,correctClass:matches.some(term=>term.classNumber===item.classNumber)};});
 const exactCount=termChecks.filter(x=>x.correctClass).length;
 const wrongClassCount=termChecks.filter(x=>x.matches.length>0&&!x.correctClass).length;
 const termStatus=!NICE13_DATA.completeTerms?'review':wrongClassCount>0?'review':exactCount===app.goodsServices.length&&app.goodsServices.length>0?'pass':'review';
 const termMessage=!NICE13_DATA.completeTerms?'The full WIPO NCL 13 term database is not yet imported and reconciled; exact-term matching is unavailable.':wrongClassCount>0?wrongClassCount+' exact term(s) were found only in a different Nice class. Review classification manually.':exactCount===app.goodsServices.length&&app.goodsServices.length>0?'All wording lines exactly match WIPO English indications in the selected classes. This is not a UKIPO acceptability determination.':exactCount+' of '+app.goodsServices.length+' wording line(s) exactly match WIPO English indications in the selected class; unmatched wording may be custom and needs review.';
 checks.push(makeCheck('TM3-CLASS-003','Exact WIPO term and class cross-check',termStatus,termMessage,['nice-classification-13-2026','ukipo-trade-mark-classification']));
 if(app.proposedSeries){const ok=app.seriesMembers.length>=2&&app.seriesMembers.length<=6&&app.seriesMembers.every(m=>requiredText(m.fileName)&&!!m.markType&&m.isLegible&&m.isSingleRepresentation&&!m.containsMultipleSigns)&&requiredText(app.seriesRationale,12);checks.push(makeCheck('TM3-SERIES-001','Series application',ok?'review':'block',ok?'Members and rationale recorded. Whether differences are only non-distinctive and do not substantially affect identity requires human review.':'A proposed series needs 2–6 legible single-sign member representations, a written rationale and human assessment. Do not assume colour and monochrome qualify.',['ukipo-tm3-form']));}
 else checks.push(makeCheck('TM3-SERIES-001','Series application','pass','Applicant has not selected a series application.'));
 checks.push(makeCheck('TM3-DECL-001','Applicant declaration',app.declarationConfirmed?'review':'block',app.declarationConfirmed?'Declaration review indicated; retain explicit final applicant confirmation before filing.':'Declaration is not confirmed.',['ukipo-tm3-form']));
 return buildComplianceReport('TM3',checks);
}
