import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { Workbook, SpreadsheetFile } from '@oai/artifact-tool';

// Run from a temporary directory with the supplied artifact-tool runtime.
// The delivered workbook itself requires only a compatible Excel application.
if (process.argv.length !== 4) {
  throw new Error("Usage: build-workbook.mjs <absolute repository root> <absolute output directory>");
}
const root = path.resolve(process.argv[2]);
const outputDir = path.resolve(process.argv[3]);
const { records } = await import(pathToFileURL(path.join(root,'tests/lib/csv.mjs')).href);
const load = async name => {const result=[];for await(const row of records(path.join(root,'excel/data',name)))result.push(row);return result;};
const [all,sales,controls] = await Promise.all([load('case_index.csv'),load('sales_eligible.csv'),fs.readFile(path.join(root,'excel/data/controls.json'),'utf8').then(JSON.parse)]);
const wb=Workbook.create();
const names=['Overview','Scenario','Case index','Sales data','Checks','START.HERE'];
const sheets=Object.fromEntries(names.map(name=>[name,wb.worksheets.add(name)]));
const theme={ink:'#233B50',blue:'#336B87',line:'#CCD7DF',header:'#F2F2F2',input:'#FFF2CC',muted:'#666666'};
const num='#,##0.00';
// Arial is available in native Excel for the web; Helvetica Neue triggered font substitution.
const fontFamily='Arial';
function body(sheet,address){
  sheet.getRange(address).format={font:{name:fontFamily,size:10,color:'#222222'},verticalAlignment:'center',rowHeight:14};
}
function base(sheet,title,endCol,lastRow){
  body(sheet,`B2:${endCol}${lastRow}`);
  sheet.showGridLines=false;
  sheet.getRange(`B2:${endCol}2`).format.borders={bottom:{style:'thin',color:theme.line}};
  sheet.getRange('B2').values=[[title]];sheet.getRange('B2').format.font={size:14,bold:true,color:theme.ink};
  sheet.getRange('B2').format.rowHeight=22;sheet.getRange('B3').values=[[sheet.name]];
  sheet.getRange('B3').format.font.color=theme.muted;
  sheet.getRange(`B:${endCol}`).format.columnWidth=15;
  sheet.getRange('A:A').format.columnWidth=2.7109375;
}
function header(sheet,address){sheet.getRange(address).format={fill:theme.header,font:{bold:true,color:theme.ink},horizontalAlignment:'center',verticalAlignment:'center',wrapText:true,rowHeight:14};}
function section(sheet,address,text){const range=sheet.getRange(address);range.format={fill:'#E8EEF2',font:{bold:true,color:theme.ink}};range.getCell(0,0).values=[[text]];const row=/\d+/.exec(address)[0];sheet.getRange(`A${row}`).values=[['x']];sheet.getRange(`A${row}`).format.font={name:fontFamily,size:10,color:'#CCCCCC'};}
function note(sheet,address,text,height=28){
  // Write each note once. A one-cell assignment to a multi-cell range broadcasts.
  const [start,end=start]=address.split(':');const col=start.match(/[A-Z]+/)[0];const row=+start.match(/\d+/)[0];const last=+end.match(/\d+/)[0];
  const lineCount=last-row+1, width=Math.ceil(text.length/lineCount)+10;
  const words=text.split(' ');const lines=[];let line='';
  for(const word of words){if(line.length+word.length+1>width&&lines.length<lineCount-1){lines.push(line);line=word;}else line+=(line?' ':'')+word;}
  if(line)lines.push(line);
  sheet.getRange(address).format={wrapText:false,font:{italic:true,color:theme.muted},rowHeight:14};
  lines.forEach((line,i)=>sheet.getRange(`${col}${row+i}`).values=[[line]]);
}
function formula(sheet,address,value){sheet.getRange(address).formulas=[[value]];}
function linkCol(sheet,address,values){sheet.getRange(address).formulas=values.map(value=>[value]);sheet.getRange(address).format.font.color='#008000';}
function table(sheet,address,name){const t=sheet.tables.add(address,true,name);t.style='TableStyleLight9';t.showBandedRows=false;return t;}
function chartStyle(chart,title){chart.title=title;chart.titleTextStyle.fontSize=12;chart.titleTextStyle.typeface=fontFamily;chart.hasLegend=false;chart.xAxis={textStyle:{typeface:fontFamily,fontSize:10},majorGridlines:null,minorGridlines:null};chart.yAxis={min:0,numberFormatCode:'0.0',numberFormatSourceLinked:false,textStyle:{typeface:fontFamily,fontSize:10},majorGridlines:{fill:'#F2F2F2',width:1}};chart.series.items.forEach((s,i)=>s.fill=i?theme.blue:theme.ink);}

const ix=sheets['Case index'], ixStart=10, ixEnd=ixStart+all.length-1;
// Only the left table extends to the final case; right-hand controls stop at row 21.
base(ix,'Procurement case index','K',21);body(ix,`B9:F${ixEnd}`);ix.getRange('B:B').format.columnWidth=25;ix.getRange('C:C').format.columnWidth=29;ix.getRange('F:F').format.columnWidth=27;
note(ix,'B5:F5','All scoped purchase-order items. One row per case. Eligibility is the strict simple-flow baseline.',28);
ix.getRange('B6').values=[['Source: BPI Challenge 2019, Boudewijn van Dongen, CC BY 4.0']];
ix.getRange('B7').values=[[controls.sourceDoi]];ix.getRange('B7').format.font={color:'#0563C1',underline:'single'};
ix.getRange('B9:F9').values=[['Case ID','Spend area','Eligible (1/0)','Event count','Primary outcome']];header(ix,'B9:F9');
ix.getRange(`B${ixStart}:F${ixEnd}`).values=all.map(r=>[r.case_id,r.spend_area,+r.eligible,+r.event_count,r.cohort_status]);
ix.getRange(`D${ixStart}:E${ixEnd}`).setNumberFormat('#,##0');ix.getRange(`D${ixStart}:E${ixEnd}`).format.horizontalAlignment='right';
table(ix,`B9:F${ixEnd}`,'CaseIndex');ix.freezePanes.freezeRows(9);
section(ix,'H9:K9','Independent source controls');
const sourceControls=[['Scoped cases',controls.scopedCases],['Eligible cases',controls.eligibleCases],['Scoped events',controls.scopedEvents],['Sales scoped cases',controls.salesScopedCases],['Sales eligible cases',controls.salesEligibleCases],['Sales vendors',controls.salesVendors],['Sales companies',controls.salesCompanies],['Sales cycle days sum',controls.salesTotalDaysSum],['Sales cycle days median',controls.salesMedianDays]];
ix.getRange('H10:I18').values=sourceControls;ix.getRange('H:H').format.columnWidth=28;ix.getRange('I:I').format.columnWidth=18;ix.getRange('I10:I16').setNumberFormat('#,##0');ix.getRange('I17:I18').setNumberFormat(num);
note(ix,'H20:K21','Controls are independently calculated when the extracts are prepared. The Checks tab compares workbook results with these controls.',42);

const sd=sheets['Sales data'], sdStart=10,sdEnd=sdStart+sales.length-1;
base(sd,'Sales eligible cases','H',sdEnd);sd.getRange('B:B').format.columnWidth=25;sd.getRange('C:D').format.columnWidth=22;sd.getRange('E:H').format.columnWidth=21;
note(sd,'B5:H5','All 1,551 eligible Sales cases. No sampling. Recorded calendar days; identifiers are anonymised.',28);
note(sd,'B6:H6','Source: the case-metrics export, filtered to spend area Sales and eligible = 1. See Case index for attribution.',28);
sd.getRange('B9:H9').values=[['Case ID','Company','Vendor','PO to receipt days','Receipt to invoice days','Invoice to clear days','Total cycle days']];header(sd,'B9:H9');
sd.getRange(`B${sdStart}:H${sdEnd}`).values=sales.map(r=>[r.case_id,r.company,r.vendor,+r.po_to_receipt_days,+r.receipt_to_invoice_days,+r.invoice_to_clear_days,+r.total_cycle_days]);
sd.getRange(`E${sdStart}:H${sdEnd}`).setNumberFormat(num);sd.getRange(`E${sdStart}:H${sdEnd}`).format.horizontalAlignment='right';
table(sd,`B9:H${sdEnd}`,'SalesCases');sd.freezePanes.freezeRows(9);

const sc=sheets.Scenario,scStart=26,scEnd=scStart+sales.length-1;
// Do not style empty chart/control columns alongside every calculation row.
base(sc,'Sales improvement scenario','L',24);body(sc,`B25:F${scEnd}`);sc.getRange('B:B').format.columnWidth=27;sc.getRange('C:F').format.columnWidth=22;sc.getRange('G:G').format.columnWidth=3;sc.getRange('H:L').format.columnWidth=13;
sc.getRange('B5:B7').values=[['Selected interval'],['Assumed reduction'],['Input status']];
sc.getRange('D5').values=[['Receipt to invoice']];sc.getRange('D6').values=[[.1]];sc.getRange('D6').setNumberFormat('0%');
sc.getRange('D5:D6').format={fill:theme.input,font:{color:'#0000FF'},horizontalAlignment:'center'};
sc.getRange('D5').dataValidation={rule:{type:'list',values:['PO to receipt','Receipt to invoice','Invoice to clear']}};
sc.getRange('D6').dataValidation={rule:{type:'decimal',operator:'between',formula1:0,formula2:.5}};
sc.getRange('J5:J7').values=[['PO to receipt'],['Receipt to invoice'],['Invoice to clear']];
sc.getRange('J5:L7').format.font.color=theme.muted;
formula(sc,'D7','=IF(COUNTIF($J$5:$J$7,D5)<>1,"Choose an interval",IF(COUNT(D6)<>1,"Enter a reduction",IF(OR(D6<0,D6>0.5),"Use 0% to 50%","Ready")))');
sc.getRange('D7').format.horizontalAlignment='center';sc.getRange('D7').conditionalFormats.addCustom('=D7<>"Ready"',{fill:'#FCE4D6',font:{color:'#9C0006',bold:true}});
sc.getRange('B10:D10').values=[['Sales measure','Historical','Hypothetical']];header(sc,'B10:D10');
sc.getRange('B11:B14').values=[['Median total days'],['Mean total days'],['Mean reduction days'],['Eligible Sales cases']];
formula(sc,'C11',`=MEDIAN('Sales data'!H${sdStart}:H${sdEnd})`);
formula(sc,'C12',`=AVERAGE('Sales data'!H${sdStart}:H${sdEnd})`);
formula(sc,'D11',`=IF($D$7="Ready",MEDIAN(F${scStart}:F${scEnd}),"n.a.")`);
formula(sc,'D12',`=IF($D$7="Ready",AVERAGE(F${scStart}:F${scEnd}),"n.a.")`);
formula(sc,'D13',`=IF($D$7="Ready",AVERAGE(E${scStart}:E${scEnd}),"n.a.")`);
formula(sc,'C14',`=COUNTA('Sales data'!B${sdStart}:B${sdEnd})`);
formula(sc,'D14','=C14');sc.getRange('C11:D13').setNumberFormat(num);sc.getRange('C14:D14').setNumberFormat('#,##0');sc.getRange('C11:D14').format.horizontalAlignment='right';
note(sc,'B16:F17','This changes each case total before calculating its median. It is an illustrative assumption, not a forecast or achieved improvement.',42);
note(sc,'B19:F20','Recorded elapsed time is not staff working time. No labour or monetary savings are estimated. Sales coverage remains 59.43%.',42);
section(sc,'B23:F23','Per-case calculation');
sc.getRange('B25:F25').values=[['Case ID','Historical total days','Selected interval days','Assumed reduction days','Scenario total days']];header(sc,'B25:F25');
const formulas=sales.map((_,i)=>{const r=scStart+i,s=sdStart+i;return [`='Sales data'!B${s}`,`='Sales data'!H${s}`,`=IFERROR(CHOOSE(MATCH($D$5,$J$5:$J$7,0),'Sales data'!E${s},'Sales data'!F${s},'Sales data'!G${s}),"n.a.")`,`=IF($D$7="Ready",D${r}*$D$6,"n.a.")`,`=IF(E${r}="n.a.","n.a.",C${r}-E${r})`];});
sc.getRange(`B${scStart}:F${scEnd}`).formulas=formulas;sc.getRange(`B${scStart}:D${scEnd}`).format.font.color='#008000';sc.getRange(`C${scStart}:F${scEnd}`).setNumberFormat(num);sc.getRange(`C${scStart}:F${scEnd}`).format.horizontalAlignment='right';sc.freezePanes.freezeRows(25);
sc.getRange('H10:I12').values=[['Scenario','Median days'],['Historical',null],['Hypothetical',null]];formula(sc,'I11','=C11');formula(sc,'I12','=D11');sc.getRange('I11:I12').setNumberFormat(num);
const scenarioChart=sc.charts.add('bar',sc.getRange('H10:I12'));chartStyle(scenarioChart,'Sales median total cycle (days)');scenarioChart.setPosition('E14','I24');

const ov=sheets.Overview;
base(ov,'Procurement process review','K',42);ov.tabColor=theme.ink;ov.getRange('B:B').format.columnWidth=29;ov.getRange('C:E').format.columnWidth=15;ov.getRange('F:F').format.columnWidth=3;ov.getRange('G:G').format.columnWidth=28;ov.getRange('H:K').format.columnWidth=12;
ov.getRange('B5').values=[['Recommended next step']];ov.getRange('C5').values=[['Review Sales receipt-to-invoice cases']];ov.getRange('C5').format.font={bold:true,color:theme.ink};
note(ov,'B6:K7','Historical case study, 2018–2019 analysis window. The simple-flow cohort excludes incomplete and complex cases. Findings do not represent all procurement.',28);
ov.getRange('B9:C9').values=[['Scope measure','Cases']];header(ov,'B9:C9');
ov.getRange('B10:B13').values=[['Scoped purchase-order items'],['Eligible simple-flow items'],['Excluded items'],['Eligible coverage']];
formula(ov,'C10',`=COUNTA('Case index'!B${ixStart}:B${ixEnd})`);formula(ov,'C11',`=SUM('Case index'!D${ixStart}:D${ixEnd})`);formula(ov,'C12','=C10-C11');formula(ov,'C13','=IFERROR(C11/C10,"n.a.")');ov.getRange('C10:C12').setNumberFormat('#,##0');ov.getRange('C13').setNumberFormat('0.0%');ov.getRange('C10:C13').format.horizontalAlignment='right';
ov.getRange('G9:H9').values=[['Sales scenario','Days']];header(ov,'G9:H9');ov.getRange('G10:G14').values=[['Historical median total'],['Hypothetical median total'],['Mean assumed reduction'],['Reduction assumption'],['Selected interval']];linkCol(ov,'H10:H12',["='Scenario'!C11","='Scenario'!D11","='Scenario'!D13"]);formula(ov,'H13',`=IF('Scenario'!D7="Ready",'Scenario'!D6,"n.a.")`);formula(ov,'H14',`='Scenario'!D5`);ov.getRange('H10:H12').setNumberFormat(num);ov.getRange('H13').setNumberFormat('0%');ov.getRange('H10:H13').format.horizontalAlignment='right';
section(ov,'B16:E16','Coverage by spend area');ov.getRange('B18:E18').values=[['Spend area','Scoped cases','Eligible cases','Coverage']];header(ov,'B18:E18');
const areas=[...new Set(all.map(r=>r.spend_area))].sort((a,b)=>all.filter(r=>r.spend_area===b).length-all.filter(r=>r.spend_area===a).length);
areas.forEach((name,i)=>{const r=19+i;ov.getRange(`B${r}`).values=[[name]];formula(ov,`C${r}`,`=COUNTIFS('Case index'!$C$${ixStart}:$C$${ixEnd},B${r})`);formula(ov,`D${r}`,`=SUMIFS('Case index'!$D$${ixStart}:$D$${ixEnd},'Case index'!$C$${ixStart}:$C$${ixEnd},B${r})`);formula(ov,`E${r}`,`=IFERROR(D${r}/C${r},"n.a.")`);});
ov.getRange(`C19:D${18+areas.length}`).setNumberFormat('#,##0');ov.getRange(`E19:E${18+areas.length}`).setNumberFormat('0.0%');ov.getRange(`C19:E${18+areas.length}`).format.horizontalAlignment='right';
ov.getRange('G36:H39').values=[['Sales interval','Median days'],['PO to receipt',null],['Receipt to invoice',null],['Invoice to clear',null]];
['E','F','G'].forEach((c,i)=>formula(ov,`H${37+i}`,`=MEDIAN('Sales data'!${c}${sdStart}:${c}${sdEnd})`));ov.getRange('H37:H39').setNumberFormat(num);header(ov,'G36:H36');
const intervalChart=ov.charts.add('bar',ov.getRange('G36:H39'));chartStyle(intervalChart,'Sales recorded intervals (median days)');intervalChart.setPosition('G16','K32');
note(ov,'G33:K34','Stage medians do not add to the median total. Invoice clearance can reflect payment terms.',28);
note(ov,'B40:K41','Sales covers 1,551 of 2,610 scoped items and one anonymised company. Validate posting practices and excluded cases before proposing an operational pilot.',28);

const checks=sheets.Checks;
base(checks,'Reconciliation checks','F',30);checks.getRange('B:B').format.columnWidth=38;checks.getRange('C:E').format.columnWidth=20;checks.getRange('F:F').format.columnWidth=18;
note(checks,'B5:F6','These checks compare workbook calculations with independent extract controls. They do not feed the analysis or scenario.',28);
checks.getRange('B8:F8').values=[['Check','Workbook result','Extract control','Difference','Result']];header(checks,'B8:F8');
const checkRows=[
 ['Scoped cases',"='Overview'!C10","='Case index'!I10"],
 ['Eligible cases',"='Overview'!C11","='Case index'!I11"],
 ['Scoped event count',`=SUM('Case index'!E${ixStart}:E${ixEnd})`,"='Case index'!I12"],
 ['Sales scoped cases',`=COUNTIFS('Case index'!C${ixStart}:C${ixEnd},"Sales")`,"='Case index'!I13"],
 ['Sales eligible cases',`=COUNTA('Sales data'!B${sdStart}:B${sdEnd})`,"='Case index'!I14"],
 ['Sales cycle days sum',`=SUM('Sales data'!H${sdStart}:H${sdEnd})`,"='Case index'!I17"],
 ['Sales median total days',"='Scenario'!C11","='Case index'!I18"],
 ['Stage totals minus total days',`=SUM('Sales data'!E${sdStart}:G${sdEnd})-SUM('Sales data'!H${sdStart}:H${sdEnd})`,'=0'],
 ['Coverage rows sum',`=SUM('Overview'!C19:C${18+areas.length})`,"='Case index'!I10"]
];
checkRows.forEach(([label,actual,expected],i)=>{const r=9+i;checks.getRange(`B${r}`).values=[[label]];formula(checks,`C${r}`,actual);formula(checks,`D${r}`,expected);formula(checks,`E${r}`,`=C${r}-D${r}`);formula(checks,`F${r}`,`=IF(ABS(E${r})<0.000001,"Match","Investigate")`);});
checks.getRange('C9:E17').setNumberFormat('#,##0.000000');checks.getRange('C9:F17').format.horizontalAlignment='right';checks.getRange('F9:F17').conditionalFormats.addCustom('=F9<>"Match"',{fill:'#FCE4D6',font:{color:'#9C0006',bold:true}});
note(checks,'B20:F21','Case ID uniqueness and per-case stage reconciliation are also checked by the extract preparation script. Excel checks use a 0.000001-day numeric tolerance.',28);
note(checks,'B23:F23','Investigate any mismatch before using the scenario.');
note(checks,'B24:F24','Compare the affected cases with the source extract.');

const guide=sheets['START.HERE'];base(guide,'Workbook guide','H',34);guide.tabColor='#AAB7BF';guide.getRange('B:B').format.columnWidth=28;guide.getRange('C:H').format.columnWidth=15;
const instructions=[
 [5,'Read the overview','The decision is a case review of Sales. Coverage shows how much of each spend area fits the baseline.'],
 [8,'Change the scenario','On Scenario, edit D5 (interval) and D6 (0% to 50%). Historical figures stay fixed; hypothetical figures recalculate.'],
 [11,'Follow the calculation','Scenario row 26 onward shows each case total, selected interval, assumed reduction and revised total.'],
 [14,'Inspect the inputs','Case index contains all 15,182 scoped items. Sales data contains every eligible Sales item, with no sampling.'],
 [17,'Verify a refresh','Rebuild the SQL outputs, run node excel/prepare-data.mjs, then rebuild the workbook or update matching table ranges and controls.'],
 [20,'Check the results','All Checks results should read Match. Reconcile 15,182 scoped items, 5,984 eligible items and 1,551 eligible Sales items.'],
 [23,'Try a native PivotTable','In Excel, select CaseIndex, Insert > PivotTable. Use Spend area as Rows, Case ID as Count and Eligible (1/0) as Sum.'],
 [26,'Understand the limits','Recorded calendar time is not effort. The reduction is hypothetical. Repeated events and missing milestones do not prove errors.'],
 [29,'Sharing','The workbook uses public, anonymised data. The accompanying project documentation explains attribution and interpretation.']
];
instructions.forEach(([r,label,text])=>{guide.getRange(`B${r}`).values=[[label]];guide.getRange(`B${r}`).format.font.bold=true;note(guide,`C${r}:H${r+1}`,text,28);});

console.log('Workbook populated; calculating');
wb.recalculate();
const value=(sheet,address)=>sheets[sheet].getRange(address).values[0][0];
const median=xs=>{const a=[...xs].sort((x,y)=>x-y);return a.length%2?a[(a.length-1)/2]:(a[a.length/2-1]+a[a.length/2])/2;};
const close=(actual,expected,label)=>assert.ok(typeof actual==='number'&&Math.abs(actual-expected)<1e-8,`${label}: ${actual} != ${expected}`);
close(value('Overview','C10'),controls.scopedCases,'Scoped count');close(value('Overview','C11'),controls.eligibleCases,'Eligible count');
const tests=[];
for(const [stage,key] of [['PO to receipt','po_to_receipt_days'],['Receipt to invoice','receipt_to_invoice_days'],['Invoice to clear','invoice_to_clear_days']]){
  sc.getRange('D5').values=[[stage]];
  for(const rate of [0,.1,.5]){sc.getRange('D6').values=[[rate]];wb.recalculate();const expected=median(sales.map(r=>+r.total_cycle_days-(+r[key])*rate));close(value('Scenario','D11'),expected,`${stage} ${rate}`);close(value('Overview','H11'),expected,'Output propagation');close(value('Scenario','C11'),controls.salesMedianDays,'Historical unchanged');tests.push({stage,rate,median:expected,status:'PASS'});}
}
for(const invalid of [null,-.01,.51,'bad']){sc.getRange('D6').values=[[invalid]];wb.recalculate();assert.equal(value('Scenario','D11'),'n.a.');assert.equal(value('Overview','H11'),'n.a.');assert.equal(value('Overview','H13'),'n.a.');close(value('Scenario','C11'),controls.salesMedianDays,'Historical survives invalid input');tests.push({invalidRate:invalid,status:'PASS'});}
sc.getRange('D6').values=[[.1]];sc.getRange('D5').values=[['Unknown interval']];wb.recalculate();assert.equal(value('Scenario','D11'),'n.a.');tests.push({invalidStage:true,status:'PASS'});
sc.getRange('D5').values=[['Receipt to invoice']];wb.recalculate();
for(let i=9;i<=17;i++)assert.equal(value('Checks',`F${i}`),'Match');
await fs.mkdir(outputDir,{recursive:true});
const report={nativeExcelWeb:'NOT_RUN',nativePivotTable:'NOT_CREATED',reason:'Current authoring API documents unreliable PivotTable XLSX export; formula summaries and real Excel Tables are delivered.',inputSha256:controls.sha256,scopedCases:all.length,salesEligibleCases:sales.length,scenarioTests:tests,checks:'PASS',cachedScenarioMedian:value('Scenario','D11'),cachedHistoricalMedian:value('Scenario','C11')};
await fs.writeFile(path.join(outputDir,'validation.json'),JSON.stringify(report,null,2)+'\n');
const inspect=await wb.inspect({kind:'match',searchTerm:'#REF!|#DIV/0!|#VALUE!|#NAME\\?|#N/A|#NUM!|#NULL!|#SPILL!|#CALC!',options:{useRegex:true,maxResults:100},summary:'Final formula error scan'});
await fs.writeFile(path.join(outputDir,'formula-scan.ndjson'),inspect.ndjson+'\n');
console.log('Calculations and scenario tests passed; rendering');
for(const [name,range] of [['Overview','A1:K42'],['Scenario','A1:L30'],['Case index','A1:K22'],['Sales data','A1:H19'],['Checks','A1:F25'],['START.HERE','A1:H32']]){
  const image=await wb.render({sheetName:name,range,scale:1.5,format:'png'});
  await fs.writeFile(path.join(outputDir,`${name.replaceAll(' ','_')}.png`),new Uint8Array(await image.arrayBuffer()));
}
console.log('Previews rendered; exporting');
const file=await SpreadsheetFile.exportXlsx(wb);await file.save(path.join(outputDir,'Procurement_Analysis_Workbook.xlsx'));
console.log(JSON.stringify(report));
