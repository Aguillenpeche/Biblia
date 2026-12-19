"""Verifica los libros de la aplicación. Opcionalmente los coteja con el EPUB."""
import json
from pathlib import Path
import re
import subprocess
import sys
import tempfile

LIBROS = Path(__file__).resolve().parents[2] / 'libros'


def leer(nombre):
    return json.loads((LIBROS / nombre).read_text(encoding='utf-8'))


def verificar():
    indice = leer('indice.json')
    if len(indice) != 73 or sum(libro['c'] for libro in indice) != 1328:
        raise SystemExit('Índice incompleto')
    controles = {('Jos', 21): '41', ('Ne', 7): '71', ('Tb', 6): '3',
                 ('Est', 4): '17aa', ('Est', 8): '12cc', ('1M', 13): '54',
                 ('Dn', 3): '92', ('Ap', 22): '21'}
    total = 0
    for pos, libro in enumerate(indice, 1):
        capitulos = leer(f'{pos:02}.json')
        sigla, prologo = libro['a'], libro.get('pr', 0)
        if len(capitulos) != libro['c'] + prologo:
            raise SystemExit(f'Número de capítulos incorrecto en {sigla}')
        for numero, cap in enumerate(capitulos, 1 - prologo):
            ids = []
            for tipo, bloque in cap:
                if tipo not in ('p', 'l', 'm'):
                    continue
                for item in bloque:
                    if isinstance(item, str):
                        continue
                    etiqueta = str(item) if isinstance(item, int) else item[0]
                    marca = re.fullmatch(r'([0-9]{1,4}[a-z]{0,2})(?: ?\([0-9,–-]+\))?', etiqueta)
                    if not marca:
                        raise SystemExit(f'Etiqueta inválida en {sigla} {numero}, {etiqueta}')
                    ids.append(marca[1])
            if not cap or len(ids) != len(set(ids)):
                raise SystemExit(f'Capítulo vacío o referencias duplicadas en {sigla} {numero}')
            control = controles.pop((sigla, numero), None)
            if control and control not in ids:
                raise SystemExit(f'Falta la referencia {sigla} {numero},{control}')
            if (sigla, numero) == ('Ap', 22) and ids != list(map(str, range(1, 22))):
                raise SystemExit('Apocalipsis 22 incompleto')
            total += len(ids)
    if controles or total != 35770:
        raise SystemExit(f'Revisar las referencias del EPUB. Se han detectado {total}.')
    print(f'73 libros, 1328 capítulos y el prólogo del Eclesiástico, {total} referencias.')


def cotejar(epub):
    with tempfile.TemporaryDirectory() as directorio:
        subprocess.run([sys.executable, Path(__file__).with_name('extraer.py'), epub, directorio],
                       check=True)
        for archivo in Path(directorio).glob('*.json'):
            if archivo.read_bytes() != (LIBROS / archivo.name).read_bytes():
                raise SystemExit(f'Diferencias en {archivo.name}')
    print('El índice y los 73 libros coinciden con la extracción del EPUB.')


if __name__ == '__main__':
    verificar()
    if len(sys.argv) > 1:
        cotejar(sys.argv[1])
