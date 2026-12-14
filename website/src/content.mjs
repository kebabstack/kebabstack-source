// The public repository publishes module versions independently of this site.
export const source = "https://github.com/kebabstack/kebabstack-source";
export const revision = "b508ae0dd0514184838e6cb78bed04876a305094";
export const manual = source + "/blob/main/";
export const versions = {
  hub: "0.50.0",
  desk: "0.42.1",
  knowledge: "0.2.1",
  assets: "0.31.2",
  trust: "0.12.2",
  contracts: "0.21.2",
  forms: "0.9.2",
  watch: "0.12.2",
  crumbs: "0.13.1",
};
function copy(lang) {
  const t = (de, en) => (lang === "de" ? de : en);
  return {
    title: t(
      "Kebabstack – Open-Source-IT für Teams auf Open Cloud und ICP",
      "Kebabstack – Open-source IT tools for teams on Open Cloud and ICP",
    ),
    description: t(
      "Support, Geräte und Zugriffsrechte auf deiner Cloud Engine verwalten. Erkunde die neun Kebabstack-Apps, den MIT-Quellcode und den ersten Pilot auf ICP.",
      "Manage support, devices and access on your own Cloud Engine. Explore nine Kebabstack apps, check the MIT source and plan your first pilot on ICP.",
    ),
    nav: t(
      ["Apps", "Open Cloud", "Entwickler", "Lokal testen"],
      ["Apps", "Open Cloud", "Developers", "Try locally"],
    ),
    skip: t("Zum Inhalt", "Skip to content"),
    menu: t("Menü", "Menu"),
    theme: t("Darstellung", "Appearance"),
    themeOptions: t(["System", "Hell", "Dunkel"], ["System", "Light", "Dark"]),
    hero: t(["Deine IT.", "Deine Cloud."], ["Your IT.", "Your cloud."]),
    intro: t(
      "Kebabstack verbindet Support, Geräte und Zugriffsrechte in einer offenen IT-Suite. Dein Team betreibt die Apps mit einer eigenen Cloud Engine auf dem Internet Computer (ICP).",
      "Kebabstack brings support, devices and access together in one open-source IT suite. Your team runs the apps on its own Cloud Engine on the Internet Computer (ICP).",
    ),
    heroPrimary: t("Apps entdecken", "Explore apps"),
    heroSecondary: t("Auf GitHub ansehen", "View on GitHub"),
    explorerLabel: t("Apps im Einsatz", "Apps at work"),
    illustration: t(
      "Produktbeispiel mit fiktiven Daten",
      "Illustration with sample data",
    ),
    modules: [
      {
        id: "hub",
        name: "Hub",
        icon: "people",
        category: t("Identität & Rechte", "Identity & access"),
        title: t("Wer darf welche App öffnen?", "Who can use each app?"),
        text: t(
          "Lege dein Team einmal an und steuere im Hub, wer Geräte verwaltet, Tickets bearbeitet oder Verträge lesen darf.",
          "Set up your team once. Use Hub to decide who manages devices, handles tickets or reads contracts.",
        ),
        features: t(
          [
            "Passkeys, optional Okta oder OpenTeam",
            "Persönliche Hinweise über einen gekoppelten Desk-Bot in Open Messaging",
          ],
          [
            "Passkeys with optional Okta or OpenTeam sign-in",
            "Personal alerts through a paired Desk bot in Open Messaging",
          ],
        ),
        note: t(
          "Die OpenTeam-Anmeldung erfordert eine einmalige Verknüpfung. Der Verzeichnisimport ist separat.",
          "OpenTeam sign-in requires one-time linking. Directory import is a separate choice.",
        ),
      },
      {
        id: "desk",
        name: "Desk",
        icon: "ticket",
        category: t("Support & Rufbereitschaft", "Support & on-call"),
        title: t("Wer gibt den Laptop zurück?", "Who returns the laptop?"),
        text: t(
          "Alex verlässt das Team. Sobald das Konto deaktiviert wird, kann die IT in Desk den Austritt prüfen und die Rückgabe der Geräte verfolgen.",
          "Alex leaves the team. Once the account is disabled, IT can review the departure in Desk and track each item Alex needs to return.",
        ),
        features: t(
          [
            "Zugewiesene Geräte direkt im Fall prüfen",
            "Offene Rückgaben bis zum Abschluss verfolgen",
          ],
          [
            "Check assigned equipment in the case",
            "Follow up on outstanding returns before closing",
          ],
        ),
        note: t(
          "Für Supportanfragen kann Desk auch einen Open Messaging-Kanal verbinden. Antworten erscheinen im selben Thread.",
          "Desk can also connect an Open Messaging support channel. Public replies appear in the original thread.",
        ),
      },
      {
        id: "knowledge",
        name: "Doku",
        icon: "open-book",
        category: t("Wissen", "Knowledge"),
        title: t("Die Lösung fürs nächste Ticket.", "A fix worth keeping."),
        text: t(
          "Aus einem gelösten Fall wird ein Entwurf für die nächste Schicht. Prüfe ihn im Team und veröffentliche die Anleitung in Doku.",
          "Turn a resolved case into a draft for the next shift. Review it with the team and publish the instructions in Doku.",
        ),
        features: t(
          [
            "Änderungen als Versionen nachvollziehen",
            "Eine ausgewählte Version über einen Link teilen",
          ],
          [
            "Review changes across versions",
            "Share a specific version by link",
          ],
        ),
        note: t(
          "Berechtigte Lesende teilen sich eine Bibliothek. Für Entwürfe aus Desk ist Zugriff auf die Quelle nötig.",
          "Readers share one library. Desk drafts still require access to their source.",
        ),
      },
      {
        id: "assets",
        name: "Assets",
        icon: "laptop",
        category: t("Inventar", "Inventory"),
        title: t("Vom Lager bis zum Verkauf.", "From inventory to sale."),
        text: t(
          "Ein ehemaliger Mitarbeiter kauft sein Notebook. Auch nach der Zahlung sieht die IT in Assets, dass die Übergabe noch aussteht.",
          "A former employee buys their laptop. Even after payment, IT can see in Assets that the device still needs to be handed over.",
        ),
        features: t(
          [
            "Geräte Personen aus dem Hub zuordnen",
            "Rückgaben und Bestand prüfen",
          ],
          [
            "Assign devices to people from Hub",
            "Review returns and available stock",
          ],
        ),
        note: t(
          "Die Inventarliste ergänzt deine Geräteverwaltung.",
          "Inventory works alongside your device management tools.",
        ),
      },
      {
        id: "trust",
        name: "Trust",
        icon: "shield",
        category: t("Gerätezustand", "Device posture"),
        title: t("Was fehlt auf diesem Gerät?", "What needs attention?"),
        text: t(
          "Öffne den Bericht eines Geräts und sieh, welche Prüfungen bestanden wurden und wo ein Nachweis fehlt.",
          "Open a device report to see which checks passed and which still need evidence.",
        ),
        features: t(
          [
            "Prüfergebnisse pro Gerät ansehen",
            "Fehlende Daten von fehlgeschlagenen Prüfungen unterscheiden",
          ],
          [
            "Inspect individual checks",
            "Tell missing evidence from failed checks",
          ],
        ),
        note: t(
          "Trust zeigt den Zustand. Änderungen am Gerät bleiben Aufgabe der IT.",
          "Trust reports device posture. IT still handles remediation.",
        ),
      },
      {
        id: "contracts",
        name: "Contracts",
        icon: "document",
        category: t("Verträge", "Agreements"),
        title: t("Vor der Verlängerung entscheiden.", "Decide before renewal."),
        text: t(
          "Prüfe mit der zuständigen Person, ob das Team eine Lizenz noch braucht, bevor die Kündigungsfrist abläuft.",
          "Review a subscription with its owner while there is still time to cancel it.",
        ),
        features: t(
          [
            "Laufzeiten und Kosten vergleichen",
            "Zuständigkeiten und Fristen festhalten",
          ],
          ["Compare terms and costs", "Track owners and deadlines"],
        ),
        note: t(
          "Vertragsänderungen brauchen Bestätigung. Buchungen und Zahlungen laufen ausserhalb der App.",
          "Changes need confirmation. Purchases and payments happen outside the app.",
        ),
      },
      {
        id: "forms",
        name: "Forms",
        icon: "form",
        category: t("Anträge", "Requests"),
        title: t("Ein Antrag mit allen Angaben.", "Get the details up front."),
        text: t(
          "Erfasse Anträge über ein Formular und lass die zuständige Person intern über jede Eingabe entscheiden.",
          "Collect requests in a form and route each submission to an internal reviewer.",
        ),
        features: t(
          [
            "Formular veröffentlichen",
            "Eingaben prüfen und Entscheidungen dokumentieren",
          ],
          ["Publish a form", "Review submissions and record decisions"],
        ),
        note: t(
          "Die Teilnahme ist öffentlich möglich. Die Prüfung bleibt intern.",
          "Forms can be public. Review is restricted to authorised staff.",
        ),
      },
      {
        id: "watch",
        name: "Watch",
        icon: "globe",
        category: t("Domains & DNS", "Domains & DNS"),
        title: t("Was hat sich im DNS geändert?", "What changed in DNS?"),
        text: t(
          "Prüfe die letzte Meldung zu einer Domain und vergleiche die gefundenen Einträge mit der erwarteten Konfiguration.",
          "Review the latest domain alert and compare observed records with your expected configuration.",
        ),
        features: t(
          [
            "Domains im Blick behalten",
            "Den Befund hinter einer Meldung prüfen",
          ],
          ["Follow your domains", "Inspect evidence behind an alert"],
        ),
        note: t(
          "Watch prüft Domains und DNS. Für HTTP-Verfügbarkeit brauchst du einen separaten Monitor.",
          "Watch checks domains and DNS. Monitor HTTP availability separately.",
        ),
      },
      {
        id: "crumbs",
        name: "Crumbs",
        icon: "chart",
        category: t("Webanalyse", "Web analytics"),
        title: t("Wo steigen Besucher aus?", "Where do visitors drop off?"),
        text: t(
          "Vergleiche zwei Wochen. Sieh, welche Kanäle Besuche bringen und wie viele Menschen den letzten Schritt erreichen.",
          "Compare two weeks. See which channels brought visits and how many visitors reached the final step.",
        ),
        features: t(
          [
            "Zeiträume im Beispiel wechseln",
            "Schritte bis zum Ziel vergleichen",
          ],
          [
            "Switch periods in the example",
            "Compare progress through the funnel",
          ],
        ),
        note: t(
          "Der Crumbs Collector arbeitet standardmässig ohne Cookies. Prüfe Datenschutz und Kapazität für jede Website.",
          "The Crumbs collector is cookieless by default. Review privacy and capacity for each site.",
        ),
      },
      {
        id: "phone",
        name: "Phone",
        icon: "phone",
        category: "iOS & Android",
        planned: true,
        tabStatus: t("Geplant", "Planned"),
        status: t("GEPLANT · KONZEPT", "PLANNED · CONCEPT"),
        illustration: t(
          "Konzept für die geplante App",
          "Concept for the planned app",
        ),
        title: t("Rufbereitschaft unterwegs.", "On call away from your desk."),
        text: t(
          "Die geplante Begleit-App soll das Team bei einem Vorfall auf dem Handy erreichen.",
          "The proposed companion app would bring incident alerts to your phone.",
        ),
        features: t(
          [
            "Alarm direkt bestätigen",
            "Benachrichtigungen vor der Schicht testen",
          ],
          ["Acknowledge an alert", "Test notifications before a shift"],
        ),
        note: t(
          "Noch nicht verfügbar. Die Zustellung hängt auch vom Betriebssystem und der Push-Infrastruktur ab.",
          "Not available yet. Delivery would also depend on the operating system and push infrastructure.",
        ),
      },
    ],
    supporting: [
      [
        "Kitchen",
        "layers",
        t(
          "Installiert und aktualisiert Module über Hub → Apps.",
          "Installs and updates modules from Hub → Apps.",
        ),
      ],
      [
        "Vault",
        "archive",
        t(
          "Sichert einzelne Canister und stellt sie wieder her.",
          "Takes and restores snapshots of individual canisters.",
        ),
      ],
      [
        "kebab-mcp",
        "spark",
        t(
          "Verbindet einen KI-Assistenten mit deinen App-Rechten.",
          "Connects an AI assistant using your existing app permissions.",
        ),
      ],
      [
        "Ship the Bug",
        "bug",
        t(
          "Ein optionales Spiel für die Pause, in 2D und 3D.",
          "An optional game for a break in 2D or 3D.",
        ),
      ],
    ],
    engineNote: t(
      "Jeder gewählte Knoten repliziert den Zustand der Engine. Prüfe Standorte, Betreiber und externe Datenflüsse vor dem Einsatz.",
      "Each selected node replicates the engine state. Review locations, providers and external data flows before deployment.",
    ),
    buildNote: t(
      "Prüfe die Berechtigungen im Backend und teste Upgrades mit vorhandenen Daten.",
      "Enforce permissions in the backend and test upgrades against existing data.",
    ),
    roadmap: t(
      [
        [
          "Public Alpha",
          "Hub und acht Fachanwendungen sind als MIT-Quellcode verfügbar. Teste sie zuerst mit erfundenen Daten.",
        ],
        [
          "Noch offen",
          "Phone ist bisher ein Konzept.",
        ],
      ],
      [
        [
          "Public Alpha",
          "Hub and eight apps are available as MIT source. Use synthetic data first.",
        ],
        [
          "Still ahead",
          "Phone is still a concept.",
        ],
      ],
    ),
    localTitle: t("Hub lokal testen.", "Try Hub locally."),
    localIntro: t(
      "Erkunde den Hub mit Beispieldaten. Du brauchst Git und Node.js 24 mit npm. Ein Konto oder eine Cloud Engine brauchst du dafür nicht.",
      "Explore Hub with sample data. Use Git and Node.js 24 with npm. No account or Cloud Engine required.",
    ),
    localNext: t(
      "Öffne die Adresse aus dem Terminal. Wähle „Local preview · Start here“ und finde in Operations die zwei überfälligen Anfragen. Mit Strg+C beendest du die Vorschau.",
      "Open the address printed in the terminal. Choose “Local preview · Start here” and find the two overdue requests in Operations. Press Ctrl+C to stop.",
    ),
    firstRun: t("Anleitung für dich und deinen KI-Agenten", "Guide for you and your coding agent"),
    pilot: t(
      [
        [
          "Testumgebung vorbereiten",
          "Eine eigene Cloud Engine bereitstellen, die CLI mit der Konsolenidentität verbinden und Kitchen aus dem Quellcode installieren.",
        ],
        [
          "Zugriff einrichten",
          "Kitchen mit Passkey und Einmalcode öffnen. Hub und Vault installieren. Hub mit demselben Passkey und eigenem Code übernehmen, dann Desk und Assets über Apps hinzufügen.",
        ],
        [
          "Einen Austritt durchspielen",
          "Eine Testperson anlegen, Rechte vergeben und ein Notebook zuweisen. Konto deaktivieren, Rückgabe bearbeiten und Zugriff erneut prüfen. Danach die Wiederherstellung testen.",
        ],
      ],
      [
        [
          "Prepare a test environment",
          "Provision a Cloud Engine, link the CLI to your console identity and install Kitchen from source.",
        ],
        [
          "Set up access",
          "Open Kitchen with a passkey and setup code. Install Hub and Vault. Claim Hub with the same passkey and a separate code, then add Desk and Assets from Apps.",
        ],
        [
          "Run a departure",
          "Create a test user, grant access and assign a laptop. Disable the account, record the return and check access again. Then test recovery.",
        ],
      ],
    ),
    downloadPilot: t("Checkliste herunterladen", "Download checklist"),
    costHeading: t("Was kostet der Betrieb?", "What does it cost to run?"),
    costParts: t(
      ["Knotenmiete", "Nutzung", "Externe Dienste", "Arbeitszeit"],
      ["Node rental", "Usage", "External services", "Staff time"],
    ),
    costNote: t(
      "Die MIT-Lizenz hat keine Gebühr pro Person. Vergleiche die monatlichen Gesamtkosten bei gleicher Last und rechne nur mit Lizenzen, die du tatsächlich ablösen kannst.",
      "The MIT licence has no per-user fee. Compare total monthly costs under the same workload and count only subscriptions you can actually retire.",
    ),
    faqTitle: t("Häufige Fragen", "Common questions"),
    faq: t(
      [
        [
          "Ist Kebabstack ein Produkt von Open Cloud?",
          "Kebabstack ist ein unabhängiges Open-Source-Projekt. Open Cloud stellt die Umgebung bereit, in der du die Apps auf dem Internet Computer betreiben kannst.",
        ],
        [
          "Kann ich direkt loslegen?",
          "Ja. Klone das Repository und starte im Hauptordner mit npm start die lokale Hub-Vorschau. Die Antworten der Apps sind simuliert. Für den Pilotbetrieb mit echten Diensten brauchst du eine Cloud Engine.",
        ],
        [
          "Braucht jede Person eine Wallet?",
          "Für die tägliche Arbeit im Hub gibt es Passkeys. Optional lassen sich Okta oder OpenTeam einrichten. Die Bezahlung der Engine regelt das Betriebsteam zentral.",
        ],
        [
          "Wie funktioniert Open Messaging?",
          "Verbinde einen Supportkanal mit Desk. Das Team bearbeitet Tickets intern und kann öffentlich im Thread antworten. Persönliche Hinweise aus dem Hub erfordern eine separate Kopplung mit dem Desk-Bot.",
        ],
        [
          "Wo liegen meine Daten?",
          "Die Canister laufen auf den Knoten deiner Engine. Dienste wie Okta oder Slack verarbeiten zusätzlich Daten ausserhalb der Engine. Prüfe für jede Anbindung, was übertragen wird und wer darauf zugreifen kann.",
        ],
        [
          "Wie sichere ich die Apps?",
          "Vault erstellt und restauriert Snapshots pro Canister. Lege die Reihenfolge für zusammenhängende Apps fest und teste die Wiederherstellung. Die Snapshots ergeben keinen gemeinsamen Zeitpunkt für die ganze Suite.",
        ],
        [
          "Wie weit ist die Alpha?",
          "Prüfe vor dem Einsatz mit echten Daten Rollen, Upgrades, Ausfälle und die dokumentierten Einschränkungen. Die Apps haben eigene Versionsnummern. Phone ist bisher ein Konzept.",
        ],
      ],
      [
        [
          "Is Kebabstack an Open Cloud product?",
          "Kebabstack is an independent open-source project. Open Cloud provides an environment where you can run the apps on the Internet Computer.",
        ],
        [
          "Can I try it straight away?",
          "Yes. Clone the repository and run npm start from its root to try the local Hub preview. App responses are simulated. A pilot with live services requires a Cloud Engine.",
        ],
        [
          "Does everyone need a wallet?",
          "People can use passkeys for everyday Hub access. Okta and OpenTeam are optional. Your operations team funds the engine centrally.",
        ],
        [
          "How does Open Messaging work?",
          "Connect a support channel to Desk. Agents handle tickets internally and can reply publicly in the thread. Personal Hub notifications require a separate pairing with the Desk bot.",
        ],
        [
          "Where is my data stored?",
          "Canisters run on the nodes of your engine. Integrations such as Okta or Slack also process data outside the engine. Review each connection for what it sends and who has access.",
        ],
        [
          "How do backups work?",
          "Vault takes and restores snapshots per canister. Plan the order for connected apps and test recovery. The snapshots do not capture the whole suite at the same instant.",
        ],
        [
          "How mature is the alpha?",
          "Check permissions, upgrades, outages and documented limitations before using real data. Apps have independent version numbers. Phone is still a concept.",
        ],
      ],
    ),
    footerTag: t(
      "Offene IT-Tools für kleine Teams.",
      "Open-source IT tools for small teams.",
    ),
    footerStatus: "Public Alpha",
    footerLicense: t("MIT-Lizenz", "MIT licence"),
    footerVersion: "Website",
    footerPrivacy: t(
      "Ohne Tracking. Die Darstellungsoption bleibt in deinem Browser.",
      "No tracking. Your appearance preference stays in this browser.",
    ),
    backHome: t("Zur Startseite", "Back home"),
    notFound: t(
      "Diese Seite ist nicht verfügbar.",
      "This page is unavailable.",
    ),
  };
}
export const content = { de: copy("de"), en: copy("en") };
