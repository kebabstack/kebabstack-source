// Public decision guides. Claims are mapped to implementation in CONTENT.md.
export const guides = [
  {
    id: "sovereign-it",
    icon: "hub",
    app: "hub",
    de: {
      path: "/souveraene-it/",
      title: "Souveräne IT für KMU auf Open Cloud | Kebabstack",
      heading: "Was kontrollierst du auf Open Cloud?",
      label: "Souveräne IT",
      description:
        "Probiere Kebabstack auf einer Cloud Engine aus. Prüfe mit zwei Testkonten, wer auf Daten zugreifen, Apps aktualisieren und ein Backup einspielen kann.",
      intro:
        "Dein Support braucht Zugriff auf Tickets. Darf er damit auch die Verträge der anfragenden Person lesen? Mit zwei Testkonten und einem erfundenen Fall kannst du prüfen, wie weit deine Kontrolle als Betreiber reicht.",
      sections: [
        [
          "Wo das Ticket liegt",
          "Eine Cloud Engine auf Open Cloud stellt die Rechenleistung und den Speicher für deine Apps bereit. Sie laufen auf dem Internet Computer (ICP) in sogenannten Canistern. Ein Canister verbindet Programmcode mit Speicher. So kann Desk seine Tickets direkt im Backend ablegen. Eine separate SQL-Datenbank brauchst du dafür nicht.",
        ],
        [
          "Wer was sehen darf",
          "Lege in Hub zwei Testkonten ohne Adminrechte an. Stelle mit dem ersten eine Anfrage. Gib dem zweiten die Rolle Desk Agent und öffne damit den Fall. Für Vertragsdaten braucht es zusätzliche Rechte in Contracts. Teile dort einen Testvertrag, entziehe die Freigabe wieder und prüfe, was der Agent noch sieht.",
        ],
        [
          "Was bei einem Ausfall passiert",
          "Hub meldet den Apps, wenn du Rechte entziehst. Die Apps rufen das Verzeichnis zudem alle 30 Sekunden ab. Sind die Daten 60 Sekunden alt, verweigern sie den Zugriff. Bei einem Ausfall von Hub kann das die Arbeit unterbrechen. Änderungen aus einem externen Verzeichnis müssen zuerst bei Hub eintreffen.",
        ],
        [
          "Wie du ein Update prüfst",
          "Starte als Hub Owner ein verfügbares Update unter Apps. Kitchen prüft das Paket und erstellt vor dem Update je einen Snapshot von Backend und Oberfläche. Motoko erhält gespeicherte Daten bei kompatiblen Upgrades. Öffne danach das Ticket und kontrolliere, ob Inhalt und Berechtigungen noch stimmen.",
        ],
        [
          "Wer im Ernstfall eingreifen kann",
          "Prüfe, welche Konten und Dienste als Controller eingetragen sind. Sie können den Code deiner Canister ändern. Übe mit Vault die Wiederherstellung eines einzelnen Canisters. Jeder Snapshot hat seinen eigenen Zeitpunkt. Halte fest, wie du danach zusammengehörige Daten in mehreren Apps abgleichst.",
        ],
        [
          "Was du selbst abklären musst",
          "Den MIT-Quellcode kannst du anpassen. Für die Wahl der Infrastruktur prüfst du separat, wer die Rechner betreibt, wo sie stehen und welche Daten an externe Dienste gehen. Der Quellcode allein sagt nichts darüber aus, wer auf der Infrastruktur Daten einsehen kann.",
        ],
      ],
      decision: "Lohnt sich der Betrieb für dein Team?",
      decisionText:
        "Kebabstack erhebt keine Lizenzgebühr pro Person. Erfasse im Pilot die Kosten für die Engine, externe Dienste und die Arbeitszeit für Einrichtung, Updates und Wiederherstellung. Vergleiche sie mit den Abos, die du danach tatsächlich kündigen könntest.",
      next: "Zugriffsrechte in Hub ansehen",
    },
    en: {
      path: "/en/sovereign-it/",
      title: "Sovereign IT on Open Cloud for small teams | Kebabstack",
      heading: "What do you control on Open Cloud?",
      label: "Sovereign IT",
      description:
        "Try Kebabstack on a Cloud Engine. Use two test accounts to check who can read records, update apps and restore data from a canister snapshot.",
      intro:
        "Your support team needs access to tickets. Does that also let them read the contracts assigned to the person who opened a ticket? Two test accounts and a fictional request can show you where your control as an operator starts and ends.",
      sections: [
        [
          "Where the ticket lives",
          "A Cloud Engine on Open Cloud provides compute and storage for your apps. They run on the Internet Computer (ICP) in units called canisters. A canister holds code and data together. Desk can store tickets directly in its backend without a separate SQL database.",
        ],
        [
          "Who can read it",
          "Create two test accounts in Hub without admin rights. Have one submit a request and give the other the Desk Agent role. Open the case as the agent. Reading contract details also requires permission in Contracts. Share a test contract, revoke access and check what the agent can still see.",
        ],
        [
          "What happens if Hub goes offline",
          "Hub tells apps when you revoke access. Apps also refresh their copy of the directory every 30 seconds. Once that copy is 60 seconds old, they deny access. A Hub outage can interrupt work. If you manage identities elsewhere, changes have to reach Hub first.",
        ],
        [
          "How to check an upgrade",
          "As a Hub owner, start an available update under Apps. Kitchen verifies the package and takes separate snapshots of the backend and frontend before upgrading. Motoko keeps stored data across compatible upgrades. Reopen the ticket and check its contents and permissions.",
        ],
        [
          "Who can step in",
          "Review the accounts and services listed as controllers. They can change the code running in your canisters. Practise restoring one canister with Vault. Each snapshot captures a separate point in time, so document how you would reconcile related records across apps.",
        ],
        [
          "What to check with your provider",
          "You can adapt the MIT source code. To understand who can see your data, check who operates the machines, where they run and what information you send to external services. Running your own application still leaves you dependent on the underlying ICP infrastructure.",
        ],
      ],
      decision: "Is it worth running yourself?",
      decisionText:
        "Kebabstack charges no per-seat licence fee. During the pilot, track the cost of your engine and external services, plus the hours spent on setup, updates and recovery. Compare that total with the subscriptions you could actually retire.",
      next: "Explore permissions in Hub",
    },
  },
  {
    id: "offboarding",
    icon: "desk",
    app: "desk",
    de: {
      path: "/it-offboarding/",
      title: "IT-Offboarding vom Konto bis zur Rückgabe | Kebabstack",
      heading: "Konto gesperrt. Wo ist der Laptop?",
      label: "IT-Offboarding",
      description:
        "Spiele einen Austritt mit Hub, Desk und Assets durch. Prüfe die Kontosperre, plane die Rückgabe und sieh, warum ein bezahlter Laptop noch offen sein kann.",
      intro:
        "Am Freitag sperrt die IT ein Konto. Am Montag kommt die Dockingstation zurück. Der Monitor steht noch zu Hause und die Person möchte den Laptop kaufen. Wie behältst du alle drei Geräte im Blick?",
      sections: [
        [
          "1. Den Grund der Sperre klären",
          "Sobald Hub von der Deaktivierung einer bekannten Person erfährt, hält es die Änderung fest. Sie kann etwa über SCIM aus dem Firmenverzeichnis kommen oder direkt in Hub erfolgen. Desk eröffnet eine interne Prüfung oder ergänzt den bereits offenen Fall. Kläre zuerst, ob die Sperre nur vorübergehend ist.",
        ],
        [
          "2. Den Austritt bestätigen",
          "Bestätige den Austritt in Desk. Sobald alle erforderlichen Freigaben vorliegen, fragt Desk bei jeder verbundenen Assets-Installation die zugewiesenen Geräte ab. Ist eine Quelle nicht erreichbar, bleibt die Prüfung offen. Kontrolliere separat, welche Zugänge bei externen Anbietern noch aktiv sind.",
        ],
        [
          "3. Die Dockingstation zurücknehmen",
          "Öffne in Assets die Dockingstation. Vergleiche die Inventarnummer mit dem Gerät auf deinem Tisch und bestätige den Empfang. Jetzt ist die IT zuständig. Prüfe den Zustand und dokumentiere die nötigen Arbeiten, bevor du das Gerät zur Wiederverwendung freigibst.",
        ],
        [
          "4. Die Rückgabe des Monitors planen",
          "Trage in Assets ein, wer die Rückgabe betreut und bis wann der Monitor eintreffen soll. Bis zur bestätigten Rückgabe bleibt er der bisherigen Person zugeordnet. Auch eine geplante Weitergabe an ein anderes Team ändert die Zuordnung erst bei der tatsächlichen Übergabe.",
        ],
        [
          "5. Den Laptop verkaufen",
          "Über einen privaten Kauflink kann die Person den Laptop auch bei gesperrtem Firmenkonto kaufen. Nach der Zahlung muss die IT das Gerät noch vorbereiten, die Rechnung archivieren und die Übergabe bestätigen. Für das Löschen der Daten und die Freigabe aus der Geräteverwaltung bleibt dein Team zuständig.",
        ],
        [
          "6. Den Fall abschliessen",
          "Prüfe in Desk den Stand der drei Geräte. Solange nur die Dockingstation wieder einsatzbereit ist, steht der Zähler bei eins von drei. Folge den Verweisen zu den offenen Geräten in Assets und prüfe die übrigen Aufgaben in der Checkliste, bevor du den Fall abschliesst.",
        ],
      ],
      decision: "Teste auch eine irrtümliche Sperre",
      decisionText:
        "Spiele das Beispiel mit einem Testkonto durch und aktiviere es vor Abschluss wieder. Desk sollte den Fall erneut zur Prüfung vorlegen und die bisherige Arbeit erhalten. Prüfe mit deinem Team, welche bereits geplanten Schritte du anhalten musst.",
      next: "Den Fall in Desk ansehen",
    },
    en: {
      path: "/en/it-offboarding/",
      title: "IT offboarding from lockout to handover | Kebabstack",
      heading: "Account disabled. Where’s the laptop?",
      label: "IT offboarding",
      description:
        "Follow a departure through Hub, Desk and Assets. Review a disabled account, plan equipment returns and see why a paid laptop can still be outstanding.",
      intro:
        "IT disables an account on Friday. On Monday the dock comes back, the monitor is still at home and the former employee wants to buy the laptop. How do you keep track of all three devices?",
      sections: [
        [
          "1. Find out why the account is disabled",
          "Hub records the change once it learns that a known account has been deactivated. The change might come from your company directory via SCIM or from an admin in Hub. Desk opens an internal review or updates the existing open case. First check whether the suspension is temporary.",
        ],
        [
          "2. Confirm the departure",
          "Confirm the departure in Desk. Once the configured approvals are in place, Desk checks each connected Assets installation for assigned hardware. If a source is unavailable, the check stays open. Review access to external services separately with each provider.",
        ],
        [
          "3. Check in the dock",
          "Open the dock in Assets. Match its inventory tag to the device on your desk and confirm receipt. IT now has custody. Check its condition and record any work needed before marking it ready for reuse. The next person on shift can see what has already been done.",
        ],
        [
          "4. Plan the monitor return",
          "In Assets, choose who will follow up and when the monitor is due back. It stays assigned to the former employee until IT confirms receipt. If a colleague is taking it instead, record the plan and confirm the transfer when the monitor actually changes hands.",
        ],
        [
          "5. Finish the laptop sale",
          "A private purchase link lets the former employee buy the laptop while their company account stays disabled. After payment, IT still needs to prepare the device, archive the invoice and confirm handover. Your team handles the actual data wipe and release from device management.",
        ],
        [
          "6. Close the case",
          "Check the hardware count in Desk. If the dock is ready for reuse but the monitor is in transit and the laptop is awaiting handover, only one of three items is complete. Follow the links to the outstanding devices in Assets and check the remaining tasks before closing the case.",
        ],
      ],
      decision: "Test a mistaken suspension too",
      decisionText:
        "Run the example with a test account and reactivate it before closing the case. Desk should return the case to review and preserve the work so far. Check with your team which planned actions you need to pause.",
      next: "View the case in Desk",
    },
  },
  {
    id: "analytics",
    icon: "crumbs",
    app: "crumbs",
    de: {
      path: "/webanalyse-ohne-cookies/",
      title: "Webanalyse ohne Cookies auf Open Cloud | Kebabstack Crumbs",
      heading: "Wo springen Besucher vor der Anfrage ab?",
      label: "Analytics ohne Cookies",
      description:
        "Lerne an einem Beispiel, wie Crumbs auf Open Cloud Besuche ohne Cookies zählt. Richte einen Funnel ein und prüfe Quellen, Abbrüche und Messgrenzen.",
      intro:
        "Eine Produktseite, ein Formular, eine Bestätigung. Im Beispiel von Crumbs sehen schätzungsweise 540 Besucher die Produktseite, 180 öffnen das Formular und 54 senden es ab. Was lässt sich aus diesen Zahlen ableiten?",
      sections: [
        [
          "Drei Schritte messbar machen",
          "Lege in Crumbs einen Funnel an. Beginne mit dem Aufruf der Produktseite. Erfasse das Öffnen des Formulars als eigenes Ereignis und melde den dritten Schritt erst, wenn der Server die Anfrage bestätigt hat. Ein Klick auf «Senden» kann auch bei einem ungültigen Formular vorkommen.",
        ],
        [
          "Den richtigen Ausgangswert wählen",
          "Crumbs zählt pro Stufe die geschätzten Besucher, die die Schritte in dieser Reihenfolge innerhalb einer Sitzung erreichen. Im fiktiven Beispiel sind 54 von 540 am Ziel, also 10 %. Ab dem geöffneten Formular sind es 54 von 180, also 30 %. Die beiden Quoten beantworten unterschiedliche Fragen.",
        ],
        [
          "Besuche von Personen unterscheiden",
          "Nach 30 Minuten ohne Seitenaufruf oder eigenes Ereignis endet ein Besuch. Um Mitternacht UTC beginnt ebenfalls ein neuer. Ohne Cookies wechselt die Kennung pro Website täglich. Kommt jemand am nächsten Tag zurück, kann dieselbe Person ein zweites Mal in der Schätzung auftauchen.",
        ],
        [
          "Die Herkunft prüfen",
          "Kennzeichne Kampagnenlinks mit UTM-Parametern. Crumbs ordnet die Quelle anhand des ersten Ereignisses eines Besuchs zu. Ein Verweis von ChatGPT lässt sich erkennen, wenn der Browser die Herkunft mitsendet. Fehlt diese Angabe, lässt sich der Einfluss eines KI-Dienstes daraus nicht ablesen.",
        ],
        [
          "Den Erfassungsmodus wählen",
          "Standardmässig nutzt der Tracker weder Cookies noch Browserspeicher. Er beachtet Do Not Track und Global Privacy Control. Optional kann er mit ausdrücklicher Einwilligung denselben Browser auf einer Website bis zu 90 Tage wiedererkennen. Auch dann kann ein Wechsel des Geräts die Messung unterbrechen.",
        ],
        [
          "Den Datenweg auf Open Cloud prüfen",
          "Der Canister kann Ereignisse direkt empfangen. Er verarbeitet dabei IP-Adresse und Browserangaben, speichert die Rohwerte aber nicht in den Analysedaten. Prüfe auch die Protokolle deiner Infrastruktur. Wenn du den optionalen Node-Collector einsetzt, kommt eine lokale SQLite-Warteschlange dazu.",
        ],
      ],
      decision: "Vor dem Wechsel von Matomo oder Plausible",
      decisionText:
        "Teste die Alpha mit einem vollständigen Durchlauf, einem Abbruch und einem Formularfehler. Vergleiche danach die Definitionen und Zeitzonen beider Berichte. Importierte Tageswerte aus Matomo bleiben separat. Aus ihnen kannst du im Nachhinein keinen Funnel berechnen.",
      next: "Beispielzahlen in Crumbs ansehen",
    },
    en: {
      path: "/en/cookieless-analytics/",
      title: "Cookieless web analytics on Open Cloud | Kebabstack Crumbs",
      heading: "Where do visitors drop off?",
      label: "Cookieless analytics",
      description:
        "See how Crumbs counts visits without cookies on Open Cloud. Set up a three-step funnel, check traffic sources and learn where the estimates have limits.",
      intro:
        "A product page, a form and a confirmation. In the Crumbs example, an estimated 540 visitors see the product page, 180 open the form and 54 submit it. What can those numbers tell you?",
      sections: [
        [
          "Measure three steps",
          "Create a funnel in Crumbs. Start with a pageview on the product page. Send a custom event when the form opens and record the final step only once the server confirms the enquiry. A click on the submit button can happen even when a required field is empty.",
        ],
        [
          "Pick the right starting point",
          "Each stage counts estimated visitors who reached that step in order within a single session. In this fictional example, 54 of 540 visitors completed the whole sequence, or 10%. Starting with the 180 who opened the form gives you 30%. The two rates answer different questions.",
        ],
        [
          "Distinguish visits from people",
          "A visit ends after 30 minutes without a pageview or custom event. Visits also split at midnight UTC. In cookieless mode, the identifier for each site changes daily. Someone who comes back the next day can count twice in your visitor estimate.",
        ],
        [
          "Check where visits started",
          "Tag campaign links with UTM parameters. Crumbs attributes a visit to the source recorded on its first event. A ChatGPT referral can show up when the browser sends the referring site. Without that information, the report cannot tell you how much traffic an AI service influenced.",
        ],
        [
          "Choose a collection mode",
          "By default, the tracker uses no cookies or browser storage. It respects Do Not Track and Global Privacy Control. With explicit consent, an optional cookie can recognise the same browser on one site for up to 90 days. Switching devices can still break that link.",
        ],
        [
          "Trace the data on Open Cloud",
          "The canister can receive events directly. It processes the IP address and browser details without storing the raw values in analytics records. Review infrastructure logs separately. If you use the optional Node collector, include its local SQLite delivery queue in your review.",
        ],
      ],
      decision: "Before switching from Matomo or Plausible",
      decisionText:
        "Test the alpha with a successful submission, an abandoned form and a validation error. Compare metric definitions and time zones across both reports. Imported daily Matomo figures stay separate. They cannot reconstruct the steps of a past visit for a funnel.",
      next: "See the numbers in Crumbs",
    },
  },
];
