"""Independent PNG, YOLO and partition audit. Run python tests/audit.py STUDY.zip."""
from collections import Counter
from hashlib import sha256
from io import BytesIO
from itertools import combinations
import json
import sys
from zipfile import ZipFile
from PIL import Image
import numpy as np

with ZipFile(sys.argv[1]) as z:
    assert z.testzip() is None
    manifest = json.loads(z.read('manifest.json'))
    rows = manifest['rows']
    assert len({r['id'] for r in rows}) == len(rows)
    for r in rows:
        name = r['id']
        a = z.read(f'images/{name}.jpg')
        b = z.read(f'masks/{name}.png')
        assert r['sha256'] == dict(image=sha256(a).hexdigest(), mask=sha256(b).hexdigest())
        assert Image.open(BytesIO(a)).size == (512,384)
        m = np.asarray(Image.open(BytesIO(b)).convert('RGB'))
        assert (m[:,:,0] == m[:,:,1]).all() and (m[:,:,0] == m[:,:,2]).all()
        mask = m[:,:,0]
        assert mask.max() <= len(r['characters'])
        visible = ''
        for c in r['characters']:
            y,x = np.where(mask == c['ordinal'])
            assert x.size == c['visible_pixels']
            if x.size:
                assert c['box_visible'] == [x.min(),y.min(),x.max()+1,y.max()+1]
                visible += c['char']
            else:
                assert c['box_visible'] is None
        assert visible == r['transcript_visible']
        assert r['round_trip_px'] <= .05
        for kind,items in [('plate',[r['plate']]),('chars',r['characters'])]:
            lines = z.read(f'{kind}/{name}.txt').decode().splitlines()
            for item,line in zip([v for v in items if v['visible_pixels']],lines,strict=True):
                cls,x,y,w,h = map(float,line.split())
                assert cls == (0 if kind=='plate' else manifest['classes'].index(item['char']))
                assert np.allclose([(x-w/2)*512,(y-h/2)*384,(x+w/2)*512,(y+h/2)*384],item['box_visible'])
    if len(rows)>1:
        part=lambda r:r['splits']['unseen-plate']
        for k in ('parent_id','scene_id','asset_id','group_id','transcript_full'):
            assert len({r[k] for r in rows}) == len({(r[k],part(r)) for r in rows})
        for i,j in combinations(rows,2):
            if part(i)!=part(j):
                assert (int(i['phash'],2)^int(j['phash'],2)).bit_count()>3
        for key in ['unseen-condition','unseen-plate']:
            print(key,Counter(r['splits'][key] for r in rows))
            if key=='unseen-condition':
                assert all(len({r['splits'][key] for r in rows if r['parent_id']==p})==3 for p in {r['parent_id'] for r in rows})
    print('Verified', len(rows),'samples,',sum(len(r['characters']) for r in rows),'glyphs')
