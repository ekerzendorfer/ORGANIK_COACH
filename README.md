# QUANTEN- & PSE-COACH Mobile (v1.1)

**Mobile-First Progressive Web App (PWA) für den Chemieunterricht (SEK 1 & SEK 2) – verbindet die Stellung im Periodensystem direkt mit Schalenmodell, Orbital-Kästchen, Quantenzahlen und chemischer Wertigkeit.**

🔗 **Live-App:** <https://ekerzendorfer.github.io/QUANTENCOACH_MOBILE/>

---

## Überblick & Didaktisches Konzept

**QUANTEN-COACH Mobile** übersetzt das abstrakte Atom- und Orbitalmodell in ein einhändig bedienbares Smartphone-Training – als direktes Schwester-Tool zum [SALZ-COACH Mobile](https://ekerzendorfer.github.io/SALZCOACH_MOBILE/).

- **Kontextuelles Mini-PSE statt Zoom-Gefummel:** Bei Hauptgruppenelementen erscheint ein kompaktes 8-Spalten-Raster (Perioden 1–4); bei Übergangsmetallen zoomt die Ansicht gezielt in das 4.-Perioden-$d$-Block-Band ($\text{K}/\text{Ca}$ + $\text{Sc}$–$\text{Zn}$).
- **Fokus auf Valenzelektronen & Wertigkeit:** Innere Schalen werden als Edelgaskern (`[He]`, `[Ne]`, `[Ar]`) kompaktiert, sodass der Blick auf die Valenzorbitale und die daraus resultierende chemische Wertigkeit bzw. Ionenladung gerichtet bleibt.
- **Datenschutzfreundlich & 100 % offline:** Kein Login, kein Server, keine laufenden API-Kosten. Alle Lernstände bleiben lokal im Browser (`localStorage`).

---

## Funktionen im Detail

### 1. Drei strikt getrennte Schwierigkeitsstufen

- **Stufe 1 – SEK 1 Basis:** Hauptgruppenelemente ($Z = 1\text{–}20$), interaktives Bohr'sches Schalenmodell (K, L, M, N), 8-Spalten-Mini-PSE und Ableitung der typischen Ionenladung / Wertigkeit (ohne Orbital-Vokabular).
- **Stufe 2 – SEK 2 Basis:** Elemente $Z = 1\text{–}36$ (ohne Cr/Cu-Ausnahmen), Edelgaskern-Kompaktierung, farbcodierte Valenz-Orbitalkästchen ($s$ = Indigo, $p$ = Teal, $d$ = Bernstein) und Wertigkeits-Brücke.
- **Stufe 3 – SEK 2 Experte:** Quantenzahlen-Codeknacker ($n, l, m_l, m_s$), Aufbau-Ausnahmen ($\text{Cr}$, $\text{Cu}$) sowie Übergangsmetall-Kationen ($\text{Fe}^{2+}, \text{Fe}^{3+}, \text{Cu}^+, \text{Cu}^{2+}, \text{Zn}^{2+}, \text{Mn}^{2+}, \text{Cr}^{3+}$).

### 2. Vier Übungsmodi

- **Aufbau & Besetzen:** Interaktives Befüllen von Bohr-Schalen (Stufe 1) bzw. Valenz-Orbitalkästchen (Stufe 2 & 3) mit **schwebender Orbitalform-Vorschau** (schematische SVG-Skizzen für $s$-, $p$- und $d$-Orbitale inkl. $3d_{z^2}$-Torus, Wellenfunktions-Phasen und Quantenzahlen).
- **PSE- & Wertigkeits-Brücke:** Rückwärts-Diagnose – aus einer gegebenen Elektronenbesetzung wird das Element direkt im Mini-PSE angetippt und die typische Wertigkeit bestimmt.
- **Quanten-Code & Fehlersuche:** Swipe-Karten mit **Anti-Rate-Check** (konkreten Regelverstoß benennen: *Pauli*, *Hund* oder *Aufbauprinzip*) sowie in Stufe 3 der **Quantenzahlen-Codeknacker** für ein markiertes Elektron.
- **Misch-Modus:** Kombiniert alle Modi der gewählten Stufe abwechselnd.

### 3. Präzise Fehlerdiagnose, Duell & Lehrkraft-Presets

- **Deterministische Regeldiagnose:** Erkennt gezielt Verstöße gegen das Pauli-Prinzip, die Hund'sche Regel, die $4s/3d$-Reihenfolge, Übergangsmetall-Ionisation ($4s$ vor $3d$ leeren!), Aufbau-Ausnahmen sowie ungültige Quantenzahlen-Sätze.
- **Spielmodi & Lernstand:** *Freies Training*, *90s-Sprint*, *3-Leben-Survival*, Spickzettel per Buch-Icon/Long-Press, lokaler **Schwächen**-Speicher und **Ränge**.
- **Klassen-Duell (Tab „Duell“):** Ein kurzer Seed-Code (z. B. `Q2-3649`) erzeugt auf allen Geräten **exakt dieselben 15 Aufgaben in derselben Reihenfolge** – fairer Klassen-Wettbewerb komplett ohne Server.
- **Lehrkraft-Preset (Zahnrad-Menü):** Stufe, Modus und optionaler Fokus (*Alle*, *Nur Hauptgruppen*, *Nur d-Block*, *Nur Kationen*) lassen sich als Direktlink oder offline gerenderter QR-Code fürs Arbeitsblatt oder Moodle teilen.

---

## Installation am Smartphone (PWA)

1. App im Browser öffnen: <https://ekerzendorfer.github.io/QUANTENCOACH_MOBILE/>
2. **Android (Chrome):** Rechts oben auf **⋮** $\rightarrow$ **Zum Startbildschirm hinzufügen** $\rightarrow$ **Installieren**.
3. **iPhone (Safari):** Unten auf **Teilen** $\rightarrow$ **Zum Home-Bildschirm**.

---

## Technik & Anpassung

- **Stack:** Vite, React, TypeScript, Tailwind CSS, PWA (`manifest.json` + Service Worker).
- **Datenbasis:** Alle 36 Elemente ($Z = 1\text{–}36$), Schalenbesetzungen, Valenzorbitale, Wertigkeits-Hinweise und Kationen-Aufgaben liegen zentral in `public/elements_db.json`.
- **Deployment:** Automatisches Build & Hosting über GitHub Actions (`.github/workflows/deploy.yml`) auf GitHub Pages.

### Lokale Entwicklung (optional)

```bash
npm install --legacy-peer-deps
npm run dev
```

---

## Einsatz im Unterricht

Entwickelt für den Chemieunterricht (SEK 1 / SEK 2). Feedback und Unterrichtserfahrungen sind jederzeit willkommen.
