import {spawn} from 'node:child_process';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
// Accept common preview-host flags while retaining the normal Next.js CLI.
const production=process.argv.includes('--production');
const args=process.argv.slice(2).filter(arg=>arg!=='--production').flatMap(arg=>arg==='--strictPort'?[]:[arg==='--host'?'--hostname':arg]);
const child=spawn(process.execPath,[require.resolve('next/dist/bin/next'),production?'start':'dev',...args],{stdio:'inherit',env:process.env});
child.on('exit',code=>process.exit(code??1));
for(const signal of ['SIGINT','SIGTERM'])process.on(signal,()=>child.kill(signal));
