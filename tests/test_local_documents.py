import importlib.util,pathlib,tempfile,unittest,zipfile
import xml.etree.ElementTree as E
path=pathlib.Path(__file__).resolve().parents[1]/'scripts/sync_local_documents.py'
spec=importlib.util.spec_from_file_location('sync',path);sync=importlib.util.module_from_spec(spec);spec.loader.exec_module(sync)
W=sync.W
class ReviewImportTests(unittest.TestCase):
 def parse(self,paragraphs):
  root=E.Element(W+'document');body=E.SubElement(root,W+'body')
  for text,level in paragraphs:
   p=E.SubElement(body,W+'p')
   if level is not None:
    pr=E.SubElement(p,W+'pPr');E.SubElement(pr,W+'pStyle',{W+'val':'aa'});n=E.SubElement(pr,W+'numPr');E.SubElement(n,W+'ilvl',{W+'val':str(level)})
   r=E.SubElement(p,W+'r');E.SubElement(r,W+'t').text=text
  with tempfile.TemporaryDirectory() as tmp:
   path=pathlib.Path(tmp)/'review.docx'
   with zipfile.ZipFile(path,'w') as z:z.writestr('word/document.xml',E.tostring(root))
   return sync.import_review(path)
 def source(self,text,refs,heading=False):
  return [('Part I Theory',None),('Chapter',0),('Section',1),(text,None)]+([('参考文献',None)] if heading else [])+[(r,None) for r in refs]
 def refs(self):return ['Li, H. (2026). Groundwater. https://doi.org/10.1/li','Lin, X. (2026). Water. https://doi.org/10.1/lin','Jones, A. (2003). Crops. https://doi.org/10.1/jones']
 def test_untitled_bibliography_is_not_last_section(self):
  parts,refs,audit=self.parse(self.source('Lin等（2026）研究用水。',self.refs()))
  section=parts[0]['chapters'][0]['sections'][0]
  self.assertEqual(len(section['blocks']),1);self.assertEqual(len(refs),3)
  self.assertEqual([r['author'] for r in refs if r['usedIn']],['Lin'])
 def test_heading_and_merged_references(self):
  a,b,c=self.parse(self.source('Li等（2026）研究。',[self.refs()[0]+self.refs()[1],self.refs()[2]],True))
  self.assertEqual(len(b),3);self.assertEqual(c['ambiguous'],[])
 def test_unknown_citation_does_not_get_guessed(self):
  a,b,c=self.parse(self.source('Unknown等（2020）研究。',self.refs()))
  self.assertEqual(c['linkedReferences'],0);self.assertEqual(len(c['unmatched']),1)
 def test_ambiguous_author_year_does_not_get_forced(self):
  refs=['Wang, X. (2026). Irtysh basin. https://doi.org/10.1/a','Wang, H. (2026). Temperature optima. https://doi.org/10.1/b',self.refs()[2]]
  a,b,c=self.parse(self.source('Wang等（2026）研究资源。',refs))
  self.assertEqual(c['linkedReferences'],0);self.assertEqual(len(c['ambiguous']),1)
 def test_fao_alias_maps_to_corporate_author(self):
  refs=['Food and Agriculture Organization of the United Nations. (2021). Water. https://doi.org/10.1/fao',*self.refs()]
  a,b,c=self.parse(self.source('FAO（2021）提出节水建议。',refs))
  self.assertEqual(c['linkedReferences'],1)
 def test_ipcc_alias_maps_to_corporate_author(self):
  refs=['Intergovernmental Panel on Climate Change. (2022). Impacts. https://doi.org/10.1/ipcc',*self.refs()]
  a,b,c=self.parse(self.source('IPCC（2022）讨论适应不当。',refs,True))
  self.assertEqual(c['linkedReferences'],1)
  self.assertEqual(c['unmatched'],[])
 def test_unesco_and_state_council_citations_link(self):
  refs=['UNESCO. (2022). Groundwater. https://unesco.org/report',"State Council of the People's Republic of China. (2021). Groundwater. https://gov.cn/report",*self.refs()]
  a,b,c=self.parse(self.source('UNESCO（2022）与国务院（2021）提供资料。',refs,True))
  self.assertEqual(c['linkedReferences'],2)
  self.assertEqual(c['ambiguous'],[])
 def test_parenthetical_citation_preserves_exact_span_and_backlink(self):
  text='A previous result (Li et al., 2026) supports this comparison.'
  a,b,c=self.parse(self.source(text,self.refs(),True))
  section=a[0]['chapters'][0]['sections'][0];citation=section['blocks'][0]['citations'][0]
  self.assertEqual(text[citation['start']:citation['end']],'Li et al., 2026')
  self.assertEqual([r['author'] for r in b if r['usedIn']],['Li'])
  self.assertEqual(section['referenceIds'],[citation['referenceId']])
 def test_parenthetical_same_author_year_remains_ambiguous(self):
  refs=['Li, A. (2026). One. https://doi.org/10.1/a','Li, B. (2026). Two. https://doi.org/10.1/b',self.refs()[2]]
  a,b,c=self.parse(self.source('Comparison (Li et al., 2026).',refs,True))
  self.assertEqual(c['linkedReferences'],0);self.assertEqual(len(c['ambiguous']),1)
if __name__=='__main__':unittest.main()

class SourceScanTests(unittest.TestCase):
 def test_skip_private_generated_and_symlinked_sources(self):
  with tempfile.TemporaryDirectory() as tmp:
   root=pathlib.Path(tmp)
   for name in ['Nexus研究.docx','方法/来源.pdf','.nexus-private-backups/旧稿.docx','~$Nexus研究.docx','project/.local/private.csv','project/dist/data.csv']:
    p=root/name;p.parent.mkdir(parents=True,exist_ok=True);p.write_text('fixture')
   (root/'project/.git').mkdir()
   (root/'link.pdf').symlink_to(root/'方法/来源.pdf')
   found={str(p.relative_to(root)) for p in sync.iter_source_files(root)}
   self.assertEqual(found,{'Nexus研究.docx','方法/来源.pdf'})
 def test_skip_exported_website_without_git_metadata(self):
  with tempfile.TemporaryDirectory() as tmp:
   root=pathlib.Path(tmp);site=root/'archive'
   (site/'dist').mkdir(parents=True);(site/'scripts').mkdir()
   (site/'dist/catalog.json').write_text('[]');(site/'scripts/build_pages.py').touch()
   (site/'data.csv').write_text('private')
   self.assertEqual(list(sync.iter_source_files(root)),[])
   self.assertFalse(sync.source_path_allowed(root/'.nexus-private-backups/old.docx',root))
   self.assertTrue(sync.source_path_allowed(root/'方法/removed.pdf',root))
