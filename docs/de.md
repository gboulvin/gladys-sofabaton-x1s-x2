# Sofabaton X1S / X2

Steuern Sie Ihre universellen Sofabaton X1S / X2-Fernbedienungen lokal über Gladys.

## Installation

1. Öffnen Sie in Gladys **Integrationen** und dann den Store für externe Integrationen.
2. Suchen Sie **Sofabaton X1S / X2** und klicken Sie auf **Installieren**.
3. Warten Sie, bis der Container gestartet ist.

## Konfiguration

Geben Sie die **IP-Adresse des Hubs** und die **Adresse des Rechners, auf dem Gladys läuft**, ein. Der Hub nimmt keine Verbindungen an: Die Integration bittet ihn per UDP (Port 8102), sich zurückzuverbinden, und der Hub verbindet sich dann mit dem **Abhörport** (TCP 8100). Der Container muss für den Hub auf diesem Port erreichbar sein (Host-Netzwerk oder veröffentlichter Port). Mit **Verbindung testen** prüfen Sie das.

## Verwendung

Nach der Verbindung erscheint der Hub im Reiter Erkennung als **Sofabaton hub**: ein Schalter pro Aktivität (ein = starten, aus = beenden, der Zustand folgt dem Hub) und eine Taste **Power off**. Es wird nur ein Hub unterstützt.

## Szenen und Dashboards

- **Auslöser**: _Aktivität geändert_ (Filter nach Name; Variablen: activity, activity_id, previous_activity, running) und _Hub-Verbindung geändert_.
- **Aktionen**: _Aktivität starten_ (Name oder ID), _Alles ausschalten_, _Befehl senden_ (Geräte-ID und Tastencode, 0 bis 255).
- **Widget** _Sofabaton-Hub_: Verbindung, laufende Aktivität und eine Ausschalt-Taste.

## Bekannte Einschränkung

Das Protokoll wurde nach Community-Dokumentation ohne Zugriff auf einen Hub geschrieben: Opcodes und Nutzdaten (`src/hub/protocol.js`) müssen nach einem Mitschnitt an einem echten X1S / X2 eventuell angepasst werden. Bitte melden Sie Ihre Beobachtungen.

## Hilfe

Eine Frage oder ein Problem? Fragen Sie im [Forum der Gladys-Community](https://community.gladysassistant.com) oder eröffnen Sie ein Issue im [GitHub-Repository](https://github.com/gboulvin/gladys-sofabaton-x1s-x2/issues).
