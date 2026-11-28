# Bedankmail en rustige uitnodiging na inschrijving —28november2026

De eigenaar vraagt een leuke bedankmail via Brevo en na een geslaagde website-inschrijving een vrijwillige koffie-uitnodiging, zonder irritante herhaling. Deze opdracht autoriseert het vernieuwen van de bestaande toekomstige welkomstmail. Het nieuwe websiteonderdeel wordt eerst op staging getest; nog geen productie-Hosting voor deze nieuwe wijziging.

Branch feature/postcards-welcome-20261128. Herstelkopie website_2026-11-28_16-01-48. De oorspronkelijke HTML, het onderwerp, de previewtekst en de afzender van template6 zijn apart in die herstelkopie bewaard, buiten de publieke repository.

## Brevo —PASS opgeslagen en actief

- Echte accountcontrole: bestaand websiteformulier6ad1328d7ff07bf6f6e9ca2a gebruikt Simple confirmation email, Postcards — welcome en de bestaande Postcards-lijst. Formulier verbergt na succes de invoer en toont de bevestiging. Geen tweede formulier, lijst of welkomstautomatisering gemaakt.
- Bestaande template6 is actief en vernieuwd via de gewone Brevo-code-editor. Warme Engelse bedanktekst, bestaande navy/zand/koraal-huisstijl, één duidelijke verhalenknop, kleine aanvullende links, correcte verwachting van ongeveer twee Postcards per week en vrijblijvende steunlink in de footer. Geen fotografie, externe lettertypen of extra tracking toegevoegd.
- Opgeslagen onderwerp: You're in — thanks for coming along! Preview: A little thank-you from the road. Afzender postcards@dainyelonthemove.com en Dainyel on the Move behouden; bestaande afmeldplaceholder en Brevo-vermelding behouden. De bestaande opt-outautomatisering voor templates5/6 blijft bij dezelfde template-ID horen.
- Brevo toonde Template saved. Daarna de pagina opnieuw geladen en onderwerp, preview, Active, bedanktekst, actuele frequentie en afmeldlink opnieuw teruggelezen. Geen oude woensdagbelofte of editorannotatie in de opgeslagen mail.
- Geen nieuwsbrief, testmail, bulkactie, nieuwe contactinschrijving, import, wachtwoord-, sleutel-, abonnements- of factureringswijziging door deze werkzaamheden.
- Niet getest: een nieuwe echte formulierinschrijving, ontvangst in een echte inbox, plaatsing in spam en weergave in alle afzonderlijke mailprogramma’s. Een actieve configuratie is geen aflevergarantie; bestaande gratis providerlimieten blijven gelden.

Bronnen voor het providermechanisme: https://help.brevo.com/hc/en-us/articles/208771869-Create-a-sign-up-form-in-Brevo . De huidige native instellingen zijn rechtstreeks teruggelezen; de documentatie vervangt dat accountbewijs niet.

## Website —alleen na echte providerbevestiging

- Nieuw klein blok onder de bestaande inschrijfbevestiging, met A coffee for the next story?, de gewone WhyDonate-link en de knop No thanks, just the stories. Geen modal, focusdiefstal, automatische doorverwijzing of tweede inschrijfstap. Het bericht maakt expliciet dat Postcards gratis zijn.
- Alleen de zichtbare, door Brevo geactiveerde successtatus kan het blok tonen. Een klik, submit, reeds aanwezige succeszin, verborgen status of foutstatus volstaat niet. Provider-SDK is alleen-lezen geïnspecteerd; endpoint, verplichte toestemming, CAPTCHA en AUTOHIDE blijven behouden.
- Bestaande uitnodigingskeuzes worden gerespecteerd. Bij een recent getoonde uitnodiging verschijnt geen tweede koffie-vraag. Het nieuwe blok toont hoogstens eenmaal per browseropslag; weigeren laat de inschrijfbevestiging staan. Na succes krijgt de bestaande automatische homepage-uitnodiging dertig dagen rust.
- Alleen versie/type worden tussen het eigen iframe en de hoofdpagina gestuurd. Herkomst én framebron worden gecontroleerd. Geen e-mailadres, naam, contact-ID of formulierinhoud in berichten, analytics of lokale opslag. Bij geblokkeerde opslag blijft de gewone bevestiging bruikbaar; herhaling binnen dezelfde weergave wordt in geheugen voorkomen.
- De normale website-embed is afgedekt. Het externe door Brevo gehoste fallbackformulier blijft de eigen Brevo-bevestiging gebruiken; er is geen ongevraagde redirect aan dat formulier toegevoegd.

## Controles

- PASS:356/356lokale Node-tests, met nieuwe gedragstests voor fout/succes, herhaling, weigeren, geweigerde opslag, previewgrenzen, frameherkomst en sluiten van de bestaande promotie.
- PASS: geïsoleerde browserfixture zonder providerendpoint, CAPTCHA, nieuwe inschrijving of verzending. Blok verscheen na gesimuleerde acceptatie, verdween na weigeren en verscheen bij herladen niet opnieuw. Geen focusverplaatsing. Mailontwerp op desktop en390px bekeken; één behouden afmeldlink en geen horizontale overflow.
- PASS: alle811bestaande editorvelden en identiteiten exact behouden.
- Open lokale testbeperking: twee volledige Windows-Python-runs falen in de bestaande snapshot-rollbackproef, eerst vóór de bedoelde foutinjectie en daarna tijdens herstel. De ongewijzigde gerichte43gevallen slagen. Oorzaak van deze host-I/O-wisseling is niet bewezen; geen snapshot-/publicatiecode aangepast en dit niet als opgelost aangemerkt. Linux-CI wordt afzonderlijk gecontroleerd.
- PASS staging: bron1c3bce336eafeddec3bd28bab117c326b2b768ea, Hosting46190998126, versie369eb18a2f2e37a3. Cloudregressie46190998129 slaagt, inclusief alle nieuwe inschrijfgevallen,261Python-tests en27geïsoleerde opslagregelproeven. Dit lost de genoemde wisselende Windows-hostfout niet aantoonbaar op; die blijft als lokale beperking vastgelegd.
- PASS OneDrive-back-up46190998130. De39bestaande video’s uit de gecontroleerde cache hergebruikt; geen Git LFS-download of extra betaald tegoed.
- PASS onafhankelijke broncontrole: vier script/stijl-assets en de canonieke /postcards-form exact gelijk aan Git. E-mailbron en testfixture geven via Hosting404.
- PASS echte staging-formulierweergave: koffieblok aanvankelijk verborgen, geen actieve successtatus, e-mail én toestemming verplicht, bestaande CAPTCHA aanwezig en vaste WhyDonate-link behouden. Geen formulier verzonden.
- PASS definitieve mobiele preview op390px: geen horizontale overflow, beide acties45px hoog en binnen de kaart. Weigeren/eenmalig tonen gecontroleerd zonder echte inschrijving; de tijdelijke lokale uitnodigingskeuzes na de proef gewist en de previewserver gestopt.
- Productiebranch onafhankelijk teruggelezen als a6871fd; nieuwe websitecode nog niet naar productie uitgerold. De expliciet gevraagde bestaande Brevo-welkomsttemplate is wel afzonderlijk bijgewerkt en actief.

## Zelf beheren

Open in Brevo Marketing → Templates → Postcards — welcome (#6). Daar kun je de tekst of het ontwerp aanpassen. Behoud de afmeldlink en de bestaande afzender. In Marketing → Forms → Postcards from Dainyel — website sign-up → Settings blijft Simple confirmation email met deze template geselecteerd. Maak voor hetzelfde bedankje geen tweede automatisering aan. Bestaande abonnees krijgen door het opslaan van deze template geen nieuwe campagne.
