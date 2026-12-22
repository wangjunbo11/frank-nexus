import json
from pathlib import Path
import unittest

DIST = Path(__file__).resolve().parents[1] / 'dist'

class BibliographyTest(unittest.TestCase):
    def test_queues_disjoint(self):
        candidates = json.loads((DIST/'candidates.json').read_text())
        catalog = json.loads((DIST/'catalog.json').read_text())
        seen = {x['url'].lower().rstrip('/') for x in catalog if x['id'].startswith('L')}
        for x in candidates:
            key = x['url'].lower().rstrip('/')
            self.assertNotIn(key,seen)
            seen.add(key)
            if x.get('indexTopics'):
                self.assertTrue(x['metadataChecked'] and x['authors'] and x['auditStage'])
                self.assertTrue(x['metadataSource'].startswith('https://api.crossref.org/works/'))

    def test_sources(self):
        for x in json.loads((DIST/'catalog.json').read_text()):
            if x.get('metadataChecked') and '摘要已核对' in x['status']:
                self.assertTrue(x['abstract']['source'].startswith('https://'))
                self.assertTrue(x['themes'] and x['families'] and x['authors'])
