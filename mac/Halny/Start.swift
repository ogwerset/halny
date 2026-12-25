import AppKit

@main
@MainActor
enum Start {
    private static let gra = Aplikacja() // NSApplication trzyma delegata slabo, wiec ktos musi go trzymac mocno

    static func main() {
        let app = NSApplication.shared
        app.delegate = gra
        app.setActivationPolicy(.regular)
        app.run()
    }
}
