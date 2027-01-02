from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlsplit
import json, subprocess, tempfile, shutil,re
root=Path(__file__).resolve().parents[1]
outpost=root/'outpost'
class Parser(HTMLParser):
    def __init__(self): super().__init__(); self.ids=[];self.links=[];self.title=[];self.robots=[];self.radios=[];self.labels=[];self.script=[] 
    def handle_starttag(self,tag,attrs):
        attrs=dict(attrs)
        if 'id' in attrs:self.ids.append(attrs['id'])
        if tag in ('a','link','script'):
            v=attrs.get('href',attrs.get('src',''))
            if v:self.links.append((tag,v))
        if tag=='meta' and attrs.get('name')=='robots':self.robots.append(attrs.get('content'))
        if tag=='input' and attrs.get('name')=='outputFormat':self.radios.append(attrs.get('value'))
        if tag=='label' and attrs.get('for'):self.labels.append(attrs['for'])
    handle_startendtag=handle_starttag
pages=list(outpost.rglob('*.html'))
assert len(pages)==12
for p in sorted(pages):
    s=p.read_text()
    q=Parser();q.feed(s)
    assert len(q.ids)==len(set(q.ids)),f'Duplicate ID: {p}'
    assert 'noindex' in q.robots, f'No noindex: {p}'
    for tag,link in q.links:
        if urlsplit(link).scheme or link.startswith(('#','//')):continue
        target=p.parent/link
        if target.is_dir():target=target/'index.html'
        assert target.is_file(), f'Missing {p}: {link}'
    if p.parent!=outpost:
        assert set(q.radios)=={'screen','word','pdf','both'}
        assert '../../index.html' in [v for _,v in q.links]
        assert all(x in q.ids for x in q.labels),f'Bad label {p}'
    print('PASS static '+str(p.relative_to(root)))
print('TOTAL 12 pages verified')
