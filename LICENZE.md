# Fonti e licenze dell'Atlante del Vino
Ogni fonte nuova si aggiunge qui. «Uso commerciale»: `sì`, `no` o `da chiedere` (vedi `~/Documents/Metodo Atlanti/FASE-FINALE.md`);
`prove/prova_licenze.py` blocca se manca. Tabella completata il 23/12/2026: oggi l'atlante è gratuito e senza pubblicità,
le fonti «no» e «da chiedere» vanno risolte solo prima di un uso commerciale. Non è un parere legale.

## Programmi, caratteri e disegni

| Che cosa | Fonte | Licenza | Uso commerciale |
|---|---|---|---|
| Mappa | MapLibre GL JS (`lib/maplibre-gl.*`) | BSD 3-Clause, `lib/LICENZA-maplibre.txt` | sì |
| Lettere indiane, birmane e khmer sulla mappa | maplibre-gl-complex-text (© Oliver Wipfli), dentro `lib/scritture.js` | MIT, `lib/LICENZA-complex-text.txt` | sì |
| Lettere arabe ed ebraiche sulla mappa | mapbox-gl-rtl-text (© 2017 Mapbox), dentro `lib/scritture.js` | licenza di tipo BSD, `lib/LICENZA-rtl-text.txt` | sì |
| Gruppi di lettere composti (`lib/glifi/*.pbf`) | Noto Sans, da wipfli/pgf-glyph-ranges | SIL OFL 1.1, `lib/glifi/LICENZA-Noto.txt` | sì |
| Carattere dei titoli e dei menu | Playfair Display (Claus Eggers Sørensen) | SIL OFL 1.1, `lib/caratteri/LICENZA-PlayfairDisplay.txt` | sì |
| Disegni, ornamenti, icona, musica | originali, fatti per l'Atlante (`disegni.js`, `ornamenti/`, `musica.js`) | del progetto | sì |

## Mappa (servizi letti dal vivo)

| Che cosa | Fonte | Licenza | Uso commerciale |
|---|---|---|---|
| Cartina, nomi e confini di oggi | OpenStreetMap tramite OpenFreeMap (tiles.openfreemap.org) | ODbL; citare OpenStreetMap sulla mappa; il servizio gratuito va ricontrollato per molto traffico | sì |
| Satellite (vista lontana) | Sentinel-2 cloudless 2016 di EOX (tiles.maps.eox.at, strato `s2cloudless_3857`) | CC BY 4.0 per l'annata 2016 (le annate successive sono non commerciali): citare sulla mappa | sì |
| Satellite (vista ravvicinata) | Esri World Imagery (server.arcgisonline.com; Esri, Maxar, Earthstar Geographics) | condizioni d'uso Esri: l'uso in un prodotto venduto richiede un account o una licenza ArcGIS | da chiedere |
| Rilievi | Terrain Tiles di Mapzen su AWS (Open Data) | dati aperti con attribuzioni diverse (SRTM, GMTED, ETOPO… pubblico dominio o licenze aperte) | sì |

## Dati delle cantine e dei vitigni

| Che cosa | Fonte | Licenza | Uso commerciale |
|---|---|---|---|
| Cantine del mondo: nome, punto, recapiti, orari | OpenStreetMap (Overpass), `strumenti/scarica_osm.py` | ODbL: citare OpenStreetMap; i dati derivati restano ODbL | sì |
| Cantine storiche, case, vigneti, regioni, vitigni, foto collegate | Wikidata, `strumenti/scarica_wikidata.py` | CC0 | sì |
| Riassunti e testi di partenza delle schede | Wikipedia nelle varie lingue | CC BY-SA 4.0: testi riscritti e citati con il link; restano liberi anche se l'atlante si vende | sì |
| Foto nelle schede | Wikimedia Commons e foto delle voci di Wikipedia | licenza di ogni singola foto (spesso CC BY-SA, a volte CC BY o pubblico dominio): da leggere foto per foto | da chiedere |
| Foto di bottiglie ed etichette (dove non c'è altra foto) | Open Food Facts (archivio dei prodotti, categoria «wines») | foto CC BY-SA 3.0 dei volontari di Open Food Facts, dati ODbL: citare «Open Food Facts» con il link al prodotto, come fa la didascalia. La licenza della foto permette anche l'uso commerciale, ma l'etichetta fotografata è un disegno e un marchio della cantina: prima di vendere va chiesto | da chiedere |
| Posizioni mancanti, comuni delle cantine | Nominatim di OpenStreetMap (nominatim.openstreetmap.org) | dati ODbL; regole d'uso del servizio: una richiesta al secondo, niente uso massiccio | sì |
| Ricerca di città e paesi nella casella (dalla 121: solo con Invio o toccando la riga, mai mentre si scrive) | Nominatim di OpenStreetMap | dati ODbL; [regole d'uso](https://operations.osmfoundation.org/policies/nominatim/): citare OpenStreetMap, niente ricerca automatica mentre si scrive, al massimo 1 richiesta al secondo, niente dati personali; il servizio può essere tolto o bloccato senza preavviso | sì |
| Codici postali e comuni (Italia, Germania, Austria, Spagna, Belgio) | GeoNames, elenchi postali | CC BY 4.0 | sì |
| Genitori, incroci, colore e sinonimi dei vitigni | VIVC, Vitis International Variety Catalogue (Julius Kühn-Institut, vivc.de) | catalogo pubblico a scopo di ricerca; condizioni per il riuso dei dati non scritte chiaramente | da chiedere |
| Schede dei vitigni (seconda fonte) | Pl@ntGrape (IFV, INRAE, Institut Agro), Quattrocalici, Italian Vitis Database, Italian Wine Central, Cornell, UC Davis FPS | testi protetti: l'atlante ne riprende solo fatti, riscritti, con il link | da chiedere |
| Denominazioni d'Europa (confini, vitigni ammessi, rese) | Candiago e altri, Scientific Data 9, 394 (2022), figshare doi 10.6084/m9.figshare.c.5877659 | CC0 | sì |
| Zone del vino degli Stati Uniti (AVA) | UC Davis Library, progetto AVA su GitHub | CC0 | sì |
| Numeri dei paesi (superfici, produzione, consumo) | OIV, Organizzazione internazionale della vigna e del vino (statistiche pubbliche) | dati citati con la fonte; condizioni di riuso non chiare | da chiedere |
| Storie delle cantine | siti ufficiali delle cantine (pagine «storia», «chi siamo») | testi protetti: l'atlante ne riprende solo fatti (anni, persone, ettari), riscritti con parole sue, con il link alla pagina | sì |
| Storia del vino, leggende, schede, traduzioni | scritte con l'intelligenza artificiale per l'Atlante, con le fonti accanto | del progetto; i collegamenti alle fonti sono solo collegamenti | sì |
| Fiere ed eventi del vino (dal 27/12/2026) | fatti (nome, luogo, mese abituale, anno) letti sui siti ufficiali degli eventi, di enti e di testate; testi scritti con l'intelligenza artificiale con parole nostre; punto sulla mappa da OpenStreetMap (Nominatim) | i fatti non hanno diritto d'autore, nessun testo copiato, collegamenti alle fonti; OpenStreetMap ODbL | sì |
| Collegamenti «Fuori dall'Atlante» | Wine-Searcher, Vivino, Google Maps, Apple Maps, siti delle cantine | solo collegamenti, nessun contenuto copiato | sì |
| «Tutto su questo posto»: guida di viaggio (`posto.js`, letta al momento) | Wikivoyage | CC BY-SA 4.0: link alla pagina della guida (c'è sempre) | sì |
| «Tutto su questo posto»: sito ufficiale e accessibilità (`posto.js`) | Wikidata (P856, P2846) | CC0 | sì |
| «Tutto su questo posto»: previsioni del tempo (`posto.js`, lette al momento) | Open-Meteo | dati CC BY 4.0, citare Open-Meteo (link sotto le previsioni); **servizio gratuito solo per uso non commerciale**: prima di vendere l'Atlante togliere `meteo` da `PARTI_POSTO` in `app.js` o prendere il piano a pagamento | no |
| «Tutto su questo posto»: foto a livello strada, webcam (`posto.js`); «Correggi alla fonte» e «Scopri di più su» (`collegamenti.js`); mezzi pubblici in «Portami lì» | Mapillary, Panoramax, Windy, Wikidata, OpenStreetMap, Google Maps, Mappe Apple, Waze | solo collegamenti, nessun contenuto ripreso | sì |
| «Nei dintorni, dagli altri atlanti» (`ponte.js`, `dati/ponte.json`) | dati degli altri atlanti della serie | dati propri della serie | sì |
