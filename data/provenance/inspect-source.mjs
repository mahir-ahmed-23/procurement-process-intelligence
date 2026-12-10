// Independent source-format audit only; project transformations live in SQL.
import {createReadStream, writeFileSync, statSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {dirname, resolve} from 'node:path';
const here=dirname(fileURLToPath(import.meta.url));
const source=resolve(here,'../raw/BPI_Challenge_2019.csv');
const expected={events:1595923,cases:251734,purchasing_documents:76349,activities:42};
const hash=createHash('sha256'), ids=new Set(), cases=new Map(), documents=new Set(), activities=new Map(), missing=new Map(), years=new Map();
let header, row=[], field='', quoted=false, afterQuote=false, rows=0, malformed=0, duplicateIds=0, invalidDates=0, sentinelDates=0, minDate=null,maxDate=null, categoryConflicts=0;
let idx={};
function emitField(){row.push(field);field='';afterQuote=false;}
function emitRow(){
  if(row.length===1&&row[0]===''){row=[];return;}
  if(!header){header=row;idx=Object.fromEntries(header.map((n,i)=>[n.trim(),i]));row=[];return;}
  rows++;
  if(row.length!==header.length){malformed++;row=[];return;}
  for(let i=0;i<header.length;i++)if(row[i]==='')missing.set(header[i],(missing.get(header[i])||0)+1);
  const id=row[idx.eventID]; if(ids.has(id))duplicateIds++;else ids.add(id);
  const cid=row[idx['case concept:name']], cat=row[idx['case Item Category']], po=row[idx['case Purchasing Document']], activity=row[idx['event concept:name']];
  const record=cases.get(cid);
  if(!record) cases.set(cid,{category:cat,events:1,pre2017Events:0}); else {record.events++;if(record.category!==cat)categoryConflicts++;}
  documents.add(po);activities.set(activity,(activities.get(activity)||0)+1);
  const t=row[idx['event time:timestamp']];
  const m=/^(\d{2})-(\d{2})-(\d{4}) (\d{2}):(\d{2}):(\d{2})\.(\d{3})$/.exec(t);
  if(!m)invalidDates++;else{
    const [_,d,mo,y,h,mi,s,ms]=m;const iso=`${y}-${mo}-${d}T${h}:${mi}:${s}.${ms}`;
    const check=new Date(iso+'Z');
    if(Number.isNaN(check.valueOf())||check.toISOString().slice(0,-1)!==iso)invalidDates++;
    years.set(y,(years.get(y)||0)+1);
    if(y==='1948')sentinelDates++;
    if(Number(y)<2017)cases.get(cid).pre2017Events++;
    if(!minDate||iso<minDate)minDate=iso;if(!maxDate||iso>maxDate)maxDate=iso;
  }
  row=[];
}
const decoder=new TextDecoder('windows-1252');
for await(const bytes of createReadStream(source,{highWaterMark:1024*1024})){
  hash.update(bytes);
  const chunk=decoder.decode(bytes,{stream:true});
  for(const c of chunk){
    if(quoted){if(c==='"'){quoted=false;afterQuote=true;}else field+=c;continue;}
    if(afterQuote&&c==='"'){field+='"';quoted=true;afterQuote=false;continue;}
    if(c==='"'&&field===''){quoted=true;continue;}
    if(c===','){emitField();continue;}
    if(c==='\n'){emitField();emitRow();continue;}
    if(c==='\r')continue;
    if(afterQuote&&c!==' '&&c!=='\t')throw Error('Unexpected text after closing quote at record '+(rows+2));
    if(!afterQuote)field+=c;
  }
}
if(quoted)throw Error('Unclosed quote at EOF');
if(field!==''||row.length){emitField();emitRow();}
const cats={};for(const record of cases.values()){cats[record.category]??={cases:0,events:0,cases_with_pre2017_events:0,pre2017_events:0};cats[record.category].cases++;cats[record.category].events+=record.events;cats[record.category].pre2017_events+=record.pre2017Events;if(record.pre2017Events)cats[record.category].cases_with_pre2017_events++;}
const profile={source_file:'data/raw/BPI_Challenge_2019.csv',source_size_bytes:statSync(source).size,source_encoding:'windows-1252',sha256:hash.digest('hex'),rows,columns:header.length,column_names:header,cases:cases.size,purchasing_documents:documents.size,activities:activities.size,categories:cats,activity_counts:Object.fromEntries([...activities].sort((a,b)=>b[1]-a[1])),year_event_counts:Object.fromEntries([...years].sort()),earliest_timestamp_without_timezone:minDate,latest_timestamp_without_timezone:maxDate,data_quality:{malformed_records:malformed,duplicate_event_ids:duplicateIds,invalid_timestamp_formats_or_dates:invalidDates,year_1948_events:sentinelDates,category_conflict_events:categoryConflicts,empty_values:Object.fromEntries(missing)},expected_from_publisher:expected,checks:{event_count:rows===expected.events,case_count:cases.size===expected.cases,purchasing_documents:documents.size===expected.purchasing_documents,activities:activities.size===expected.activities}};
writeFileSync(resolve(here,'source_profile.json'),JSON.stringify(profile,null,2)+'\n');
console.log(JSON.stringify(profile,null,2));
if(malformed||duplicateIds||invalidDates||categoryConflicts||Object.values(profile.checks).some(v=>!v))process.exitCode=1;
