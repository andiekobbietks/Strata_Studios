import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {createHash} from 'node:crypto';
import path from 'node:path';
import {setTimeout as delay} from 'node:timers/promises';
const run=promisify(execFile);
const base='https://www.wipo.int/classifications/data/nice/ITSupport_and_download_area/20260101/MasterFiles/';
const files=['ncl-20260101-classification_texts-20260715.zip','ncl-20260101-classification_top_structure-20250610.zip','ncl-20260101-classification_information_files-20251117.zip'];
const root=path.resolve('data/official/wipo/ncl-13-2026');await mkdir(root,{recursive:true});
const sourceChecksums=[];
for(const name of files){
 let bytes;
 let lastError;
 for(let attempt=1;attempt<=4;attempt++){
  try{
   const response=await fetch(base+name,{headers:{'User-Agent':'Strata-Studios-NCL13-Importer/1.0 (WIPO source attribution retained)','Accept':'application/zip,application/octet-stream;q=0.9,*/*;q=0.8'}});
   if(!response.ok)throw new Error('HTTP '+response.status+' '+response.statusText);
   bytes=Buffer.from(await response.arrayBuffer());
   if(bytes.length<1000)throw new Error('Downloaded file is unexpectedly small ('+bytes.length+' bytes)');
   break;
  }catch(error){lastError=error;if(attempt===4)throw new Error('WIPO download failed '+name+' after '+attempt+' attempts: '+String(lastError));await delay(attempt*1500);}
 }
 const target=path.join(root,name);
 let existing;
 try{existing=await readFile(target);}catch(error){if(error.code!=='ENOENT')throw error;}
 if(existing){
  const oldHash=createHash('sha256').update(existing).digest('hex');
  const newHash=createHash('sha256').update(bytes).digest('hex');
  if(oldHash!==newHash)throw new Error('Immutable WIPO archive collision for '+name+': existing '+oldHash+' vs downloaded '+newHash+'. Preserve both and review as a new candidate; refusing overwrite.');
  bytes=existing;
 }else await writeFile(target,bytes);
 await run('unzip',['-o',target,'-d',path.join(root,name.replace('.zip',''))]);
 const sha256=createHash('sha256').update(bytes).digest('hex');
 sourceChecksums.push({name,bytes:bytes.length,sha256,url:base+name});
 console.log(name,bytes.length,sha256);
}
const filesFound=[];async function walk(dir){const {readdir,stat}=await import('node:fs/promises');for(const n of await readdir(dir)){const p=path.join(dir,n);if((await stat(p)).isDirectory())await walk(p);else if(/\.(xml|txt|csv)$/i.test(n))filesFound.push(p);}}
for(const name of files)await walk(path.join(root,name.replace('.zip','')));
if(!filesFound.length)throw new Error('No XML/text files found in WIPO master files; inspect archive structure before normalising.');
const inventoryPath=path.join(root,'IMPORT_INVENTORY.json');
const inventory={edition:'NCL 13-2026',source:'WIPO',retrievedAt:new Date().toISOString(),sourceChecksums,files:filesFound.map(p=>({path:path.relative(root,p)})),normalizationStatus:'raw-master-files-preserved'};
await writeFile(inventoryPath,JSON.stringify(inventory,null,2));
const output=path.resolve('src/data/ukipo/classification/nice13-2026.terms.json');
await run('python3',['scripts/normalize-nice13-wipo.py','--root',root,'--inventory',inventoryPath,'--output',output]);
inventory.normalizationStatus='normalized-and-reconciled';
inventory.normalizedOutput=path.relative(process.cwd(),output);
await writeFile(inventoryPath,JSON.stringify(inventory,null,2));
console.log('WIPO NCL 13-2026 XML normalized and reconciled; raw source archives remain preserved.');
