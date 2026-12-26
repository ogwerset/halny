import AppKit
import WebKit

/// Halny na Maca: jedno okno, a w nim gra z katalogu Resources/gra rysowana przez WebKit na Metalu.
@MainActor
final class Aplikacja: NSObject, NSApplicationDelegate, NSWindowDelegate, WKNavigationDelegate, WKScriptMessageHandler, WKDownloadDelegate {
    private static let start = URL(string: "\(Pliki.schemat)://gra/index.html")!
    private let zapis = Zapis()
    private var okno: Okno!
    private var widok: Widok!
    private var skupienie: NSObjectProtocol?

    func applicationDidFinishLaunching(_ notification: Notification) {
        NSApp.mainMenu = Menu.zbuduj()

        let opis = WKWebViewConfiguration()
        opis.setURLSchemeHandler(Pliki(katalog: Pliki.gra), forURLScheme: Pliki.schemat)
        opis.mediaTypesRequiringUserActionForPlayback = []
        opis.suppressesIncrementalRendering = false
        opis.userContentController.add(self, name: Zapis.kanal)
        opis.userContentController.add(self, name: Zapis.kanalSkokow)

        widok = Widok(frame: .zero, configuration: opis)
        widok.navigationDelegate = self
        widok.underPageBackgroundColor = .black
        if widok.responds(to: Selector(("_setDrawsBackground:"))) { widok.setValue(false, forKey: "drawsBackground") } // inaczej WebKit do pierwszej klatki swieci biala kartka
        widok.allowsMagnification = false
        #if DEBUG
        if #available(macOS 13.3, *) { widok.isInspectable = true }
        #endif

        okno = Okno(contentRect: NSRect(x: 0, y: 0, width: 1440, height: 900), styleMask: [.titled, .closable, .miniaturizable, .resizable], backing: .buffered, defer: false)
        okno.title = "Halny"
        okno.backgroundColor = .black
        okno.minSize = NSSize(width: 960, height: 600)
        okno.collectionBehavior = [.fullScreenPrimary]
        okno.isReleasedWhenClosed = false
        okno.delegate = self
        okno.contentView = widok
        okno.center()
        okno.setFrameAutosaveName("Halny")
        okno.makeKeyAndOrderFront(nil)
        okno.makeFirstResponder(widok)
        NSApp.activate(ignoringOtherApps: true)
        if !zapis.wOknie { okno.toggleFullScreen(nil) }

        wczytaj()
    }

    func applicationShouldTerminateAfterLastWindowClosed(_ sender: NSApplication) -> Bool { true }
    func applicationSupportsSecureRestorableState(_ app: NSApplication) -> Bool { true }

    // Ekran nie gasnie, a system nie oszczedza na grze, dopoki jest na wierzchu.
    func applicationDidBecomeActive(_ notification: Notification) {
        guard skupienie == nil else { return }
        skupienie = ProcessInfo.processInfo.beginActivity(options: [.userInitiated, .idleDisplaySleepDisabled], reason: "Skok trwa")
    }
    func applicationDidResignActive(_ notification: Notification) {
        if let skupienie { ProcessInfo.processInfo.endActivity(skupienie) }
        skupienie = nil
    }

    func windowDidEnterFullScreen(_ notification: Notification) { zapis.wOknie = false; okno.makeFirstResponder(widok) }
    func windowDidExitFullScreen(_ notification: Notification) { zapis.wOknie = true; okno.makeFirstResponder(widok) }

    /// Gra dostaje swoj zapis, zanim ruszy pierwszy skrypt strony (src/game/store.js).
    private func wczytaj() {
        let skrypty = widok.configuration.userContentController
        skrypty.removeAllUserScripts()
        skrypty.addUserScript(WKUserScript(source: zapis.skrypt, injectionTime: .atDocumentStart, forMainFrameOnly: true))
        widok.load(URLRequest(url: Self.start))
    }

    func userContentController(_ userContentController: WKUserContentController, didReceive message: WKScriptMessage) {
        guard let tresc = message.body as? String else { return }
        if message.name == Zapis.kanalSkokow { zapis.skoki = tresc } else { zapis.tresc = tresc }
    }

    /// Karta padla (np. brak pamieci): gra wstaje od nowa z ostatnim zapisem.
    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) { wczytaj() }

    /// Okno pokazuje tylko gre, zadnych stron z sieci. Film z powtorki (src/game/film.js) to plik do zapisania.
    func webView(_ webView: WKWebView, decidePolicyFor navigationAction: WKNavigationAction) async -> WKNavigationActionPolicy {
        if navigationAction.shouldPerformDownload { return .download }
        return navigationAction.request.url?.scheme == Pliki.schemat ? .allow : .cancel
    }

    func webView(_ webView: WKWebView, navigationAction: WKNavigationAction, didBecome download: WKDownload) { download.delegate = self }

    /// Gracz wybiera miejsce na film. Zgode na zastapienie starego pliku daje okno zapisu, a WebKit sam by go nie nadpisal.
    func download(_ download: WKDownload, decideDestinationUsing response: URLResponse, suggestedFilename: String) async -> URL? {
        let panel = NSSavePanel()
        panel.nameFieldStringValue = suggestedFilename
        panel.directoryURL = FileManager.default.urls(for: .downloadsDirectory, in: .userDomainMask).first
        guard await panel.beginSheetModal(for: okno) == .OK, let cel = panel.url else { return nil }
        try? FileManager.default.removeItem(at: cel)
        return cel
    }
    func download(_ download: WKDownload, didFailWithError error: Error, resumeData: Data?) {
        if (error as? URLError)?.code == .cancelled { return }
        let alert = NSAlert()
        alert.messageText = "Film się nie zapisał"
        alert.informativeText = error.localizedDescription
        alert.runModal()
    }

    func webView(_ webView: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!, withError error: Error) {
        let alert = NSAlert()
        alert.messageText = "Gra się nie wczytała"
        alert.informativeText = error.localizedDescription
        alert.runModal()
    }
}

/// Okno, ktore nie piszczy przy klawiszach gry i chowa kursor, gdy grasz z klawiatury.
final class Okno: NSWindow {
    override func noResponder(for eventSelector: Selector) {
        if eventSelector != #selector(NSResponder.keyDown(with:)) { super.noResponder(for: eventSelector) }
    }
    override func sendEvent(_ event: NSEvent) {
        if event.type == .keyDown { NSCursor.setHiddenUntilMouseMoves(true) }
        super.sendEvent(event)
    }
}

/// Strona bez menu pod prawym przyciskiem (Odswiez, Wstecz): to gra, nie przegladarka.
final class Widok: WKWebView {
    override func willOpenMenu(_ menu: NSMenu, with event: NSEvent) { menu.removeAllItems() }
}
