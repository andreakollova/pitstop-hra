export type Phase = 'warmup' | 'main' | 'cooldown';

export interface Card {
  id: string;
  phase: Phase;
  text: string;
}

export const phaseInfo: Record<Phase, { name: string; label: string; color: string; glowClass: string; description: string }> = {
  warmup: {
    name: 'Formation Lap',
    label: 'WARM-UP',
    color: '#ff6b35',
    glowClass: 'glow-orange',
    description: 'Zahrejte sa',
  },
  main: {
    name: 'Race Mode',
    label: 'MAIN EVENT',
    color: '#e10600',
    glowClass: 'glow-red',
    description: 'Plný plyn',
  },
  cooldown: {
    name: 'Cool-down Lap',
    label: 'COOLDOWN',
    color: '#00d2be',
    glowClass: 'glow-teal',
    description: 'Vychladnite spolu',
  },
};

export const cards: Card[] = [
  // WARM-UP
  { id: 'w1', phase: 'warmup', text: 'Pozri sa jej do očí 30 sekúnd bez slova.' },
  { id: 'w2', phase: 'warmup', text: 'Pošepkaj jej na ucho, čo sa ti na nej páči.' },
  { id: 'w3', phase: 'warmup', text: 'Pohlaď ju po vnútornej strane predlaktia.' },
  { id: 'w4', phase: 'warmup', text: 'Daj jej pomalý bozk na čelo.' },
  { id: 'w5', phase: 'warmup', text: 'Objím ju zozadu a drž ju 20 sekúnd.' },
  { id: 'w6', phase: 'warmup', text: 'Pomaly jej prejdi rukou po vlasoch.' },
  { id: 'w7', phase: 'warmup', text: 'Nakresli jej prstom srdce na chrbát.' },
  { id: 'w8', phase: 'warmup', text: 'Pobozkaj ju na zápästie.' },
  { id: 'w9', phase: 'warmup', text: 'Zatancujte si spolu na jednu pesničku.' },
  { id: 'w10', phase: 'warmup', text: 'Pohlaď ju po tvári a pozeraj sa jej do očí.' },
  { id: 'w11', phase: 'warmup', text: 'Povedz jej tri veci, ktoré na nej miluješ.' },
  { id: 'w12', phase: 'warmup', text: 'Jemne jej prejdi končekmi prstov po chrbte.' },

  // MAIN EVENT
  { id: 'm1', phase: 'main', text: 'Pobozkaj ju na krk so zatvorenými očami.' },
  { id: 'm2', phase: 'main', text: 'Daj jej 10 pomalých bozkov na rôzne miesta.' },
  { id: 'm3', phase: 'main', text: 'Pobozkaj ju na pery bez použitia rúk.' },
  { id: 'm4', phase: 'main', text: 'Začni bozkom na čelo a pomaly pokračuj k perám.' },
  { id: 'm5', phase: 'main', text: 'Daj jej bozk, ktorý bude trvať 30 sekúnd.' },
  { id: 'm6', phase: 'main', text: 'Zašepkaj jej kompliment a potom ju pobozkaj.' },
  { id: 'm7', phase: 'main', text: 'Striedaj jemné a vášnivé bozky.' },
  { id: 'm8', phase: 'main', text: 'Jemne ju zahryzni do krku.' },
  { id: 'm9', phase: 'main', text: 'Zahryzni jej do spodnej pery a potom ju pobozkaj.' },
  { id: 'm10', phase: 'main', text: 'Prejdi jej jazykom po spodnej pere.' },
  { id: 'm11', phase: 'main', text: 'Nechaj ju vybrať miesto, kam ju pobozkáš.' },
  { id: 'm12', phase: 'main', text: 'Pobozkaj ju na kľúčnu kosť.' },
  { id: 'm13', phase: 'main', text: 'Masíruj jej ramená a šepkaj jej komplimenty.' },
  { id: 'm14', phase: 'main', text: 'Priblíž sa k jej perám a počkaj 5 sekúnd, kým ju pobozkáš.' },

  // COOLDOWN
  { id: 'c1', phase: 'cooldown', text: 'Pridrž si ju v objatí na jednu celú minútu.' },
  { id: 'c2', phase: 'cooldown', text: 'Jemne jej masíruj pokožku hlavy.' },
  { id: 'c3', phase: 'cooldown', text: 'Dopraj jej masáž dlaní.' },
  { id: 'c4', phase: 'cooldown', text: 'Povedz jej niečo, čo si jej ešte nikdy nepovedala.' },
  { id: 'c5', phase: 'cooldown', text: 'Prstom jej nakresli na chrbte tajný odkaz.' },
  { id: 'c6', phase: 'cooldown', text: 'Objímte sa a synchronizujte dych na 30 sekúnd.' },
  { id: 'c7', phase: 'cooldown', text: 'Pohlaď ju po vlasoch a pobozkaj na čelo.' },
  { id: 'c8', phase: 'cooldown', text: 'Povedz jej, aký je tvoj najobľúbenejší spoločný moment.' },
  { id: 'c9', phase: 'cooldown', text: 'Zabaľte sa do deky a len tak buďte spolu.' },
  { id: 'c10', phase: 'cooldown', text: 'Daj jej pomalý, nežný bozk na zatvorené oči.' },
];
