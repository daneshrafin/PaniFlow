import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const expected=JSON.parse(readFileSync(new URL('../evidence/baseline-hashes.json',import.meta.url),'utf8'));
let failed=0;
for(const [file,before] of Object.entries(expected)){const after=createHash('sha256').update(readFileSync(file)).digest('hex');if(after!==before)failed++;console.log((after===before?'MATCH':'CHANGED')+' '+file+'\n  before '+before+'\n  after  '+after)}
console.log(Object.keys(expected).length+' protected files checked; '+failed+' changed.');if(failed)process.exitCode=1;
