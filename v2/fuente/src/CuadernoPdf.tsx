import { jsPDF } from 'jspdf';
import type { Cuaderno } from './archivo';
import { listaLibros } from './datos';
import { referencia } from './rutas';

function descargarCuaderno(cuaderno: Cuaderno) {
  const pdf = new jsPDF({ compress: true, putOnlyUsedFonts: true });
  const ancho = pdf.internal.pageSize.getWidth();
  const alto = pdf.internal.pageSize.getHeight();
  const margen = 22;
  const fondo = alto - 24;
  let y = 24;
  pdf.setProperties({ title: cuaderno.titulo, subject: 'Cuaderno bíblico', creator: 'Sagrada Biblia' });

  function espacio(ms: number) {
    if (y + ms <= fondo) return;
    pdf.addPage();
    y = 24;
  }

  function texto(valor: string, tam: number, negrita = false, color = '#251f2c', sangria = 0) {
    pdf.setFont('helvetica', negrita ? 'bold' : 'normal');
    pdf.setFontSize(tam);
    pdf.setTextColor(color);
    const lineas: string[] = pdf.splitTextToSize(valor.normalize('NFC'), ancho - 2 * margen - sangria);
    const paso = tam * 0.48;
    for (const linea of lineas) {
      espacio(paso);
      if (linea) pdf.text(linea, margen + sangria, y);
      y += paso;
    }
  }

  texto('Cuaderno bíblico', 11, true, '#5b3a87');
  y += 3;
  texto(cuaderno.titulo, 24, true);
  y += 4;

  for (const p of cuaderno.entradas) {
    espacio(24);
    pdf.setDrawColor('#dfd6e8');
    pdf.line(margen, y, ancho - margen, y);
    y += 8;
    texto(referencia(listaLibros()[p.b], p.c, p.de, p.hasta), 13, true, '#5b3a87');
    y += 2;
    texto(p.texto, 11);
    if (p.nota.trim()) {
      y += 4;
      espacio(11);
      texto('Mi nota', 10, true, '#5b3a87');
      texto(p.nota, 11, false, '#251f2c', 3);
    }
    y += 5;
  }

  const paginas = pdf.getNumberOfPages();
  for (let i = 1; i <= paginas; i++) {
    pdf.setPage(i);
    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(8);
    pdf.setTextColor('#53495e');
    pdf.text('Sagrada Biblia · Universidad de Navarra (EUNSA)', margen, alto - 13);
    pdf.text(i + ' / ' + paginas, ancho - margen, alto - 13, { align: 'right' });
  }
  const nombre = cuaderno.titulo.normalize('NFD').replace(/\p{M}/gu, '')
    .replace(/[^a-zA-Z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 80).toLowerCase();
  pdf.save((nombre || 'cuaderno-biblico') + '.pdf');
}

export default function ExportarPdf({ cuaderno, avisar }: { cuaderno: Cuaderno; avisar: (s: string) => void }) {
  function exportar() {
    try {
      descargarCuaderno(cuaderno);
    } catch {
      avisar('No se pudo generar el PDF. Inténtalo de nuevo.');
    }
  }
  return <button type="button" className="principal" onClick={exportar}>Descargar PDF</button>;
}
