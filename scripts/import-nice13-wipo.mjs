import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {createHash} from 'node:crypto';
import path from 'node:path';
const run=promisify(execFile);
const base='https://www.wipo.int/classifications/data/nice/ITSupport_and_download_area/20260101/MasterFiles/';
const files=['ncl-20260101-classification_texts-20260715.zip','ncl-20260101-classification_top_structure-20250610.zip','ncl-20260101-classification_information_files-20251117.zip'];
const root=path.resolve('data/official/wipo/ncl-13-2026');await mkdir(root,{recursive:true});
const sourceChecksums=[];
for(const name of files){const response=await fetch(base+name);if(!response.ok)throw new Error('WIPO download failed '+name+': '+response.status);const bytes=Buffer.from(await response.arrayBuffer());await writeFile(path.join(root,name),bytes);await run('unzip',['-o',path.join(root,name),'-d',path.join(root,name.replace('.zip',''))]);const sha256=createHash('sha256').update(bytes).digest('hex');sourceChecksums.push({name,bytes:bytes.length,sha256,url:base+name});console.log(name,bytes.length,sha256);}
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
