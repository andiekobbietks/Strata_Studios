import type {DF2AApplication,ComplianceCheck} from '../../types/compliance/ukipo';
import {buildComplianceReport,makeCheck,requiredText} from './ruleEngine';
export function validateDF2A(app:DF2AApplication){
 const checks:ComplianceCheck[]=[]; const a=app.applicant;
 const applicantOk=requiredText(a.legalName)&&!!a.applicantType&&requiredText(a.addressForService,8)&&requiredText(a.country);
 checks.push(makeCheck('DF2A-APP-001','Applicant identity and address',applicantOk?'pass':'block',applicantOk?'Applicant identity fields are populated.':'Enter legal name, applicant type, address for service and country.',['ukipo-df2a-form','ukipo-design-prepare']));
 checks.push(makeCheck('DF2A-PROD-001','Product indication',requiredText(app.productIndication,3)?'pass':'block',requiredText(app.productIndication,3)?'Product indication is present; confirm it accurately describes the article.':'Enter the product/article to which the design is applied.',['ukipo-df2a-form']));
 const countOk=Number.isInteger(app.designCount)&&app.designCount>=1&&app.designCount<=50;
 checks.push(makeCheck('DF2A-COUNT-001','Number of designs',countOk?'pass':'block',countOk?app.designCount+' design(s) recorded. Fees are based on designs, not illustrations.':'Design count must be an integer from 1 to 50 for this preparation flow.',['ukipo-design-publication','ukipo-design-apply']));
 const perDesignCounts=new Map<number,number>();for(const item of app.illustrations){perDesignCounts.set(item.designNumber,(perDesignCounts.get(item.designNumber)??0)+1);}
 const illustrationOk=app.illustrations.length>0&&app.illustrations.every(i=>Number.isInteger(i.designNumber)&&i.designNumber>=1&&i.designNumber<=app.designCount)&&(Array.from(perDesignCounts.values()).every(n=>n<=12))&&Array.from({length:app.designCount},(_,i)=>perDesignCounts.get(i+1)??0).every(n=>n>0);
 checks.push(makeCheck('DF2A-ILL-001','Illustration count per design',illustrationOk?'pass':'block',illustrationOk?app.illustrations.length+' illustration(s) recorded across '+perDesignCounts.size+' design(s); maximum 12 per design.':'Assign every view to a valid design number, provide at least one view for every design and do not exceed 12 illustrations for any one design.',['ukipo-design-illustrations-guide','ukipo-designs-timeline']));
 const filesOk=app.illustrations.every(i=>requiredText(i.fileName)&&/^image\/(png|jpeg|webp)$/.test(i.mimeType));
 checks.push(makeCheck('DF2A-ILL-002','Representation files',filesOk?'pass':'block',filesOk?'Each illustration has a supported image file.':'Each view needs a named PNG, JPEG or WebP file. Convert SVG/PDF separately and inspect the result.',['ukipo-design-illustrations-guide']));
 const issues=app.illustrations.filter(i=>!i.isClear||!i.isolatedDesign||!i.consistentWithOtherViews||i.hasCaptionsOrDimensions||i.hasUnrelatedObjects||i.isPresentationMockup);
 checks.push(makeCheck('DF2A-ILL-003','Representation quality and consistency',issues.length===0?'review':'block',issues.length===0?'Views marked clear, isolated and consistent; human visual inspection remains required.':issues.length+' view(s) flagged: inspect clarity, isolation, consistency, captions, unrelated objects and mockups.',['ukipo-design-illustrations-guide','ukipo-design-prepare']));
 const pub=app.publication!=='undecided'&&(app.publication!=='defer'||(Number.isInteger(app.defermentMonths)&&(app.defermentMonths??0)>=1&&(app.defermentMonths??0)<=12));
 checks.push(makeCheck('DF2A-PUB-001','Publication or deferment choice',pub?'pass':'block',pub?'Publication/deferment preference recorded; check current filing options.':'Choose publication or deferment from 1 to 12 months.',['ukipo-design-prepare','ukipo-design-apply']));
 checks.push(makeCheck('DF2A-DECL-001','Applicant declaration',app.declarationConfirmed?'review':'block',app.declarationConfirmed?'Declaration review indicated; retain explicit final confirmation.':'Declaration is not confirmed.',['ukipo-df2a-form']));
 return buildComplianceReport('DF2A',checks);
}
