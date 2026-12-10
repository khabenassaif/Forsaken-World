"""Create a standalone offline archive with milestones and playable game."""
from pathlib import Path
from zipfile import ZipFile,ZIP_DEFLATED
from base64 import b64encode
import re,subprocess
def standalone(folder):
    folder=Path(folder)
    html=(folder/'index.html').read_text()
    css=Path('dist/ui.css').read_text()
    for name in ['ibm-plex-mono','cinzel']:
        data=b64encode(Path(f'dist/{name}.woff2').read_bytes()).decode()
        css=css.replace(name+'.woff2','data:font/woff2;base64,'+data)
    if folder == Path('dist'):
        painting = b64encode((folder / 'ronin-valley.webp').read_bytes()).decode()
        html = html.replace('src="ronin-valley.webp"', 'src="data:image/webp;base64,' + painting + '"')
        assert 'src="data:image/webp;base64,' in html
    js=(folder/'game.js').read_text().replace('</script',r'<\/script')
    subprocess.run(['node','--check','-'],input=js.encode(),check=True)
    html=re.sub(r'<link[^>]*href="?ui.css"?[^>]*>',lambda _: '<style>'+css+'</style>',html)
    html=re.sub(r'<script src="?game.js"?></script>',lambda _:'<script>'+js+'</script>',html)
    assert '<style>' in html and len(html)>450000 and 'src="game.js"' not in html and html.count('data:font/woff2;base64,')==2
    print('PASS JS and embedded assets',folder)
    return html
out='dist/Forsaken-World.zip'
with ZipFile(out,'w',compression=ZIP_DEFLATED,compresslevel=8) as z:
    z.writestr('Forsaken-World.html',standalone('dist'))
    for i in range(1,4):
        z.writestr(f'Milestones/S{i}.html',standalone(f'stage-{i}'))
    for file in ['README.md','package.json','package-lock.json','tsconfig.json','release.py','build.mjs']:
        z.write(file)
    for base in ['src','docs','milestones','tests','licenses']:
        for f in sorted(Path(base).rglob('*')):
            if f.is_file() and not f.name.startswith('.') and '__pycache__' not in str(f):
                z.write(f)
    for f in Path('dist').glob('*LICENSE.txt'):
        z.write(f,'licenses/'+f.name)
with ZipFile(out) as z:
    assert z.testzip() is None
    print('ZIP verified:',out,len(z.namelist()),'files',Path(out).stat().st_size,'bytes')
