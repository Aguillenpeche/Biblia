import { PanelAa as PanelComun } from './menus/Menus';
import { PanelVoz } from './menus/Voz';
import { escala, type Ajustes } from './archivo';

type Props = { aj: Ajustes; cambiar: (p: Partial<Ajustes>) => void; cerrar: () => void };
export function PanelAa({ aj, cambiar, mas, cerrar }: Props & {mas:()=>void}) {
  const valor = Math.round(escala(aj)*20);
  return <PanelComun tamano={valor} fondo={aj.fondo} justificado={aj.justificado}
    aplicar={({tamano,fondo,justificado}) => cambiar({
      escala: valor===tamano ? escala(aj) : tamano/20, fondo, justificado
    })} cerrar={cerrar} mas={mas}/>;
}
export function OpcionesVoz({ aj, cambiar, cerrar, probar }: Props & { probar:()=>void }) {
  return <PanelVoz prefs={{line:aj.linea ?? (aj.amplio ? 1.85 : 1.62), rate:aj.velocidad, voice:aj.voz}}
    velocidades={[.85,1,1.15]} cerrar={cerrar} probar={probar}
    cambiar={({line,rate,voice}) => {
      if(line!==undefined) cambiar({linea:line,amplio:line>1.62});
      if(rate!==undefined) cambiar({velocidad:rate});
      if(voice!==undefined) cambiar({voz:voice});
    }}/>;
}
