# Eenduidige openbare presentatie — 28 november 2026

De eigenaar vraagt de uitingen, duidelijkheid en vormgeving overal gelijk te trekken. De wijziging is eerst op staging getest en beoordeeld. Daarna heeft de eigenaar expliciet “live” geantwoord voor deze versie. De onderstaande productiecontrole bevestigt de uitrol; geen database-, provider- of mailwijziging.

Herstelkopie: website_2026-11-28_15-16-10. Branch: feature/public-consistency-20261128. Productiebaseline: e73a84f. Bestaande opleverdocumentatie uit a82f293 blijft behouden.

## Vastgestelde verschillen en uitgevoerde correcties

| Onderdeel | Vastgesteld | Uitgevoerd |
| --- | --- | --- |
| Paginakoppen | Stories gebruikt een andere schaal en witruimte dan de gewone overzichtspagina’s. | Eén gedeelde schaal, regelhoogte, titelafstand en intro-opmaak voor openbare overzichten en informatiepagina’s. |
| Uitlijning | Tips en weetjes centreren de gehele intro op48rem; andere pagina’s beginnen aan de gewone paginamarge. | Alle intro’s gebruiken de bestaande1200px-container,32px zijruimte op desktop en20px op mobiel. Tekst houdt een begrensde leesbreedte. |
| Travel tools | Losse smalle container met grote lege ruimte bovenaan, zonder de herkenbare paginakop. | Zelfde introductie als andere pagina’s; aansluitende inhoud, rustigere kaarten en duidelijkere titel Story notifications. |
| Naamgeving | Hoofdnavigatie zegt Stories & notes, footer Stories & Field Notes. De kleine paginalabels herhalen vaak alleen de merknaam. | Stories & Field Notes op beide plekken; herkenbare paginalabels zoals About Dainyel, Travel Atlas, Travel Q&A, Travel films en My travel kit. |
| Terugnavigatie | Nieuwe hubs voor tips, weetjes en tools missen de bestaande broodkruimelnavigatie. | Zichtbare en gestructureerde broodkruimels toegevoegd via dezelfde bestaande generator; canonieke routes en tools-noindex behouden. |
| Kaarttypografie | Feiten gebruiken een niet-gedefinieerde fontvariabele/Georgia terwijl verhalen Playfair gebruiken. | Gedeelde bestaande Playfair-letter, kopritme, doorlopende tekst, kaartranden en focusindicatoren. Foto’s en eigen Postcard-vormgeving behouden. |
| Knoppen | Nieuwe tools gebruiken andere hoekafronding en primaire kleur dan de bestaande website. | Bestaande koraal/navy-hoofdactie, herkenbare omlijnde nevenacties, consistente hoeken en minstens44px hoge bediening. Opgeslagen status blijft zichtbaar. |

Betrokken bronbestanden: assets/site-clarity.css, assets/travel-tools.css, tools/site_seo.py, gedeelde header en zeven paginatemplates. Rootpagina’s, zoekmetadata en toekomstige openbare CMS-shell uitsluitend via Compose-Site.py bijgewerkt. Geen extra JavaScript, afbeeldingen, lettertypen, abonnementen of betaald tegoed.

## Verificatie

- PASS lokale regressie:348/348Node en261/261Python. Publieke structuur-, asset-, metadata-, link-, sitemap- en tripvalidatie geslaagd; git diff --check schoon.
- PASS: alle811 bestaande editorvelden, groepen, sleutelidentiteiten en standaardwaarden exact gelijk aan productie. Gewijzigde kleine labels en navigatie brengen geen opgeslagen tekstoverschrijvingen of inhoud in gevaar.
- PASS browser, desktop1280px: negen verschillende overzichtspagina’s hebben dezelfde69,575px titelmaat en32px linkeruitlijning. Stories, Postcards, tips, weetjes, About, Atlas, Q&A, tools en cookies hebben geen horizontale overflow en een broodkruimel.
- PASS browser, mobiel390px: Stories, Postcards, weetjes, About, Atlas, Q&A, tools, cookies, privacy en een bestaand Thailand-verhaal hebben geen horizontale overflow. Overzichten gebruiken36px koppen; verhalentitels behouden hun eigen redactionele schaal.
- PASS: mobiel navigatiemenu echt geopend; juiste volledige Stories & Field Notes-link zichtbaar. Desktopcontrole rond1101px toont de navigatie binnen de header.
- Beperking lokale preview: de eenvoudige ontwikkelserver biedt geen normale Hosting-rewrites of volledige serviceworkerondersteuning. Meldingen over ontbrekende offlinekopieën en lege lokale feed zijn geen bewijs over productie. De normale beveiligde opslag, publicaties en mailverzending zijn voor deze visuele release niet gewijzigd of aangeroepen.
- PASS staging: commit a6871fd357620b932ad4e2405f333f3ccfd935ea, Hosting46186248202, versie31bd09e1ae9ad8a5. Regressie46186248213 en OneDrive-back-up46186248196 geslaagd. De39video’s zijn allemaal uit de gecontroleerde cloudcache hergebruikt: geen nieuwe CDN- of Git LFS-videodownload.
- PASS echte testsite: gedeelde CSS exact gelijk aan de Git-bron; native browsercontrole op Stories, Postcards, weetjes, tools, tips en cookies bevestigt dezelfde titelmaat/uitlijning en geen horizontale overflow. Travel tools ook op390px teruggelezen en bekeken.
- PASS bestaande leesroutes: Thailand, Bali, Philippines en Postcard39 op de echte testsite hebben op390px geen horizontale overflow; de leesknoppen zijn44px hoog en gebruiken dezelfde4px-hoeken. Footer en bestaande inhoud aanwezig. Geen kopie opgeslagen of mail verzonden voor deze vormgevingscontrole.
- PASS afscherming: de rapport-URL op staging geeft404. Productiebranch onafhankelijk teruggelezen als ongewijzigde e73a84f. Geen productie-uitrol voor deze nieuwe wijziging uitgevoerd.

## Goedgekeurde productie-uitrol

Na de hierboven beschreven stagingcontrole gaf de eigenaar afzonderlijk akkoord voor livegang. Nieuwe herstelkopie website_2026-11-28_15-27-50 gemaakt. Actuele remote main e73a84f en staging a6871fd onafhankelijk teruggelezen; main met verwachte oude SHA en force:false bijgewerkt naar exact de geteste a6871fd357620b932ad4e2405f333f3ccfd935ea.

- PASS productie Hosting46186663581, job141108013488. Normale workflow, broncontrole en behoud van de actuele openbare leeskopie geslaagd. Geen rechtstreekse upload of omzeiling van die bescherming.
- PASS onafhankelijke HTTP-controle: twaalf liveassets exact gelijk aan de Git-bron. Homepage en dertien openbare routes bereikbaar; nieuwe broodkruimels en uniforme navigatienaam bevestigd. Verborgen rapportpad geeft404.
- PASS inhoudsbehoud: alle37CMS-items en17Postcards exact gelijk aan de direct vóór deze release vastgelegde openbare inhoud, zonder ontbrekende IDs. De bestaande openbare leeskopie van2026-11-28T09:24:26.464866Z behouden.
- PASS echte productie-browser: Stories op desktop1280px heeft69,575px titelmaat,32px uitlijning en de volledige Stories & Field Notes-navigatienaam. Mobiele Stories visueel bekeken; Travel tools op390px heeft36px titelmaat, de nieuwe broodkruimel en geen horizontale overflow. Tijdelijke viewport weer gereset.
- Geen nieuwsbrief/testmail, nieuwe planning, campagnewijziging, provider-, Rules/Auth- of betaalwijziging. De beperkte nog niet geverifieerde koppelingen uit de eerdere release blijven uitgeschakeld.
