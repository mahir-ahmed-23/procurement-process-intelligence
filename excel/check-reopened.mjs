import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import { Workbook, SpreadsheetFile, FileBlob } from '@oai/artifact-tool';
const file=process.argv[2], output=process.argv[3];
const wb=await SpreadsheetFile.importXlsx(await FileBlob.load(file));
const scenario=wb.worksheets.getItem('Scenario');
const overview=wb.worksheets.getItem('Overview');
const cell=(sheet,address)=>sheet.getRange(address).values[0][0];
const checks=[];
for(const [rate,expected] of [[0,55.43888888888889],[.1,51.91027777777778],[.5,37.67881944444445]]){
  scenario.getRange('D6').values=[[rate]];wb.recalculate();
  assert.ok(Math.abs(cell(scenario,'D11')-expected)<1e-8);
  assert.ok(Math.abs(cell(overview,'H11')-expected)<1e-8);
  assert.ok(Math.abs(cell(scenario,'C11')-55.43888888888889)<1e-8);
  checks.push({rate,expected,status:'PASS'});
}
scenario.getRange('D6').values=[[null]];wb.recalculate();
assert.equal(cell(scenario,'D11'),'n.a.');assert.equal(cell(overview,'H11'),'n.a.');
checks.push({rate:null,status:'PASS'});
scenario.getRange('D6').values=[[.1]];wb.recalculate();
const result={engine:'artifact-tool XLSX import and recalculation',nativeExcelWeb:'NOT_RUN',status:'PASS',checks};
await fs.writeFile(output,JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify(result));
