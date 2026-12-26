import Foundation
import WebKit

/// Podaje grze pliki z aplikacji pod wlasnym adresem halny://gra/. Z file:// WebKit nie pozwolilby jej wczytac modulow, modelu ani tekstur.
@MainActor
final class Pliki: NSObject, WKURLSchemeHandler {
    static let schemat = "halny"
    /// Tu skrypt gra.sh kladzie zbudowana gre.
    static var gra: URL { (Bundle.main.resourceURL ?? Bundle.main.bundleURL).appendingPathComponent("gra", isDirectory: true) }

    private static let typy = [
        "html": "text/html; charset=utf-8", "js": "text/javascript; charset=utf-8", "css": "text/css; charset=utf-8", "json": "application/json",
        "webp": "image/webp", "png": "image/png", "jpg": "image/jpeg", "svg": "image/svg+xml", "woff2": "font/woff2",
        "glb": "model/gltf-binary", "mp3": "audio/mpeg", "ogg": "audio/ogg", "bin": "application/octet-stream",
    ]
    private let katalog: URL

    init(katalog: URL) { self.katalog = katalog.standardizedFileURL }

    /// Plik pod adresem albo nic, gdy go nie ma lub adres wychodzi poza katalog gry.
    func plik(_ adres: URL) -> URL? {
        let droga = adres.path.split(separator: "/").joined(separator: "/")
        let plik = katalog.appendingPathComponent(droga.isEmpty ? "index.html" : droga).standardizedFileURL
        guard plik.path.hasPrefix(katalog.path + "/") else { return nil }
        return plik
    }

    func webView(_ webView: WKWebView, start urlSchemeTask: WKURLSchemeTask) {
        guard let adres = urlSchemeTask.request.url else { return urlSchemeTask.didFailWithError(URLError(.badURL)) }
        guard let plik = plik(adres), let dane = try? Data(contentsOf: plik, options: .mappedIfSafe) else {
            if adres.lastPathComponent == "index.html" { return urlSchemeTask.didFailWithError(URLError(.fileDoesNotExist)) }
            return odpowiedz(urlSchemeTask, adres, 404, "text/plain", Data())
        }
        odpowiedz(urlSchemeTask, adres, 200, Self.typy[plik.pathExtension.lowercased()] ?? "application/octet-stream", dane)
    }
    func webView(_ webView: WKWebView, stop urlSchemeTask: WKURLSchemeTask) {} // odpowiadamy od razu, wiec nie ma czego przerywac

    private func odpowiedz(_ zadanie: WKURLSchemeTask, _ adres: URL, _ stan: Int, _ typ: String, _ dane: Data) {
        let naglowki = ["Content-Type": typ, "Content-Length": String(dane.count), "Access-Control-Allow-Origin": "*", "Cache-Control": "no-cache"]
        zadanie.didReceive(HTTPURLResponse(url: adres, statusCode: stan, httpVersion: "HTTP/1.1", headerFields: naglowki)!)
        zadanie.didReceive(dane)
        zadanie.didFinish()
    }
}
