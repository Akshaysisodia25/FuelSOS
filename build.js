import {build} from 'esbuild'
import {cpSync,rmSync} from 'node:fs'
rmSync('dist',{recursive:true,force:true})
cpSync('public','dist',{recursive:true})
await build({entryPoints:['src/main.jsx'],bundle:true,format:'esm',splitting:true,outdir:'dist',minify:true,jsx:'automatic',logLevel:'info'})
