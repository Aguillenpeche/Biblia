"""Convierte el ePub de la Sagrada Biblia (Universidad de Navarra, EUNSA) en los datos de la app.

Uso:  python3 scripts/extraer.py RUTA/Sagrada_Biblia.epub public/libros

Salida:
  indice.json        lista de los 73 libros (nombre, abreviatura, testamento, grupo, capítulos)
  NN.json            un archivo por libro: lista de capítulos; cada capítulo es una lista de bloques.

Bloque:  [tipo, contenido]
  tipo "T" título de parte   "t" título de sección   "s" quién habla (Cantar)
  tipo "p" prosa   "l" verso de poema   "m" verso sangrado
  contenido de p/l/m: lista de trozos; un número entero es un versículo, una lista [etiqueta]
  conserva letras y numeraciones dobles, una cadena es texto.
Solo usa la biblioteca estándar y lxml.
"""
import json, re, sys, zipfile, pathlib
from lxml import etree, html as lhtml

GRUPOS = [
    ('AT', 'Pentateuco', 5), ('AT', 'Libros históricos', 16), ('AT', 'Libros poéticos y sapienciales', 7),
    ('AT', 'Libros proféticos', 18), ('NT', 'Evangelios', 4), ('NT', 'Hechos de los Apóstoles', 1),
    ('NT', 'Cartas de san Pablo', 14), ('NT', 'Cartas católicas', 7), ('NT', 'Apocalipsis', 1),
]
# Abreviaturas que también se aceptan en el buscador (además de la del ePub y el nombre).
NOMBRES = {
    'Eclesiastés (Qohélet)': 'Eclesiastés', 'Eclesiástico (Sirácida)': 'Eclesiástico', 'Nahum': 'Nahúm',
}
SALTAR = {'h', 'h3', 'h4', 'lislib', 'h10', 'h11', 'h15', 'h20', 'h24', 'brk-aft'}
PROSA = {'tx', 'tx1', 'tx2', 'txe', 'calibre20', 'h13'}
VERSO = {'h6', 'h9', 's', 'h16', 'h21', 'h23', 'h14'}
SANGRADO = {'h7', 'h8', 'h17', 'h22'}
TITULO = {'h5', 'h12'}
HABLA = {'h18', 'h19'}
# Las cifras con dos numeraciones usan un guion bajo, por ejemplo tx-Dn-3-_92.
R_VER = re.compile(r'^tx-([0-9]?[A-Za-z]+)-(\d+)-_?(\d+)[a-z]*$')
R_CAP = re.compile(r'^tx-Cap-([0-9]?[A-Za-z]+)-(\d+)[a-z]?$')
NS = {'o': 'http://www.idpf.org/2007/opf', 'n': 'http://www.daisy.org/z3986/2005/ncx/'}


def limpio(s):
    return re.sub(r'[ \t\r\n\u00a0\u2009]+', ' ', s.replace('\ufeff', ''))


class Lector:
    def __init__(self):
        self.libros = []  # {'abr', 'caps': {n: [bloques]}}
        self.cap = None
        self.pend = []  # títulos que esperan al primer texto
        self.pend_v = None  # versículo cuyo número quedó en un título
        self.activo = False

    def libro(self):
        self.libros.append({'abr': None, 'caps': {}})
        self.cap, self.pend, self.activo = None, [], True

    def destino(self):
        return self.libros[-1]['caps'].setdefault(self.cap, [])

    # Recorre un elemento y produce trozos: texto o ('v', c, v, etiqueta) o ('c', n)
    def trozos(self, el, out):
        cl = (el.get('class') or '').split()
        idv = el.get('id') or ''
        if any(c.startswith('capital') for c in cl):
            for d in el.iter():
                m = R_CAP.match(d.get('id') or '')
                if m:
                    out.append(('c', m.group(1), int(m.group(2))))
            if el.tail and el is not self._raiz:
                out.append(limpio(el.tail))
            return
        m = R_CAP.match(idv)
        if m:
            out.append(('c', m.group(1), int(m.group(2))))
        m = R_VER.match(idv)
        txt = limpio(el.text_content()).strip()
        if m and re.fullmatch(r'\d+[a-z]{0,2}( ?\([\d,–-]+\))?', txt or ''):
            out.append(('v', m.group(1), int(m.group(2)), txt))
            if el.tail:
                out.append(limpio(el.tail))
            return
        if el.tag in ('i',) and ('k' in cl or 'k1' in cl):
            pass
        elif el.tag == 'b' and ('si' in cl or 'fin' in cl):
            pass
        else:
            if el.text:
                out.append(limpio(el.text))
            for h in el:
                if isinstance(h.tag, str):
                    self.trozos(h, out)
                elif h.tail:
                    out.append(limpio(h.tail))
        if el.tail and el is not self._raiz:
            out.append(limpio(el.tail))

    def bloque(self, el):
        tag = el.tag
        cl = (el.get('class') or '').split()
        c0 = cl[0] if cl else ''
        if tag == 'h1':
            self.libro()
            return
        if not self.activo:
            return
        if tag == 'h2' and c0 == 'tit':
            self.activo = False  # introducción a un grupo de libros
            return
        self._raiz = el
        out = []
        self.trozos(el, out)
        eventos = [t for t in out if isinstance(t, tuple)]
        for e in eventos:
            if self.libros[-1]['abr'] is None:
                self.libros[-1]['abr'] = e[1]
        if tag == 'h2' or c0 in TITULO or c0 in HABLA:
            for e in eventos:
                if e[0] == 'c':
                    self.cap = e[2]
            for d in el.iter():
                m = R_VER.match(d.get('id') or '')
                if m and (d.get('id') or '').endswith('m'):
                    self.pend_v = (int(m.group(2)), m.group(3))
            texto = re.sub(r'\s+', ' ', ''.join(t for t in out if isinstance(t, str))).strip()
            # «SALMO 23» ya figura como título del capítulo en la app.
            if texto and not re.fullmatch(r'SALMO \d+', texto):
                self.pend.append(['T' if tag == 'h2' else 's' if c0 in HABLA else 't', texto])
            return
        if c0 in SALTAR:
            for e in eventos:
                if e[0] == 'c':
                    self.cap = e[2]
            return
        tipo = 'p' if c0 in PROSA else 'l' if c0 in VERSO else 'm' if c0 in SANGRADO else None
        if tipo is None:
            raise SystemExit(f'Clase de párrafo desconocida: {tag}.{c0}: {lhtml.tostring(el)[:200]}')
        partes = []  # (cap, contenido)
        actual = []
        if self.pend_v:
            primero = next((t for t in out if not (isinstance(t, str) and not t.strip())), None)
            if not (isinstance(primero, tuple) and primero[0] == 'v'):
                out.insert(0, ('v', None, self.pend_v[0], self.pend_v[1]))
            self.pend_v = None
        cap_actual = self.cap
        for t in out:
            if isinstance(t, str):
                if t:
                    actual.append(t)
                continue
            n = t[2]
            if t[0] == 'c' or (t[0] == 'v' and n != cap_actual and cap_actual is not None):
                if any(isinstance(x, str) and x.strip() or isinstance(x, list) for x in actual):
                    partes.append((cap_actual, actual))
                    actual = []
                cap_actual = n
            if cap_actual is None:
                cap_actual = n
            if t[0] == 'v':
                actual.append(['V', t[3]])
        partes.append((cap_actual, actual))
        for cap, contenido in partes:
            if cap is None:
                continue
            seg = compacta(contenido)
            if not seg:
                continue
            self.cap = cap
            dest = self.destino()
            dest.extend(self.pend)
            self.pend = []
            dest.append([tipo, seg])


def compacta(contenido):
    seg = []
    for x in contenido:
        if isinstance(x, list):
            seg.append(int(x[1]) if x[1].isdigit() else [x[1]])
        elif seg and isinstance(seg[-1], str):
            seg[-1] += x
        else:
            seg.append(x)
    seg = [re.sub(r'\s+', ' ', s) if isinstance(s, str) else s for s in seg]
    if seg and isinstance(seg[0], str):
        seg[0] = seg[0].lstrip()
    if seg and isinstance(seg[-1], str):
        seg[-1] = seg[-1].rstrip()
    seg = [s for s in seg if s != '']
    if not any(isinstance(s, str) and s.strip() for s in seg):
        return []
    return seg


def main(epub, salida):
    z = zipfile.ZipFile(epub)
    opf_path = etree.fromstring(z.read('META-INF/container.xml')).find(
        './/{urn:oasis:names:tc:opendocument:xmlns:container}rootfile').get('full-path')
    base = opf_path.rsplit('/', 1)[0] + '/'
    opf = etree.fromstring(z.read(opf_path))
    man = {i.get('id'): i.get('href') for i in opf.find('o:manifest', NS)}
    spine = [base + man[i.get('idref')] for i in opf.find('o:spine', NS)]
    ncx = etree.fromstring(z.read(base + [h for h in man.values() if h.endswith('.ncx')][0]))
    toc = [(limpio(etree.tostring(p.find('n:navLabel/n:text', NS), method='text', encoding=str)).replace('&#160;', ' ').strip(),
            p.find('n:content', NS).get('src').split('#')[0]) for p in ncx.iter('{%s}navPoint' % NS['n'])]
    lector = Lector()
    nombres_libro = []
    empezado = False
    for archivo in spine:
        raiz = lhtml.fromstring(z.read(archivo))
        cuerpo = raiz.find('.//body')
        if cuerpo is None:
            continue
        for el in cuerpo.iter('p', 'h1', 'h2'):
            if el.tag == 'h1' and limpio(el.text_content()).strip() == 'GÉNESIS':
                empezado = True
            if not empezado:
                continue
            if el.tag == 'h1':
                nombres_libro.append(limpio(el.text_content()).strip())
            lector.bloque(el)
        # El EPUB separa Ap 22,16-21 en un archivo posterior al inicio del capítulo.
        # Finalizar solo después del epílogo, antes de las introducciones y notas.
        if (len(lector.libros) == 73 and lector.libros[-1]['abr'] == 'Ap'
                and any(re.fullmatch(r'tx-Ap-22-21m?', n.get('id', '')) for n in cuerpo.iter())):
            break
    else:
        raise SystemExit('No se encontró el último versículo de Apocalipsis en este EPUB.')
    epilogo = lector.libros[-1]['caps'][22]
    finales = [v for tag, bloque in epilogo if tag in ('p','l','m') for v in bloque if isinstance(v,int)]
    if finales[-6:] != list(range(16, 22)):
        raise SystemExit('Epílogo de Apocalipsis incompleto.')
    libros = [l for l in lector.libros if l['caps']]
    if len(libros) != 73:
        raise SystemExit(f'Se esperaban 73 libros y hay {len(libros)}')
    # Nombres desde el índice del ePub, en el mismo orden.
    titulos = [t for t, _ in toc if t and not t.isupper() and t not in ('Historia Deuteronomista', 'Historia del Cronista',
               'Últimos libros históricos del Antiguo Testamento', 'Santos Evangelios', 'Los escritos de San Pablo', 'Cartas Católicas')]
    titulos = [NOMBRES.get(t, t) for t in titulos][:73]
    salida = pathlib.Path(salida)
    salida.mkdir(parents=True, exist_ok=True)
    indice, i = [], 0
    for test, grupo, n in GRUPOS:
        for _ in range(n):
            l = libros[i]
            caps = [l['caps'][k] for k in sorted(l['caps'])]
            pr = 1 if 0 in l['caps'] else 0  # Eclesiástico tiene prólogo (capítulo 0)
            if sorted(l['caps']) != list(range(1 - pr, len(caps) + 1 - pr)):
                raise SystemExit(f'Capítulos no consecutivos en {l["abr"]}: {sorted(l["caps"])}')
            item = {'n': titulos[i], 'a': l['abr'], 'te': test, 'g': grupo, 'c': len(caps) - pr}
            if pr:
                item['pr'] = 1
            indice.append(item)
            (salida / f'{i + 1:02d}.json').write_text(json.dumps(caps, ensure_ascii=False, separators=(',', ':')), 'utf8')
            i += 1
    (salida / 'indice.json').write_text(json.dumps(indice, ensure_ascii=False, separators=(',', ':')), 'utf8')
    print('Libros:', len(indice), '· capítulos:', sum(x['c'] for x in indice))


if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2] if len(sys.argv) > 2 else 'public/libros')
