import type { KleinStylePreset } from "../model";

const fidelity = "Migliora l'immagine originale mantenendo riconoscibili soggetto, identità, posa, inquadratura, proporzioni e contenuto. Intervento fotografico professionale, dettagli naturali, nessun elemento inventato e nessun testo aggiunto. ";
const preset = (id:string,label:string,detail:string):KleinStylePreset=>({id,label,prompt:fidelity+detail});

export const ENHANCE_IMAGE_PRESETS:readonly KleinStylePreset[]=[
  preset("enhance-auto","Miglioramento bilanciato","Ottimizza esposizione, contrasto locale, bilanciamento del bianco, colore e nitidezza con mano leggera, senza effetto HDR o pelle artificiale."),
  preset("enhance-denoise","Riduzione rumore","Riduci rumore digitale e cromatico, banding e grana indesiderata preservando bordi, capelli, trama dei tessuti e dettagli fini. Mantieni una texture fotografica naturale."),
  preset("enhance-detail","Dettagli e nitidezza","Recupera microcontrasto e dettaglio percepito con sharpening selettivo e aloni assenti. Mantieni grana e texture realistiche, senza inventare particolari."),
  preset("enhance-deblur","Recupero leggero del mosso","Migliora la leggibilità di una lieve sfocatura e del micromosso, preservando forme e bordi reali. Non ricostruire dettagli non presenti."),
  preset("enhance-exposure","Esposizione e gamma dinamica","Correggi esposizione, ombre chiuse e alte luci, conserva dettaglio nelle zone chiare e scure e applica una curva tonale naturale."),
  preset("enhance-color","Colore naturale","Correggi dominanti e bilanciamento del bianco, restituisci colori fedeli e saturazione controllata senza spostare le tinte degli oggetti."),
  preset("enhance-portrait","Ritratto naturale","Rifinisci luce e tonalità della pelle in modo realistico, conserva pori, lineamenti, età apparente ed espressione. Ritocco discreto, niente effetto plastica."),
  preset("enhance-beauty","Beauty editoriale","Illuminazione beauty da studio, incarnato uniforme ma testurizzato, occhi nitidi, riflessi controllati e ritocco di alta gamma sobrio; identità e tratti restano invariati."),
  preset("enhance-glamour","Glamour cinematografico","Ritratto glamour elegante e non esplicito, luce morbida scolpita, riflessi caldi, ombre vellutate e finitura da copertina; mantieni abiti e copertura originali."),
  preset("enhance-fashion","Fashion editoriale","Fotografia fashion di alta moda per rivista, illuminazione professionale, styling sofisticato, palette curata e posa invariata. Mantieni l'abbigliamento originale e un risultato non esplicito."),
  preset("enhance-sensual-editorial","Ritratto sensuale editoriale","Ritratto adulto sensuale ma non esplicito, atmosfera intima, luce cinematografica morbida e composizione elegante. Mantieni la copertura, i vestiti e la posa originali; nessuna nudità."),
  preset("enhance-masterpiece","Masterpiece fotografico","Finitura da fotografia d'autore e rivista: luce raffinata, gerarchia visiva chiara, gamma tonale ricca, colore armonico e dettaglio pulito, senza cambiare soggetto o scena."),
  preset("enhance-landscape","Paesaggio e natura","Recupera dettaglio naturale, profondità atmosferica, nuvole e texture senza aloni HDR; bilancia cielo e terreno mantenendo condizioni e contenuto originali."),
  preset("enhance-night","Notturna e low light","Riduci rumore e dominanti da luce artificiale, apri selettivamente le ombre e conserva l'atmosfera notturna, le luci puntiformi e il contrasto della scena."),
  preset("enhance-product","Prodotto e still life","Illuminazione pulita da studio, colore accurato, bordi leggibili, riflessi controllati e sfondo ordinato. Conserva forma, marchi e dettagli esistenti senza aggiungere scritte."),
  preset("enhance-architecture","Architettura e interni","Migliora dettaglio e bilanciamento della luce, conserva linee, prospettiva, materiali e colori. Riduci dominanti e distorsioni senza alterare la struttura."),
  preset("enhance-vintage","Restauro fotografico","Restaura delicatamente foto sbiadite, attenua polvere, graffi e macchie, recupera contrasto e dettaglio rispettando grana, epoca e caratteristiche del soggetto."),
  preset("enhance-film","Color grading analogico","Applica una resa da pellicola raffinata, alte luci morbide, ombre cromatiche, grana fine e palette coerente, mantenendo leggibili dettagli e incarnati."),
  preset("enhance-monochrome","Bianco e nero fine art","Converti in bianco e nero fotografico con luminanza ben separata, neri profondi, alte luci dettagliate e grana fine; preserva i particolari della scena."),
  preset("enhance-background","Pulizia dello sfondo","Semplifica visivamente le distrazioni secondarie e uniforma lo sfondo con ritocco fotografico credibile, senza rimuovere o aggiungere elementi importanti e senza cambiare il soggetto."),
];
