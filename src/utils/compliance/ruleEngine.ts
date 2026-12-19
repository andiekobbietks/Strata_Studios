import type {ComplianceCheck,ComplianceReport,ApplicationKind,CheckStatus} from '../../types/compliance/ukipo';
import {COMPLIANCE_DISCLAIMER,COMPLIANCE_RULESET_VERSION} from '../../types/compliance/ukipo';
export function buildComplianceReport(applicationKind:ApplicationKind,checks:ComplianceCheck[]):ComplianceReport{
 const counts:Record<CheckStatus,number>={pass:0,review:0,block:0,'not-assessed':0}; for(const c of checks) counts[c.status]++;
 const blockingIssues=checks.filter(c=>c.status==='block').map(c=>c.message);
 return {applicationKind,ruleSetVersion:COMPLIANCE_RULESET_VERSION,evaluatedAt:new Date().toISOString(),checks,counts,readyForHumanReview:counts.block===0&&counts['not-assessed']===0,blockingIssues,disclaimer:COMPLIANCE_DISCLAIMER};
}
export function requiredText(v:string|undefined,min=2){return typeof v==='string'&&v.trim().length>=min;}
export function makeCheck(id:string,label:string,status:CheckStatus,message:string,sourceIds:string[]=[]):ComplianceCheck{return {id,label,status,message,sourceIds,ruleVersion:COMPLIANCE_RULESET_VERSION};}
