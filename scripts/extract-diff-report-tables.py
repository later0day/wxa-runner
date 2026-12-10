"""Fetch the four authorized reports and preserve every HTML table row with a stable ID."""
from html.parser import HTMLParser
from pathlib import Path
import urllib.request,json,hashlib,re
out=Path('logs/full-diff-business-2026-12-11');(out/'sources').mkdir(parents=True,exist_ok=True)
urls=json.loads(Path('reports/platform/wx-api-audit-2026-12-10/sources.json').read_text())
class Extract(HTMLParser):
 def __init__(self):
  super().__init__();self.skip=0;self.heading=None;self.headbuf='';self.h2='';self.h3='';self.tables=[];self.table=None;self.row=None;self.cell=None;self.text=[]
 def handle_starttag(self,t,a):
  if t in ['script','style']: self.skip+=1
  if self.skip:return
  if t in ['h1','h2','h3','h4']:self.heading=t;self.headbuf=''
  if t=='table':self.table={'section':self.h2,'subsection':self.h3,'headers':[],'rows':[]};self.tables.append(self.table)
  if t=='tr':self.row=[]
  if t in ['th','td']:self.cell=''
 def handle_data(self,s):
  if self.skip:return
  self.text.append(s)
  if self.heading:self.headbuf+=s
  if self.cell is not None:self.cell+=s
 def handle_endtag(self,t):
  if t in ['script','style']: self.skip-=1;return
  if self.skip:return
  if t==self.heading:
   if t=='h2':self.h2=self.headbuf.strip();self.h3=''
   if t in ['h3','h4']:self.h3=self.headbuf.strip()
   self.heading=None
  if t in ['th','td'] and self.cell is not None:self.row.append(re.sub(r'\s+',' ',self.cell).strip().replace('↕',''));self.cell=None
  if t=='tr' and self.table is not None and self.row:
   if not self.table['headers']:self.table['headers']=self.row
   else:self.table['rows'].append(self.row)
  if t=='table':self.table=None
sources=[];alltables={}
for item in urls:
 try:
  with urllib.request.urlopen(item['url'],timeout=30) as response:
   raw=response.read();status=response.status
 except Exception as e:
  raise RuntimeError(item['name']+' fetch failed: '+str(e))
 name=item['name'];(out/'sources'/f'{name}.html').write_bytes(raw)
 parser=Extract();parser.feed(raw.decode('utf8'))
 (out/'sources'/f'{name}.txt').write_text('\n'.join(t.strip() for t in parser.text if t.strip()))
 for ti,t in enumerate(parser.tables,1):
  t['id']=f'{name}-table-{ti}'
  t['rows']=[{'id':f'{name}-T{ti:02}-R{ri:03}','cells':row} for ri,row in enumerate(t['rows'],1)]
 alltables[name]=parser.tables
 sources.append({'name':name,'url':item['url'],'httpStatus':status,'sha256':hashlib.sha256(raw).hexdigest(),'bytes':len(raw),'unchangedFromPrevious':hashlib.sha256(raw).hexdigest()==item['sha256']})
 print(name,len(parser.tables),'tables',sum(len(t['rows']) for t in parser.tables),'rows')
 for t in parser.tables:print(' ',t['id'],t['section'],t['subsection'],len(t['rows']))
(out/'report-tables.json').write_text(json.dumps(alltables,ensure_ascii=False,indent=2)+'\n')
(out/'sources.json').write_text(json.dumps(sources,ensure_ascii=False,indent=2)+'\n')
