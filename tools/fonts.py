"""cuts the web fonts down to Latin and Devanagari: python tools/fonts.py FOLDER_WITH_TTFS"""
import sys
from fontTools import subset
U=[*range(32,127),*range(0xa0,0x180),*range(0x900,0x980),0x200c,0x200d,0x2013,0x2014,0x2018,0x2019,0x201c,0x201d,0x2022,0x2026,0x20b9,0x25cc]
for src,dst in(('RozhaOne-Regular','rozha'),('Khand-Medium','khand'),('Tillana-SemiBold','tillana')):
    o=subset.Options();o.flavor='woff2';o.layout_features=['*'];o.hinting=dst=='khand'
    f=subset.load_font(f'{sys.argv[1]}/{src}.ttf',o);s=subset.Subsetter(o);s.populate(unicodes=U);s.subset(f);subset.save_font(f,f'src/fonts/{dst}.woff2',o)
