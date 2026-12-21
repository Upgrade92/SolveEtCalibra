import {readFileSync} from 'node:fs'
const bom=JSON.parse(readFileSync('sbom.cdx.json','utf8'))
if(bom.bomFormat!=='CycloneDX'||!Array.isArray(bom.components)||!bom.components.some(x=>x.name==='sql.js')) throw Error('CycloneDX incomplete')
console.log('CycloneDX',bom.specVersion,bom.components.length,'components')
