# 🧪 ORGANIK-COACH (`v1.0`)

**Mobile-First Web-App (PWA) für den Chemieunterricht (SEK 2 – vom Einstieg bis zur Matura & Studienbrücke)** zum interaktiven Training von Skelettformeln, funktionellen Gruppen, Hauptketten-Erkennung, IUPAC-Nomenklatur, Biochemie-Prioritäten, Isomerie und Chiralität (CIP / *R,S*).

🚀 **Direkt im Browser oder als App starten:**  
👉 **[https://ekerzendorfer.github.io/ORGANIK_COACH/](https://ekerzendorfer.github.io/ORGANIK_COACH/)**

*100 % kostenlos · keine Registrierung · 100 % offlinefähig · keine KI-API-Kosten · DSGVO-konform (alle Lernstände bleiben ausschließlich lokal am Gerät).*

---

## 🌟 Didaktische Highlights

* **Deterministischer SVG-Skelettformel-Renderer (`MoleculeCanvas`):** Alle Moleküle werden aus exakt verifizierten Koordinaten (60°/120°-Zickzack- und Sechsring-Geometrie, 180°-Alkine, Keil-/Strichbindungen) gestochen scharf gerendert – komplett ohne fehleranfällige Laufzeit-KI.
* **Skelett-Röntgenbrille („C & H“):** Ein Tipp blendet an jedem Knick der Skelettformel automatisch alle impliziten Kohlenstoff- und Wasserstoffatome (`CH₃`, `CH₂`, `CH`, `C`) ein – die ideale Brücke von der Halbstruktur- zur Skelettformel.
* **Organik trifft Biochemie (Studienbrücke):** Ab Stufe 3 verknüpft die App klassische IUPAC-Nomenklatur direkt mit zentralen Molekülen aus Stoffwechsel und Proteinchemie (Aminosäuren, Gly-Ala-Dipeptid, Hydroxysäuren, Citronensäure, Triosen, Fumarsäure/Maleinsäure) und zeigt nach dem Prüfen das jeweilige **Fachwelt-/Biochemie-Badge**.
* **Echte Schularbeits- & Studien-Fallen statt bloßem Raten:** Eingebaute Stolperfallen wie geknickte Hauptketten (*3-Methylhexan*), fünfbindiger Kohlenstoff (*„Texas-Carbon“*), Anti-Zerlegung (*Carboxyl ≠ Keton + Alkohol*, *Ester ≠ Keton + Ether*, *Amid/Peptid ≠ Keton + Amin*, *Phenol ≠ Alkohol*), achirale Symmetrie-Fallen (*Glycin*, *Citronensäure*), **L-Cystein als `(R)`-Ausnahme** sowie die **Priorität-4-vorne-Falle** (*L-Äpfelsäure*).

---

## 🎯 Didaktischer Stufenaufbau

| Stufe | Zielgruppe | Stoffumfang & Fokus |
| :--- | :--- | :--- |
| **Stufe 1 · Basis** *(16 Moleküle)* | SEK 2 Einstieg | Alkane, Alkene, Alkine (C₁–C₇), einfach verzweigt (inkl. geknickter Kettenfalle & linearem Alkin), Grundgruppen (`−Cl`/`−Br`, `−OH`, `−CHO`, `>C=O`, `−COOH`) inkl. `C₁`-Sonderfällen (*Methanal*, *Ameisensäure*) |
| **Stufe 2 · Kernstoff** *(21 Moleküle)* | Oberstufe (Kernstoff) | Mehrfachsubstituenten (`di-`/`tri-`), Alphabet-Regel, Doppelbindungs-/Hauptgruppen-Vorrang, mehrwertige Alkohole (*Glykol*, *Glycerol*), **Ether**, **Ester**, **Amine**, **Amide** (*N-Methylethanamid* als Peptid-Minimalmodell) sowie **Sechsringe & Aromaten** (*Cyclohexan*, *Cyclohexanol*, *Benzol*, *Phenol*, *Benzoesäure*) |
| **Stufe 3 · Biochemie & Stereochemie** *(18 Moleküle)* | Vertiefung, Matura & Studienbrücke | Polyfunktionelle Leitmoleküle & Prioritäten (`-säure > -al > -on > -ol > -amin`), Aminosäuren (*Glycin*, *L-Alanin*, *L-Serin*, *L-Cystein*, *L-Asparaginsäure*, *L-Phenylalanin*), *Gly-Ala-Dipeptid*, *L-Milchsäure*, *Brenztraubensäure*, *L-Äpfelsäure*, *Citronensäure*, *D-Glycerinaldehyd*, *Dihydroxyaceton*, *Salicylsäure*, *Fumarsäure*/*Maleinsäure*, *(Z)-2-Chlorbut-2-en*; **Isomerie** & **Chiralität / CIP (R,S)** (max. 1 Chiralitätszentrum) |

---

## 🧩 Die Übungsmodi

1. **Gruppen-Radar (Erkennen & Abgrenzen):**  
   Funktionelle Gruppen direkt in der Skelettformel antippen oder hervorgehobene Gruppen benennen – mit präziser **Anti-Zerlegungs-Diagnose** (z. B. Carboxyl, Ester, Amid/Peptid, Phenol).
2. **Ketten-Trace & Nummerierung (Daumen-Interaktion):**  
   * *Schritt 1:* Die längste durchgehende Kohlenstoffkette direkt am Display antippen oder mit dem Finger abfahren (Hauptkette leuchtet **Indigo**, Seitenketten **Bernstein**).
   * *Schritt 2:* Kettenende **`A`** oder **`B`** als C-1 antippen und sofort den kleinstmöglichen Lokantensatz bzw. Hauptgruppen-Vorrang prüfen. *(Ring- und C₁-Moleküle werden automatisch übersprungen.)*
3. **IUPAC-Wort-Baukasten (Struktur → Name):**  
   Zusammensetzen des systematischen Namens aus farbcodierten, kuratierten Wort-Chips – ganz ohne fehleranfällige Smartphone-Tastatur, mit gezielten didaktischen Ablenkern und direkter Regel-Erklärung.
4. **Fehlersuche, Isomerie & Chiralität (Stufenabhängiger Mix):**  
   * *Fehlersuche-Swipe (16 Karten):* Behauptungen per Wischen/Tippen prüfen und bei „Falsch“ im **Anti-Rate-Check** die exakte Fehlerkategorie (*Kette*, *Nummerierung*, *Syntax/Alphabet*, *Funktionsgruppe*, *Bindigkeit*, *Stereo*) wählen.
   * *Isomerie-Detektor (13 Paare):* Zwei übereinander dargestellte Skelettformeln vergleichen – **Identisch**, **Konstitutionsisomere**, **E/Z-Isomere** oder **Enantiomere**.
   * *Chiralitäts-Scanner (Stufe 3):* Das Chiralitätszentrum direkt im Skelett antippen oder bewusst **„Kein Chiralitätszentrum (achiral)“** erkennen (*Glycin*, *Citronensäure*, *Brenztraubensäure*).
   * *Zweistufiges CIP- & (R)/(S)-Training (Stufe 3):* Kein 50:50-Raten – zuerst alle 4 Substituenten nach CIP-Priorität (`1` bis `4`) ordnen, erst danach anhand des Drehsinns und der Keil-/Strichbindung **`(R)`** oder **`(S)`** bestimmen.
5. **Misch-Modus:**  
   Kombiniert alle freigeschalteten Modi der gewählten Stufe abwechslungsreich in einer Trainingseinheit.

---

## 🏫 Funktionen für den Unterrichtseinsatz

* **Spielmodi:** *Freies Training*, *90s-Sprint* (mit Combo-Multiplikator ×1 bis ×4) und *3-Leben-Survival*.
* **Serverloses Klassen-Duell (Tab „Duell“):** Ein kurzer Seed-Code (z. B. `O2-4918`) generiert auf allen Smartphones deterministisch exakt dieselben 15 gemischten Aufgaben in derselben Reihenfolge – ganz ohne Server, Konto oder Login.
* **Lehrkraft-Preset & Offline-QR-Code (Zahnrad-Menü):** Konfiguriere Stufe (1–3), Modus und optionalen Fokus-Tag (*Alle der Stufe*, *Nur Ringe & Aromaten*, *Biochemie & Prioritäten*, *Isomerie*, *Chiralität & CIP (R/S)*) und erzeuge direkt offline einen Direktlink samt QR-Code für Arbeitsblätter, Beamer oder Moodle.
* **Schwächen-Tracker & Ränge (Tabs „Schwächen“ & „Ränge“):** Problem-Moleküle und Fehlerkategorien (*Kettenfindung*, *Nummerierung*, *Gruppen-Abgrenzung*, *IUPAC-Regeln*, *Isomerie*, *CIP / Chiralität*) werden lokal gespeichert und lassen sich gezielt nachtrainieren.
* **Mobile-First No-Scroll-Design:** Einhändige Hochformat-Bedienung (`h-dvh`), fixierte Aktionsleiste am unteren Rand, heller Standard-Modus sowie Dark Mode.

---

## 📱 Als App am Smartphone installieren (PWA)

* **Android (Google Chrome):** Live-Link in Chrome öffnen → Menü (**⋮**) → **Zum Startbildschirm hinzufügen** → **Installieren** *(nicht „Verknüpfung erstellen“, damit die App im Vollbild ohne Adressleiste läuft)*.
* **iOS (Safari):** Live-Link in Safari öffnen → Teilen-Symbol → **Zum Home-Bildschirm**.

Nach dem ersten Aufruf läuft der **ORGANIK-COACH** vollständig offline.

---

## 🛠️ Technik, Datenbank & lokale Entwicklung

* **Stack:** React, TypeScript, Vite, Tailwind CSS, deterministisches Inline-SVG, Service Worker (`public/sw.js`), Web App Manifest (`public/manifest.json`).
* **Geprüfte Datenbasis:** [`public/molecules_db.json`](public/molecules_db.json) enthält **55 Hauptmoleküle**, **11 Partner-Moleküle**, **14 funktionelle Gruppen**, **13 Isomerie-Paare** und **16 Fehlersuche-Karten**. Alle Valenzen, Summenformeln, Bindungsgeometrien und 3D-Chiralitätszentren `(R)`/`(S)` sind automatisiert verifiziert. Das Datenmodell (`chiralCenters: []`, freie `tags`) ist für spätere Erweiterungen (z. B. 2+ Chiralitätszentren / Diastereomere) vorbereitet.
* **GitHub-Pages-Deployment:** Relatives Routing (`base: './'` in `vite.config.ts`) und automatischer Build über `.github/workflows/deploy.yml` (Node 22 + `npm install --legacy-peer-deps`).

```bash
# Abhängigkeiten installieren
npm install --legacy-peer-deps

# Lokalen Entwicklungsserver starten
npm run dev

# Produktions-Build erstellen (Ausgabe in ./dist)
npm run build
```

---

## 🔗 Teil der mobilen Chemie-App-Suite

* **[SALZ-COACH](https://ekerzendorfer.github.io/SALZCOACH_MOBILE/)** – Formeln & Nomenklatur anorganischer Salze
* **[QUANTEN-COACH](https://ekerzendorfer.github.io/QUANTENCOACH_MOBILE/)** – Schalen, Orbitale, Quantenzahlen & PSE-Brücke
* **[ORGANIK-COACH](https://ekerzendorfer.github.io/ORGANIK_COACH/)** – Skelettformeln, Gruppen, IUPAC, Biochemie & Stereochemie
* Direktbrücke zur Biochemie: **[PROTEINLABOR](https://ekerzendorfer.github.io/PROTEINLABOR/)**
* Weitere kostenlose Chemie-Lernapps & Materialien: **[CHEMIE_KI_LINKS](https://ekerzendorfer.github.io/CHEMIE_KI_LINKS/)**

---

## 📄 Lizenz & Autor

Entwickelt von **Mag. Erich Kerzendorfer** für den offenen Einsatz im Chemieunterricht.  
Rückmeldungen, Fehlerberichte und didaktische Anregungen sind jederzeit willkommen!
