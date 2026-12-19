"""Build WOFF2 fallbacks from the site's localized copy. Run with fonttools[woff].

Use python3 tools/build_font_subsets.py /path/to/noto-cjk
with a checkout of https://github.com/notofonts/noto-cjk (Serif and Sans OTFs).
"""
import ast
import re
import sys
from pathlib import Path

from fontTools import subset
from fontTools.ttLib import TTFont

ROOT = Path(__file__).resolve().parents[1] / 'docs'
OUT = ROOT / 'assets' / 'fonts'
REGIONS = [('zh-Hans', 'SC', 'SimplifiedChinese'), ('zh-Hant', 'TC', 'TraditionalChinese'),
           ('ja', 'JP', 'Japanese'), ('ko', 'KR', 'Korean')]


def read(path):
    return (ROOT / path).read_text(encoding='utf-8')


def editions(source):
    blocks = re.split(r"^    '?(zh-Hans|zh-Hant|ja|ko|en)'?: \{", source, flags=re.M)
    return dict(zip(blocks[1::2], blocks[2::2]))


def collect():
    hero = editions(read('app.js'))
    notes = read('journal/notes.js')
    journal = editions(notes)
    labels = read('music.js').split('const labels = {', 1)[1].split('};', 1)[0]
    music = {lang: ''.join(ast.literal_eval(row)) for lang, row in re.findall(
        r"^ *'?([\w-]+)'?: *(\[.*\]),?$", labels, flags=re.M)}
    # Both pages start in Simplified Chinese, except for language menu entries.
    html = read('index.html') + read('journal/index.html')
    menu = re.compile(r'data-set-lang="([^"]+)"[^>]*>([^<]+)</button>')
    entries = menu.findall(html)
    fallback = menu.sub('', html)
    sequence = read('sequence.js').split('const copy={', 1)[1]
    rows = [ast.literal_eval(row) for row in re.findall(
        r"^  (?:  \w+:|copy\.tap=)(\[.*\])[,;]?$", sequence, flags=re.M)]
    if not rows or not all(len(row) == 5 for row in rows):
        raise ValueError("Check the sequence.js translations before rebuilding")
    for i, (locale, code, region) in enumerate(REGIONS):
        voice = re.search(r"\{[^{}]*locale: '" + locale + r"'[^{}]*\}", notes)
        # Music uses the HTML locale (zh-CN / zh-TW), unlike the page dictionaries.
        html_lang = re.search(r"htmlLang: '([^']+)'", hero[locale]).group(1)
        text = (hero[locale] + journal[locale] + voice.group() + music[html_lang]
                + ''.join(name for key, name in entries if key == locale)
                + ''.join(row[i] for row in rows))
        if locale == 'zh-Hans':
            text += fallback
        # Leave Latin, numbers and spaces to the two existing Latin faces.
        chars = {ord(c) for c in text if 0x3000 <= ord(c) <= 0xD7AF or 0xFF00 <= ord(c) <= 0xFFEF}
        yield code, region, chars


def build(repo):
    OUT.mkdir(parents=True, exist_ok=True)
    notices = []
    for family in ('Serif', 'Sans'):
        license_text = (repo / family / 'LICENSE').read_text(encoding='utf-8')
        for code, region, chars in collect():
            name = f'Noto{family}CJK{code.lower()}-Regular.otf'
            font = TTFont(repo / family / 'OTF' / region / name, recalcTimestamp=False)
            missing = chars - font.getBestCmap().keys()
            if missing:
                raise ValueError(f'{name} missing {sorted(map(chr, missing))}')
            if code == 'SC':
                notices.append(f"Noto {family} CJK · {font['name'].getDebugName(5).split(';')[0]}\n"
                               + font['name'].getDebugName(0))
            options = subset.Options()
            options.layout_features = ['vert', 'vrt2', 'ccmp', 'mark', 'mkmk']
            options.name_IDs += [13, 14]
            subsetter = subset.Subsetter(options=options)
            subsetter.populate(unicodes=chars)
            subsetter.subset(font)
            font.flavor = 'woff2'
            path = OUT / f'noto-{family.lower()}-{code.lower()}.woff2'
            font.save(path)
            if chars - TTFont(path).getBestCmap().keys():
                raise ValueError(f'Incomplete subset {path}')
            print(path.name, len(chars), path.stat().st_size, flush=True)
    if (repo / 'Serif' / 'LICENSE').read_text(encoding='utf-8') != license_text:
        raise ValueError('Preserve both licenses separately')
    (OUT / 'OFL.txt').write_text('\n\n'.join(notices) + '\n\n' +
        'Regional WOFF2 subsets for DeskMew from https://github.com/notofonts/noto-cjk\n\n' +
        license_text, encoding='utf-8')


if __name__ == '__main__':
    build(Path(sys.argv[1]))
