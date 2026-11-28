# Goedgekeurde livegang — 28 november 2026

De eigenaar heeft expliciet “ga live” gezegd. Dat akkoord blijft gelden voor deze release; voor het hervatten van deze uitrol is geen herhaalde livegoedkeuring nodig.

## Kandidaat en behoud van bestaande werking

- Geteste broncodekandidaat: e8d6858, branch feature/free-tools-20261127.
- Lokale volledige controles:348/348 Node en255/255 Python geslaagd; structuur-/tripvalidatie geslaagd. Bestaande811 editorvelden in96groepen blijven exact gelijk aan main-baseline5fdf870.
- Onderwerpvoorkeuren zijn expliciet uitsluitend op staging ingeschakeld. De productie-admin behoudt de bestaande active-subscriber-verzending zolang de nieuwe voorkeurendienst niet is uitgerold. Een onderwerp dat al aan een concept hangt, mag nooit stilzwijgend naar alle lezers terugvallen. Dit onderscheid is met de verzendgereedheids- en doelgroepgevallen getest.
- Onderwerpvoorkeuren, Brevo-terugmeldingen en browsermeldingen krijgen nog geen productieactivering. Echte opslag-/provider-/apparaatacceptatie ontbreekt. Geen productie-Worker, D1-migratie of productie-servicesflag gewijzigd voor deze livegang.
- De goedgekeurde Hosting-kandidaat bevat de lokale leeslijst, inpaklijst met wasstrips, begrensde offline kopieën, agenda-export voor toekomstige openbare premières, beperkte metingen na toestemming en de beheerverduidelijkingen. Geen nieuwe campagne, herplanning, subscriberimport of betaalde dienst.

## Uitrolstatus: BLOCKED door verbinding

De gewone GitHub-push kon geen HTTPS-verbinding maken. Een per-aanroep IPv4-route en HTTP/1.1 veranderden geen beveiligingsinstellingen en hielpen de Git-push niet. Ook connectorverzoeken en een deel van de Google-/browserverzoeken vallen weg. Sommige losse API-/Hostingverzoeken geven wel200; andere timed out. Hieruit volgt geen bewezen wereldwijde storing of oorzaak in de websitecode.

Via de bestaande aanmelding en officiële GitHub-API is de actuele main-referentie eenmaal onafhankelijk bevestigd als5fdf87047a4f6858638ada43ea35668bd0ab207c, aanwezig in lokale geschiedenis. De API-fallback verifieert elke blob, tree en commit op exacte SHA en verandert een branch pas na volledige bevestiging. Er is geen force-push gebruikt. Alleen het exacte Git-object211dbf3 kon tot nu toe bevestigd worden; de volledige kandidaat en branchverplaatsing zijn niet bevestigd. Laatst bevestigde staging-ref blijft3080cad. Lokale vervolgcommits blijven behouden.

De productiebranch en productie-Hosting zijn niet door deze uitrol gewijzigd. Een rechtstreekse upload van de lokale map is bewust niet gebruikt: de bestaande releaseworkflow bewaart eerst de geverifieerde actuele openbare CMS-leeskopie en weigert een verouderde checkout. Die bescherming mag bij een netwerkprobleem niet worden overgeslagen.

## Hervatten zonder gegevensverlies

1. Controleer actuele main- en staging-referenties via een werkende bestaande verbinding. Neem nieuwe main-inhoud mee indien die sinds de bevestigde baseline veranderde. Geen branches terugzetten of force-pushen.
2. Publiceer de exacte kandidaat naar staging. Laat regressie en Hosting afronden en controleer de voor productie uitgeschakelde voorkeurendienst, zodat bestaande Postcards-verzending niet geblokkeerd raakt.
3. Werk de productiebranch uitsluitend bij als de actuele main nog een voorouder van de geteste kandidaat is. Het bestaande eigenaarakkoord autoriseert deze release.
4. Laat de normale productie-Hosting-workflow de actuele openbare leeskopie behouden. Verifieer de echte livepagina, nieuwe assets, footerlink, private-rapport404 en bestaande artikelen/afbeeldingen na afloop.
5. Rapporteer pas daarna “live”. Laat de nog niet geverifieerde koppelingen uitgeschakeld en behoud hun afzonderlijke open testpunten uit het uitvoeringsrapport.

Er is geen mail of testmelding verstuurd. Herstelkopie voor deze release: website_2026-11-28_07-04-01 naast de repository. De beperkte, al eerder goedgekeurde named-database-regelcorrectie is apart vastgelegd in free-tools-implementation-2026-11-27.md.

## Nieuwe uitrolpoging en Git LFS-verbruik

Op28november bevestigde de eigenaar opnieuw de livegang. De verbinding werkt bij de nieuwe controle: normale Git-referenties tonen main5fdf870 en staging3080cad. De eerdere blokkade was een verbindingsfout, niet bewezen een bereikt Git LFS-quotum. De ontvangen90%-waarschuwing is wel aanleiding om onnodige downloads weg te nemen, zonder betaald tegoed te activeren.

- Herstelkopie voor deze wijziging: website_2026-11-28_09-32-58.
- Zeven workflows gebruiken voortaan checkout zonder LFS-download. Een gedeelde actie hergebruikt de39 reeds openbare MP4-bestanden, samen185404107bytes, via een begrensde cache. Elke video wordt gecontroleerd op de exacte SHA256 en grootte uit de bestaande Git LFS-pointer. Bij een lege cache wordt uitsluitend dezelfde openbare bestandslocatie op het bestaande canonieke domein gelezen. Geen token, andere host, redirect of LFS-terugval.
- De cache blijft binnen het bestaande gratis cachegebruik; er is geen accountlimiet, facturering of betaalde dienst aangepast. De cache is geen garantie op onbeperkt gratis gebruik. Een nog niet openbaar nieuw videobestand vereist een afzonderlijk gecontroleerde aanlevering; afwijkende bytes blokkeren de uitrol in plaats van een pointer of verkeerde video te publiceren.
- De Postcard-archivering haalt video's alleen op als daadwerkelijk een Hosting-uitrol nodig is. Publicatie-/leeskopietaken respecteren eerst de bestaande gedeelde quotawachtstand. Geen nieuwe klok en geen wijziging aan campagne-, abonnee- of publicatiegegevens.
- Lokale regressie:348/348Node en261/261Python geslaagd. De zes nieuwe videoproeven controleren cachehergebruik, ongeldige inhoud/grootte, netwerkuitval zonder LFS-terugval, pad-/linkafscherming en behoud van bestaande geldige bestanden. Manifestcontrole geslaagd. Echte cloudcache en Hosting-resultaat worden pas na de uitrol als geslaagd vastgelegd.
