// Spiegazioni delle metriche: pulsante "?" + riquadro che si apre al clic/tocco.
// I testi usano i numeri reali del momento (passati come contesto da app.js).

export function createInfo(fmt) {
  const { eur, eurS, pct, nf0, esc, monthLabel } = fmt;
  const ctx = {};
  const mesiTxt = (n) => `${n} ${n === 1 ? 'mese' : 'mesi'}`;
  const annual = (x, n) => (n ? x * 12 / n : 0);
  const pochiMesi = (k) => (k.mesi < 12
    ? `Con ${mesiTxt(k.mesi)} di dati il valore è poco affidabile: la stagionalità pesa molto (estate piena, inverno quasi vuoto). Diventa significativo dopo 12 mesi.` : '');
  const senzaRata = (R, data) => {
    if (!R?.some((r) => r.servizio === 0)) return '';
    const d = data?.mutuo?.prima_rata; const q = d ? new Date(d).toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric' }) : '';
    return `Nei mesi prima della prima rata del mutuo${q ? ` (${q})` : ''} il cash flow risulta più alto del normale.`;
  };

  const INFO = {
    // ---------- Panoramica ----------
    cf: {
      t: 'Cash flow netto cumulato',
      cosa: 'Quanti soldi ti sono rimasti in tasca (o hai dovuto aggiungere) dall\'inizio della gestione, dopo aver pagato proprio tutto.',
      calc: ({ k }) => `Lordo ${eur(k.lordo)} − portali ${eur(k.comm)} − property manager ${eur(k.fee)} − cedolare ${eur(k.ced)} − costi ${eur(k.costi)} − rata mutuo ${eur(k.interessi + k.capitale + k.speseMutuo)} = <strong>${eurS(k.cfCum)}</strong>`,
      leggi: 'Positivo: la casa si paga da sola e avanza qualcosa. Negativo: stai integrando di tasca tua. Nella rata c\'è anche la quota capitale, che non è persa: riduce il debito e diventa patrimonio tuo.',
      nota: ({ R, data }) => senzaRata(R, data),
    },
    bkCassa: {
      t: 'Breakeven di cassa',
      cosa: 'Il momento in cui il cash flow cumulato avrà restituito tutto il capitale che hai messo di tasca tua.',
      calc: ({ k }) => `Capitale proprio da recuperare: ${eur(k.cap)} (anticipo sul prezzo + notaio + agenzia + spese bancarie). Recuperato finora: ${eurS(k.cfCum)} = <strong>${pct(k.recuperoCassa, 0)}</strong>.`,
      leggi: 'È la misura più prudente: ignora sia il mutuo che ripaghi sia la rivalutazione della casa. La data prevista usa lo scenario scelto nel Simulatore.',
      nota: ({ scenLabel, etaCassa }) => (etaCassa ? `Con lo scenario "${scenLabel}" lo raggiungi a ${monthLabel(etaCassa, true)}.` : `Con lo scenario "${scenLabel}" non si raggiunge entro 30 anni: il cash flow annuo è troppo basso o negativo.`),
    },
    bkPatr: {
      t: 'Breakeven patrimoniale',
      cosa: 'Il momento in cui, vendendo la casa, rientreresti di tutto ciò che hai speso. Risponde alla domanda: "se vendessi oggi, sarei in pari?"',
      calc: ({ k }) => `I costi "persi" con l'acquisto sono ${eur(k.trans)} (notaio, agenzia, spese bancarie). Li recuperi con cash flow (${eurS(k.cfCum)}) + mutuo già rimborsato (${eur(k.capRimb)})${k.rival ? ` + rivalutazione (${eurS(k.rival)})` : ''}: <strong>${pct(k.recuperoPatr, 0)}</strong>.`,
      leggi: 'Arriva prima del breakeven di cassa perché conta anche il debito che ripaghi ogni mese. Non considera le spese di una futura vendita (agenzia, eventuali tasse).',
      nota: ({ etaPatr, p }) => (etaPatr ? `Previsto a ${monthLabel(etaPatr, true)} con rivalutazione ${pct(p.rivalutazione)} annua (modificabile nel Simulatore).` : ''),
    },
    rendNetto: {
      t: 'Rendimento netto su prezzo',
      cosa: 'Quanto rende la casa in sé, come se l\'avessi comprata tutta in contanti, senza mutuo.',
      calc: ({ k, data }) => `Reddito netto ${eur(k.noiCum)} in ${mesiTxt(k.mesi)} → ${eur(annual(k.noiCum, k.mesi))} l'anno ÷ prezzo ${eur(data.immobile.prezzo)} = <strong>${pct(k.rendNetto)}</strong>. Il reddito netto è il lordo meno portali, property manager, cedolare e costi, prima della rata.`,
      leggi: 'Serve a confrontare l\'immobile con altri investimenti "senza leva", per esempio un titolo di Stato o un conto deposito.',
      nota: ({ k }) => pochiMesi(k),
    },
    coc: {
      t: 'Cash-on-cash',
      cosa: 'Il rendimento sui soldi che hai messo tu, dopo aver pagato anche la rata del mutuo. È la risposta a "quanto mi entra in tasca rispetto a quanto ho investito".',
      calc: ({ k }) => `Cash flow ${eurS(k.cfCum)} in ${mesiTxt(k.mesi)} → ${eurS(annual(k.cfCum, k.mesi))} l'anno ÷ capitale proprio ${eur(k.cap)} = <strong>${pct(k.cashOnCash)}</strong>.`,
      leggi: 'Può essere più alto del rendimento su prezzo (la banca ti presta a un tasso inferiore a quanto rende la casa) oppure più basso, anche negativo, se la rata pesa più del reddito.',
      nota: ({ k, R, data }) => [pochiMesi(k), senzaRata(R, data)].filter(Boolean).join(' '),
    },
    roi: {
      t: 'ROI totale',
      cosa: 'Il guadagno complessivo rispetto al capitale proprio: non solo i soldi incassati, ma anche il patrimonio che stai costruendo.',
      calc: ({ k }) => `(Cash flow ${eurS(k.cfCum)} + mutuo rimborsato ${eur(k.capRimb)}${k.rival ? ` + rivalutazione ${eurS(k.rival)}` : ''}) ÷ ${eur(k.cap)} = <strong>${pct(k.roiTot)}</strong> dall'inizio, ${pct(k.roiTotAnn)} su base annua.`,
      leggi: 'La rivalutazione entra nel calcolo solo se in alto scegli "Indice Idealista" o "Ultima stima"; con "Nominale" la casa resta a 215.000 €.',
    },
    lordo: {
      t: 'Lordo incassato',
      cosa: 'Tutto ciò che hanno pagato gli ospiti per i soggiorni. È esclusa la tassa di soggiorno, che va al Comune.',
      calc: ({ k }) => `${eur(k.lordo)} per ${nf0.format(k.notti)} notti. ADR (prezzo medio a notte) = ${k.notti ? eur(k.lordo / k.notti) : '—'}.`,
      leggi: 'Su questa cifra si calcolano la cedolare e, al netto dei portali, la fee del property manager.',
    },
    debito: {
      t: 'Debito residuo',
      cosa: 'Quanto devi ancora alla banca.',
      calc: ({ k, data, sm }) => { const s = sm || { debito: k.debito, capRimb: k.capRimb }; return `Mutuo iniziale ${eur(data.mutuo.importo)} − capitale già rimborsato ${eur(s.capRimb)} = <strong>${eur(s.debito)}</strong>.`; },
      leggi: 'Ogni rata ha due parti: interessi (costo) e quota capitale (riduce il debito). All\'inizio la quota capitale è piccola, circa 258 € su 782 €, poi cresce ogni mese.',
      nota: ({ sm, fine }) => (sm?.n ? `Aggiornato alla rata n. ${sm.n}: la prendo dalle rate che segni come pagate in Registro → Rate del mutuo, oppure dall'ultimo mese chiuso se è più avanti. Patrimonio netto, LTV, ROI e breakeven restano calcolati fino a ${monthLabel(fine, true)}, l'ultimo mese con il resoconto del PM.` : 'Nessuna rata ancora pagata. Quando la banca addebita la prima, segnala la rata in Registro → Rate del mutuo.'),
    },
    equity: {
      t: 'Patrimonio netto immobiliare',
      cosa: 'La parte della casa che è davvero tua: quello che ti resterebbe vendendola al valore indicato e chiudendo il mutuo.',
      calc: ({ k }) => `Valore ${eur(k.valore)} − debito ${eur(k.debito)} = <strong>${eur(k.equity)}</strong>. LTV (quota finanziata dalla banca) = ${pct(k.ltv, 0)}.`,
      leggi: 'È il valore da inserire su Getquin. Cresce quando ripaghi il mutuo e quando la casa si rivaluta.',
    },
    cedolare: {
      t: 'Cedolare da accantonare',
      cosa: 'La cedolare secca (21%) sugli affitti brevi maturata finora e non ancora versata o trattenuta. Conviene tenerla da parte: si paga con acconti (giugno e novembre) e saldo.',
      calc: ({ k, data }) => `${pct(data.fiscale.cedolare, 0)} × lordo = ${eur(k.ced)} maturata − ritenute già trattenute ${eur(k.ritenute)} = <strong>${eur(k.tasseDaAccantonare)}</strong>.`,
      leggi: 'Se i portali o il property manager trattengono il 21% alla fonte, inserisci la ritenuta nel mese dell\'incasso; gli F24 pagati vanno registrati come spesa "Cedolare secca versata". Base imponibile e modalità vanno confermate con il commercialista.',
    },
    costi: {
      t: 'Costi operativi',
      cosa: 'Le spese per tenere aperta la casa: luce, acqua, internet, polizza, TARI, IMU, manutenzione. Le pulizie e la piccola manutenzione sono già incluse nella fee del property manager.',
      calc: ({ k }) => `Totale ${eur(k.costi)}${k.costiStimati ? `, di cui ${eur(k.costiStimati)} stimati` : ''}.`,
      leggi: 'Dove c\'è una bolletta reale la dashboard usa quella; altrimenti usa la quota mensile del budget (Impostazioni → Budget). Togli la spunta "Includi costi stimati" per vedere solo le spese effettive.',
    },
    occupazione: {
      t: 'Occupazione',
      cosa: 'La percentuale di notti vendute sul totale dei giorni del periodo.',
      calc: ({ k, giorni }) => `${nf0.format(k.notti)} notti ÷ ${giorni} giorni = <strong>${pct(k.notti / giorni, 0)}</strong>.`,
      leggi: 'Storico della casa: 68% nel 2024, 52% nel 2025. Il dato mensile oscilla molto con la stagione.',
    },
    mutuoPct: {
      t: 'Mutuo rimborsato',
      cosa: 'La percentuale del mutuo che hai già restituito alla banca.',
      calc: ({ k, data, sm }) => `Capitale rimborsato ÷ mutuo iniziale = <strong>${pct((sm || k).capRimb / data.mutuo.importo)}</strong>.`,
      leggi: 'Cresce lentamente all\'inizio e più velocemente negli ultimi anni (ammortamento alla francese).',
    },
    ltv: {
      t: 'Loan to value (LTV)',
      cosa: 'Quanta parte della casa è ancora finanziata dalla banca.',
      calc: ({ k }) => `Debito residuo ÷ valore immobile = <strong>${pct(k.ltv, 0)}</strong>.`,
      leggi: 'Più è basso, più la casa è tua. All\'acquisto era 79% (170.000 su 215.000).',
    },
    tassePct: {
      t: 'Tasse sul lordo',
      cosa: 'Il peso della cedolare secca sugli incassi.',
      calc: ({ k }) => `Cedolare maturata ÷ lordo = <strong>${pct(k.lordo ? k.ced / k.lordo : 0)}</strong>.`,
      leggi: 'Con la cedolare calcolata sul lordo è sempre il 21%; scende se imposti la base "netto commissioni portali".',
    },
    costiPct: {
      t: 'Costi sul lordo',
      cosa: 'Quanto pesano le spese fisse della casa sugli incassi.',
      calc: ({ k }) => `Costi operativi ÷ lordo = <strong>${pct(k.lordo ? k.costi / k.lordo : 0)}</strong>.`,
      leggi: 'Nei mesi di bassa stagione sale molto, perché i costi restano mentre gli incassi calano.',
    },
    copertura: {
      t: 'Copertura della rata',
      cosa: 'Una previsione: dice se le prenotazioni che hai inserito bastano a coprire la rata del mutuo, mese per mese, o quanto dovresti mettere tu. Non cambia nessuna metrica della dashboard.',
      calc: () => 'Per ogni mese: lordo prenotato − commissione del canale − fee del PM = quello che ti arriva. Lo confronto con la rata che esce il mese dopo (il PM paga dopo la fine del mese). Il netto che avanza in un mese (a partire da ottobre) resta nel "bacino" e può coprire le rate dei mesi successivi; se non basta, la differenza è quella che metti tu. Opzioni: includere i costi fissi, accantonare la cedolare, aggiungere l\'IVA sulla fee del PM.',
      leggi: 'Barra piena = rata coperta. "Mancano X €" è il netto che serve ancora; accanto trovi il lordo equivalente e le notti al prezzo medio già prenotato nel mese (o al prezzo del benchmark se non ci sono prenotazioni). È una stima: i prezzi possono cambiare, le prenotazioni annullarsi, e le prenotazioni dei mesi lontani sono sempre poche.',
    },
    prenotazioni: {
      t: 'Prenotazioni',
      cosa: 'Inserisci a mano le prenotazioni che vedi nel gestionale del PM. Servono solo a prevedere se coprono la rata del mutuo: non entrano in nessuna metrica.',
      sezioni: [
        { h: 'Cosa inserire', html: 'Il <strong>«Price»</strong> della camera come lo vedi in Kross, <strong>senza city tax</strong> (non è un ricavo). Per Booking coincide con il lordo del PM. Per <strong>Airbnb</strong> Kross mostra la camera senza la commissione Airbnb, addebitata a parte: la dashboard la aggiunge (prezzo + commissione = lordo del PM) e poi toglie fee del PM e commissione per stimare quanto resta a te e confrontarlo con la rata.' },
        { h: 'A che mese appartiene', html: 'Ogni prenotazione conta per il mese di <strong>check-out</strong>, come nel resoconto del PM. Quando importi il resoconto di quel mese, i numeri veri sostituiscono quelli inseriti qui (il mese mostra il badge «nel resoconto»).' },
        { h: 'Totali del mese', html: 'Nella riga di ogni mese trovi lordo e netto stimato per te (ᶜ). Le prenotazioni cancellate restano in elenco ma non entrano nei totali.' },
      ],
    },
    spese: {
      t: 'Spese e bollette',
      cosa: 'Ogni importo viene ripartito sui mesi di competenza. Per ogni categoria la dashboard usa l\'importo reale nei mesi coperti da una bolletta; negli altri mesi usa la quota mensile del budget (modificabile in Impostazioni), marcata come stima.',
      sezioni: [
        { h: 'Esempi', html: 'Bolletta Edison di 180 € per nov–dic → competenza 2026-11 → 2026-12. TARI annuale → competenza gen–dic. Un <strong>rimborso anticipato</strong> riduce il debito e ricalcola la rata. Una <strong>cedolare versata (F24)</strong> abbassa le tasse da accantonare.' },
        { h: 'Stato', html: '<em>Da pagare</em> = bolletta ricevuta con scadenza (es. TARI «entro il…»). <em>Programmata</em> = addebito già fissato (es. RID) con la data prevista. <em>Pagata</em> = uscita effettiva. Lo stato non cambia i conti: una bolletta ricevuta è già un costo di competenza.' },
        { h: 'Commissioni', html: 'Se per pagare ti hanno addebitato commissioni (es. sulla TARI), inseriscile nel campo facoltativo: l\'<em>importo</em> inserito è la bolletta e la spesa salvata è il <strong>totale addebitato</strong>, così torna con l\'estratto conto. Il costo conteggiato è il totale; per cedolare e rimborso anticipato le commissioni restano fuori da imposta e capitale.' },
        { h: 'Promemoria', html: 'Per le spese <em>Da pagare</em> GitHub ti avvisa 7 giorni prima, il giorno prima e il giorno dopo la scadenza, se risultano ancora aperte. Le <em>Programmate</em> non generano avvisi perché l\'addebito è automatico. L\'avviso si chiude quando segni la spesa come pagata.' },
        { h: 'Ripeti', html: 'Per IMU, TARI e simili scegli <strong>Ogni 6 mesi</strong> o <strong>Ogni anno</strong>: quando la segni pagata viene creata la scadenza successiva con lo stesso importo. Controlla importo, data e descrizione. Per interrompere la serie scegli «Non si ripete».' },
        { h: 'Totali del mese', html: 'Ogni mese raggruppa le spese in base alla loro data (pagamento, scadenza o addebito) e ne mostra la somma: è l\'uscita di cassa del mese, non la competenza.' },
      ],
    },
    rate: {
      t: 'Rate del mutuo',
      cosa: 'Il piano di ammortamento rata per rata e le rate che hai già pagato. Il piano è calcolato da importo, TAN e durata; qui confermi ogni rata quando la banca la addebita.',
      sezioni: [
        { h: 'Come registrare una rata', html: 'Sulla riga della rata premi <strong>«Segna pagata»</strong>: data e importo sono già quelli del piano, correggili se l\'addebito è diverso. Il pulsante compare nei giorni dell\'addebito; una rata passata e non registrata è <em>Da confermare</em>.' },
        { h: 'Cosa cambia', html: 'Le card <strong>Debito residuo</strong> e <strong>Mutuo rimborsato</strong> in Panoramica si aggiornano all\'ultima rata pagata, senza aspettare il resoconto del PM. Cash flow, ROI, patrimonio netto e breakeven continuano a contare fino all\'ultimo mese chiuso, perché dipendono anche dagli incassi di quel mese.' },
        { h: 'Importo diverso dal piano', html: 'Se l\'importo addebitato è diverso lo vedi con un asterisco (ᵃ) sulla riga, ma i conti restano quelli del piano. Per correggerli aggiorna rata, spese di incasso o preammortamento in Impostazioni.' },
        { h: 'Rimborso anticipato', html: 'Si inserisce in <em>Spese e bollette</em> con categoria «Rimborso anticipato mutuo»: il piano si ricalcola e le rate qui sotto cambiano.' },
      ],
    },
    bench: {
      t: 'Rispetto al benchmark',
      cosa: 'Confronta i mesi della tua gestione con gli stessi mesi degli anni precedenti (gestione del venditore), per capire se la casa rende più o meno di prima. Il benchmark non è un obiettivo: è un termine di paragone.',
      calc: ({ bench }) => {
        const t = bench?.totale; if (!t) return '';
        const n1 = (x) => new Intl.NumberFormat('it-IT', { maximumFractionDigits: 1 }).format(x);
        const d = (x) => (x == null ? '—' : `${x > 0 ? '+' : x < 0 ? '−' : ''}${pct(Math.abs(x), 0)}`);
        return `Notti ${n1(t.own.notti)} contro ${n1(t.bench.notti)} (${d(t.d.notti)}). Prezzo medio ${eur(t.own.adr)} contro ${eur(t.bench.adr)} (${d(t.d.adr)}). Lordo ${eur(t.own.lordo)} contro ${eur(t.bench.lordo)}: <strong>${d(t.d.lordo)}, ${t.verdetto}</strong>. Il benchmark è la media degli stessi mesi del ${t.anni.join(' e ')}.`;
      },
      leggi: 'L\'esito guarda il lordo: oltre +5% sopra, sotto −5% sotto, in mezzo in linea. Il lordo è notti × prezzo medio, quindi puoi essere sopra con meno notti se vendi a prezzi più alti, e viceversa. Il lordo 2024–2025 è stimato (di quegli anni si ha solo il totale annuo), e le notti del resoconto sono contate per mese di partenza mentre quelle del benchmark per data: può esserci 1–2 notti di scarto.',
      nota: ({ bench }) => (bench?.nMesi < 3 ? `Con ${bench.nMesi} ${bench.nMesi === 1 ? 'mese' : 'mesi'} il confronto è solo un\'indicazione: un singolo mese oscilla molto. Diventa solido con 12 mesi di gestione, quando si può confrontare l\'anno intero.` : ''),
    },
    split: {
      t: 'Dove va ogni euro incassato',
      cosa: 'Come si divide il lordo pagato dagli ospiti tra chi lo riceve: portali, property manager, Stato, fornitori, banca e, alla fine, tu.',
      calc: () => 'Ogni barra è una voce di spesa in euro e in percentuale del lordo. L\'ultima riga, il cash flow netto, è quello che resta. Sotto portali e property manager trovi le tariffe vere, non la media.',
      leggi: 'La quota capitale del mutuo è separata dagli interessi perché non è un costo: è risparmio forzato che aumenta il tuo patrimonio. Ogni portale trattiene la sua percentuale (diversa da Booking ad Airbnb) e il property manager prende la sua sul netto di ogni soggiorno: sul lordo il peso complessivo cambia quindi con il mix dei canali.',
    },
    posizione: {
      t: 'Posizione netta nel tempo',
      cosa: 'Il tuo "saldo complessivo" dell\'operazione mese per mese: linea continua per i dati reali, tratteggiata per la proiezione.',
      calc: ({ k }) => `(Valore − debito) + cash flow cumulato − capitale proprio. Oggi: ${eur(k.valore)} − ${eur(k.debito)} ${eurS(k.cfCum)} − ${eur(k.cap)} = <strong>${eurS(k.posizione)}</strong>.`,
      leggi: 'Parte in negativo per i costi d\'acquisto. Quando la linea blu supera lo zero hai raggiunto il breakeven patrimoniale. La linea arancione è il cash flow cumulato.',
    },
    // ---------- Simulatore ----------
    simCf: {
      t: 'Cash flow medio mensile (12 mesi di rata)',
      cosa: 'Quanto ti entra (o devi aggiungere) in media ogni mese in un anno intero di rate, con i parametri impostati a sinistra.',
      calc: ({ cfY1 }) => `Cash flow dei primi 12 mesi con la rata ${eurS(cfY1)} ÷ 12 = <strong>${eurS(cfY1 / 12)}</strong> al mese. Include il preammortamento una tantum della prima rata.`,
      leggi: 'Il primo anno solare ha meno rate (la prima è a dicembre 2026) e sembrerebbe migliore di quanto sarà a regime: per questo si conta un anno intero di rate. La media nasconde la stagionalità: in estate il cash flow è positivo, in inverno negativo.',
    },
    simRend: {
      t: 'Rendimento netto su prezzo (simulato)',
      cosa: 'Il rendimento della casa senza mutuo nel primo anno simulato. Sotto trovi il cash-on-cash, cioè il rendimento sui tuoi soldi dopo la rata.',
      calc: ({ noiY1, cfY1, cap, data }) => `Reddito netto ${eur(noiY1)} ÷ ${eur(data.immobile.prezzo)} = <strong>${pct(noiY1 / data.immobile.prezzo)}</strong>. Cash-on-cash: ${eurS(cfY1)} ÷ ${eur(cap)} = ${pct(cfY1 / cap)}.`,
      leggi: 'Prova a cambiare notti, prezzo medio o fee del PM per vedere quanto si muove.',
    },
    simBc: {
      t: 'Breakeven di cassa (simulato)',
      cosa: 'Quando il cash flow cumulato avrà restituito tutto il capitale proprio, con questi parametri.',
      calc: ({ cap }) => `Obiettivo: recuperare ${eur(cap)} solo con gli incassi netti.`,
      leggi: '"Oltre 30 anni" significa che con questi parametri gli affitti da soli non ripagano l\'investimento: serve più fatturato o costi più bassi.',
    },
    simBp: {
      t: 'Breakeven patrimoniale (simulato)',
      cosa: 'Quando, vendendo la casa al valore simulato, rientreresti di tutto, inclusi notaio, agenzia e spese bancarie.',
      calc: ({ p }) => `Conta cash flow + mutuo ripagato + rivalutazione (${pct(p.rivalutazione)} annua impostata).`,
      leggi: 'Prova ad alzare la rivalutazione: Idealista indica +2,1% nell\'ultimo anno e 3,7% medio dal 2012 per Ortigia.',
    },
    simBe: {
      t: 'Lordo annuo per avere cash flow zero',
      cosa: 'Il fatturato minimo annuo con cui la casa si paga da sola, senza che tu debba aggiungere soldi.',
      calc: ({ Lbe, p, servizio }) => `Deve coprire costi fissi ${eur(p.costiAnnui)} + rate ${eur(servizio)}, dopo aver tolto portali (media ${nf0.format(p.commPct)}% in base al mix dei canali), property manager (${nf0.format(p.feePct)}%) e cedolare (${nf0.format(p.cedPct)}%): <strong>${eur(Lbe)}</strong>, circa ${nf0.format(Lbe / p.adr)} notti a ${eur(p.adr)}.`,
      leggi: 'È il numero da tenere a mente con il property manager: sopra questa soglia la casa genera cassa, sotto la stai finanziando tu.',
    },
  };

  // ---------- Riquadro ----------
  const pop = document.createElement('div');
  pop.id = 'info-pop'; pop.setAttribute('role', 'dialog'); pop.setAttribute('aria-modal', 'false'); pop.hidden = true;
  document.body.appendChild(pop);
  let openBtn = null;

  function close() {
    if (!openBtn) return;
    pop.hidden = true; openBtn.setAttribute('aria-expanded', 'false');
    const b = openBtn; openBtn = null; return b;
  }
  function open(btn) {
    const key = btn.dataset.info; const def = INFO[key]; if (!def) return;
    const c = ctx[btn.dataset.ctx || 'panoramica'] || {};
    const val = (x) => (typeof x === 'function' ? x(c) : x);
    let calc = ''; let nota = '';
    try { calc = val(def.calc) || ''; nota = val(def.nota) || ''; } catch { /* contesto non pronto */ }
    pop.innerHTML = `<div class="ip-head"><h4 id="ip-title">${esc(def.t)}</h4><button type="button" class="ip-close" aria-label="Chiudi">×</button></div>
      <p>${esc(def.cosa)}</p>
      ${calc ? `<div class="ip-sec"><span>Come si calcola, con i tuoi numeri</span><p>${calc}</p></div>` : ''}
      ${def.leggi ? `<div class="ip-sec"><span>Come leggerlo</span><p>${esc(val(def.leggi))}</p></div>` : ''}
      ${(def.sezioni || []).map((s) => `<div class="ip-sec"><span>${esc(s.h)}</span><p>${s.html}</p></div>`).join('')}
      ${nota ? `<p class="ip-note">${esc(nota)}</p>` : ''}`;
    pop.setAttribute('aria-labelledby', 'ip-title');
    // dentro una modale il riquadro deve stare nella modale stessa, altrimenti resta nascosto sotto di essa
    const host = btn.closest('dialog') || document.body; if (pop.parentNode !== host) host.appendChild(pop);
    pop.hidden = false; openBtn = btn; btn.setAttribute('aria-expanded', 'true');
    place(btn);
    pop.querySelector('.ip-close').focus({ preventScroll: true });
  }
  function place(btn) {
    if (matchMedia('(max-width: 640px)').matches) { pop.classList.add('sheet'); pop.style.cssText = ''; return; }
    pop.classList.remove('sheet');
    const r = btn.getBoundingClientRect(); const w = Math.min(pop.offsetWidth || 420, innerWidth - 24);
    const left = Math.min(Math.max(12, r.right - w), innerWidth - w - 12);
    // apre sotto o sopra il pulsante, dal lato con più spazio, senza uscire dallo schermo
    pop.style.maxHeight = ''; pop.style.left = `${left}px`;
    const h = pop.scrollHeight;
    const below = innerHeight - r.bottom - 20; const above = r.top - 20;
    if (h <= below || below >= above) {
      pop.style.top = `${r.bottom + 8}px`; pop.style.maxHeight = `${Math.max(160, below)}px`;
    } else {
      const hh = Math.min(h, above);
      pop.style.top = `${r.top - 8 - hh}px`; pop.style.maxHeight = `${hh}px`;
    }
  }

  document.addEventListener('click', (e) => {
    const btn = e.target.closest('button.info[data-info]');
    if (btn) { e.preventDefault(); e.stopPropagation(); const was = openBtn === btn; close(); if (!was) open(btn); return; }
    if (e.target.closest('.ip-close')) { const b = close(); b?.focus(); return; }
    if (openBtn && !pop.contains(e.target)) close();
  });
  let chiusoAt = 0;
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && openBtn) { e.preventDefault(); chiusoAt = Date.now(); const b = close(); b?.focus(); } });
  addEventListener('resize', () => { if (openBtn) place(openBtn); });
  addEventListener('scroll', () => { if (openBtn && !pop.classList.contains('sheet')) close(); }, { passive: true });

  return {
    btn: (key, label, ctxName = 'panoramica') => `<button type="button" class="info" data-info="${key}" data-ctx="${ctxName}" aria-label="Spiegazione: ${esc(label)}" aria-expanded="false" aria-controls="info-pop">?</button>`,
    setCtx: (name, c) => { ctx[name] = c; },
    close,
    /** true se un Esc ha appena chiuso il riquadro: la modale sotto non deve chiudersi con lo stesso tasto */
    chiusoOra: () => Date.now() - chiusoAt < 150,
  };
}
