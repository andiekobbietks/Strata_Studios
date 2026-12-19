import test from 'node:test';
import assert from 'node:assert/strict';
import {validateTM3} from './trademarkValidator';
import {validateDF2A} from './designValidator';
import {estimateTM3Fee,estimateDF2AFee,feeScheduleFor} from '../../data/ukipo/fees/ukipoFees';
import {NICE13_CLASS_INDEX,NICE13_DATA,NICE13_RECONCILIATION} from '../../data/ukipo/classification/nice13Terms';
const applicant={legalName:'Example Studio Ltd',applicantType:'company' as const,addressForService:'1 Example Street, London, EC1A 1AA',country:'United Kingdom'};
test('TM3 validator blocks missing applicant, mark and goods/services',()=>{
 const report=validateTM3({id:'t',applicant:{...applicant,legalName:''},markName:'',representation:{fileName:'',mimeType:'image/png',description:'',markType:'',colourClaim:'unknown',isLegible:false,isSingleRepresentation:true,containsMultipleSigns:false},goodsServices:[],proposedSeries:false,seriesMembers:[],seriesRationale:'',declarationConfirmed:false,filingRoute:'online',niceVersion:'NCL 13-2026',createdAt:'2026-12-19'});
 assert.ok(report.counts.block>=3);assert.equal(report.applicationKind,'TM3');
});
test('TM3 validator retains review state for series and exact terms',()=>{
 const report=validateTM3({id:'t',applicant,markName:'Example',representation:{fileName:'mark.png',mimeType:'image/png',description:'mark',markType:'figurative',colourClaim:'colour',isLegible:true,isSingleRepresentation:true,containsMultipleSigns:false},goodsServices:[{classNumber:30,wording:'pasta',source:'custom'}],proposedSeries:true,seriesMembers:[{fileName:'a.png',mimeType:'image/png',description:'',markType:'figurative',colourClaim:'colour',isLegible:true,isSingleRepresentation:true,containsMultipleSigns:false},{fileName:'b.png',mimeType:'image/png',description:'',markType:'figurative',colourClaim:'no-colour-claim',isLegible:true,isSingleRepresentation:true,containsMultipleSigns:false}],seriesRationale:'Differences in colour only',declarationConfirmed:true,filingRoute:'online',niceVersion:'NCL 13-2026',createdAt:'2026-12-19'});
 assert.ok(report.counts.review>=3);assert.equal(report.counts.block,0);
});
test('DF2A validator blocks more than 12 illustrations per design',()=>{
 const illustrations=Array.from({length:13},(_,i)=>({id:String(i),designNumber:1,fileName:'view.png',mimeType:'image/png',viewLabel:'View '+i,representationType:'photograph' as const,isClear:true,isolatedDesign:true,consistentWithOtherViews:true,hasCaptionsOrDimensions:false,hasUnrelatedObjects:false,isPresentationMockup:false}));
 const report=validateDF2A({id:'d',applicant,productIndication:'Chair',designCount:1,illustrations,publication:'publish',disclaimers:'',declarationConfirmed:true,filingRoute:'online',createdAt:'2026-12-19'});
 assert.equal(report.checks.find(c=>c.id==='DF2A-ILL-001')?.status,'block');
});
test('effective-dated fee calculators return published 2026 estimates',()=>{
 assert.equal(feeScheduleFor('2026-12-19')?.id,'gb-ukipo-fees-2026-04-01');
 assert.equal(estimateTM3Fee({date:'2026-12-19',route:'online',classes:3}).fee,325);
 assert.equal(estimateDF2AFee({date:'2026-12-19',route:'online',designs:10}).fee,85);
 assert.equal(estimateDF2AFee({date:'2026-12-19',route:'paper',designs:2}).fee,125);
});

test('NCL 13 index covers all 45 classes and does not overclaim term completeness',()=>{assert.equal(NICE13_CLASS_INDEX.length,45);assert.equal(NICE13_CLASS_INDEX[0].kind,'goods');assert.equal(NICE13_CLASS_INDEX[33].kind,'goods');assert.equal(NICE13_CLASS_INDEX[34].kind,'services');assert.equal(NICE13_CLASS_INDEX[44].kind,'services');if(NICE13_DATA.completeTerms){assert.ok(NICE13_DATA.terms.length>0);assert.equal(NICE13_RECONCILIATION?.reconciled,true);}else{assert.equal(NICE13_DATA.terms.length,0);}});

test('fee history selects the 2025 schedule for a historical filing date',()=>{assert.equal(feeScheduleFor('2025-06-01')?.id,'gb-ukipo-fees-2025-04-01');assert.equal(estimateTM3Fee({date:'2025-06-01',route:'online',classes:2}).fee,220);});
test('Right Start estimate distinguishes initial and continuation payments',()=>{const estimate=estimateTM3Fee({date:'2026-12-19',route:'right-start',classes:2});assert.equal(estimate.dueNow,155);assert.equal(estimate.totalIfContinued,310);});
