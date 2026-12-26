import Foundation

/// Rekordy, ustawienia i zapisane skoki. Trzyma je aplikacja, bo pamiec strony WebKit moze kiedys wyczyscic.
final class Zapis {
    static let kanal = "zapis"
    static let kanalSkokow = "skoki"
    private let schowek = UserDefaults.standard

    var tresc: String? {
        get { schowek.string(forKey: "zapis") }
        set { schowek.set(newValue, forKey: "zapis") }
    }
    /// Moje skoki: ruchy, z ktorych gra liczy powtorke (src/game/skoki.js).
    var skoki: String? {
        get { schowek.string(forKey: "skoki") }
        set { schowek.set(newValue, forKey: "skoki") }
    }
    /// Gracz wyszedl z pelnego ekranu, wiec nastepnym razem gra otwiera sie w oknie.
    var wOknie: Bool {
        get { schowek.bool(forKey: "wOknie") }
        set { schowek.set(newValue, forKey: "wOknie") }
    }

    /// window.__APLIKACJA mowi grze, ze ma caly komputer dla siebie (jakosc Ultra), i niesie zapis oraz liste skokow.
    var skrypt: String {
        let dane = (try? JSONEncoder().encode(["zapis": tresc, "skoki": skoki])).flatMap { String(data: $0, encoding: .utf8) } ?? "{}"
        return "window.__APLIKACJA = \(dane);"
    }
}
