import AppKit
import WebKit

@MainActor
enum Menu {
    static func zbuduj() -> NSMenu {
        let pasek = NSMenu()
        dodaj(pasek, "Halny", [
            pozycja("O grze Halny", #selector(NSApplication.orderFrontStandardAboutPanel(_:))),
            .separator(),
            pozycja("Ukryj Halny", #selector(NSApplication.hide(_:)), "h"),
            pozycja("Ukryj pozostałe", #selector(NSApplication.hideOtherApplications(_:)), "h", [.command, .option]),
            pozycja("Pokaż wszystkie", #selector(NSApplication.unhideAllApplications(_:))),
            .separator(),
            pozycja("Zakończ Halny", #selector(NSApplication.terminate(_:)), "q"),
        ])
        // bez tego menu nie dziala Cmd+C i Cmd+V w polach gry (imie, kod wiatru, wynik pomiaru)
        dodaj(pasek, "Edycja", [
            pozycja("Wytnij", #selector(NSText.cut(_:)), "x"),
            pozycja("Kopiuj", #selector(NSText.copy(_:)), "c"),
            pozycja("Wklej", #selector(NSText.paste(_:)), "v"),
            pozycja("Zaznacz wszystko", #selector(NSText.selectAll(_:)), "a"),
        ])
        dodaj(pasek, "Widok", [pozycja("Pełny ekran", #selector(NSWindow.toggleFullScreen(_:)), "f", [.command, .control])])
        let okna = dodaj(pasek, "Okno", [
            pozycja("Zminimalizuj", #selector(NSWindow.performMiniaturize(_:)), "m"),
            pozycja("Zamknij", #selector(NSWindow.performClose(_:)), "w"),
        ])
        NSApp.windowsMenu = okna
        return pasek
    }

    @discardableResult
    private static func dodaj(_ pasek: NSMenu, _ nazwa: String, _ pozycje: [NSMenuItem]) -> NSMenu {
        let menu = NSMenu(title: nazwa), miejsce = NSMenuItem()
        for p in pozycje { menu.addItem(p) }
        miejsce.submenu = menu
        pasek.addItem(miejsce)
        return menu
    }

    private static func pozycja(_ nazwa: String, _ akcja: Selector, _ klawisz: String = "", _ z: NSEvent.ModifierFlags = .command) -> NSMenuItem {
        let p = NSMenuItem(title: nazwa, action: akcja, keyEquivalent: klawisz)
        p.keyEquivalentModifierMask = z
        return p
    }
}
