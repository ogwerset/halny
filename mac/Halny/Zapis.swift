import Foundation

/// Rekordy i ustawienia. Trzyma je aplikacja, bo pamiec strony WebKit moze kiedys wyczyscic.
final class Zapis {
    static let kanal = "zapis"
    private let schowek = UserDefaults.standard

    var tresc: String? {
        get { schowek.string(forKey: "zapis") }
        set { schowek.set(newValue, forKey: "zapis") }
    }
    /// Gracz wyszedl z pelnego ekranu, wiec nastepnym razem gra otwiera sie w oknie.
    var wOknie: Bool {
        get { schowek.bool(forKey: "wOknie") }
        set { schowek.set(newValue, forKey: "wOknie") }
    }

    /// window.__APLIKACJA mowi grze, ze ma caly komputer dla siebie (jakosc Ultra), i niesie zapis.
    var skrypt: String {
        let dane = (try? JSONEncoder().encode(["zapis": tresc])).flatMap { String(data: $0, encoding: .utf8) } ?? "{}"
        return "window.__APLIKACJA = \(dane);"
    }
}
