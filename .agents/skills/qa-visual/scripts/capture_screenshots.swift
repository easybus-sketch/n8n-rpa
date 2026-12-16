import AppKit
import Foundation
import WebKit

struct CaptureSpec {
    let filename: String
    let width: CGFloat
    let minHeight: CGFloat
    let fullPage: Bool
    let setupJS: String?
}

final class VisualQACapturer: NSObject, WKNavigationDelegate {
    private let htmlURL: URL
    private let readAccessURL: URL
    private let outputDir: URL
    private let specs: [CaptureSpec]
    private var currentIndex = 0
    private var window: NSWindow!
    private var webView: WKWebView!
    private var hasFailure = false

    init(htmlURL: URL, outputDir: URL, specs: [CaptureSpec]) {
        self.htmlURL = htmlURL
        self.readAccessURL = htmlURL.deletingLastPathComponent()
        self.outputDir = outputDir
        self.specs = specs
        super.init()
    }

    func start() {
        let config = WKWebViewConfiguration()
        config.websiteDataStore = .nonPersistent()
        config.preferences.javaScriptCanOpenWindowsAutomatically = false
        let initialRect = NSRect(x: 0, y: 0, width: 1440, height: 900)
        webView = WKWebView(frame: initialRect, configuration: config)
        webView.navigationDelegate = self

        DispatchQueue.main.asyncAfter(deadline: .now() + 20.0) {
            fputs("ERRO: timeout ao aguardar renderização WebKit.\n", stderr)
            exit(1)
        }

        window = NSWindow(
            contentRect: initialRect,
            styleMask: [.borderless],
            backing: .buffered,
            defer: false
        )
        window.contentView = webView
        window.isReleasedWhenClosed = false
        window.backingType = .buffered

        runNext()
    }

    private func runNext() {
        guard currentIndex < specs.count else {
            NSApp.terminate(nil)
            exit(hasFailure ? 1 : 0)
        }

        let spec = specs[currentIndex]
        let rect = NSRect(x: 0, y: 0, width: spec.width, height: spec.minHeight)
        window.setContentSize(rect.size)
        webView.frame = rect
        webView.loadFileURL(htmlURL, allowingReadAccessTo: readAccessURL)
    }

    func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
        let spec = specs[currentIndex]
        DispatchQueue.main.asyncAfter(deadline: .now() + 0.35) {
            if let js = spec.setupJS, !js.isEmpty {
                webView.evaluateJavaScript(js) { _, _ in
                    DispatchQueue.main.asyncAfter(deadline: .now() + 0.25) {
                        self.measureAndCapture(spec: spec)
                    }
                }
            } else {
                self.measureAndCapture(spec: spec)
            }
        }
    }

    func webView(_ webView: WKWebView, didFail navigation: WKNavigation!, withError error: Error) {
        fputs("ERRO ao carregar página: \(error.localizedDescription)\n", stderr)
        hasFailure = true
        currentIndex += 1
        runNext()
    }

    private func measureAndCapture(spec: CaptureSpec) {
        let metricsJS = """
        (() => {
          const docEl = document.documentElement;
          const body = document.body;
          const rows = document.querySelectorAll('#departures-tbody tr').length;
          const tw = document.getElementById('table-wrapper');
          const tableOverflowX = tw ? (tw.scrollWidth > tw.clientWidth + 1) : false;
          return {
            clientWidth: docEl.clientWidth,
            scrollWidth: Math.max(docEl.scrollWidth, body ? body.scrollWidth : 0),
            scrollHeight: Math.max(docEl.scrollHeight, body ? body.scrollHeight : 0),
            rows: rows,
            tableOverflowX: tableOverflowX
          };
        })();
        """

        webView.evaluateJavaScript(metricsJS) { result, error in
            if let error = error {
                fputs("ERRO ao coletar métricas (\(spec.filename)): \(error.localizedDescription)\n", stderr)
                self.hasFailure = true
                self.currentIndex += 1
                self.runNext()
                return
            }

            let dict = result as? [String: Any] ?? [:]
            let clientWidth = (dict["clientWidth"] as? NSNumber)?.doubleValue ?? Double(spec.width)
            let scrollWidth = (dict["scrollWidth"] as? NSNumber)?.doubleValue ?? clientWidth
            let scrollHeight = (dict["scrollHeight"] as? NSNumber)?.doubleValue ?? Double(spec.minHeight)
            let rows = (dict["rows"] as? NSNumber)?.intValue ?? 0
            let tableOverflowX = (dict["tableOverflowX"] as? NSNumber)?.boolValue ?? false
            let overflowX = scrollWidth > (clientWidth + 1.0)

            let targetHeight = spec.fullPage
                ? max(spec.minHeight, CGFloat(ceil(scrollHeight)))
                : spec.minHeight

            let fullSize = NSSize(width: spec.width, height: targetHeight)
            self.window.setContentSize(fullSize)
            self.webView.frame = NSRect(origin: .zero, size: fullSize)

            DispatchQueue.main.asyncAfter(deadline: .now() + 0.30) {
                let snapshotConfig = WKSnapshotConfiguration()
                snapshotConfig.rect = CGRect(origin: .zero, size: fullSize)
                snapshotConfig.snapshotWidth = NSNumber(value: Double(spec.width))

                self.webView.takeSnapshot(with: snapshotConfig) { image, snapError in
                    if let snapError = snapError {
                        fputs("ERRO no snapshot (\(spec.filename)): \(snapError.localizedDescription)\n", stderr)
                        self.hasFailure = true
                    } else if let image = image,
                              let tiff = image.tiffRepresentation,
                              let bitmap = NSBitmapImageRep(data: tiff),
                              let pngData = bitmap.representation(using: .png, properties: [:]) {
                        let outURL = self.outputDir.appendingPathComponent(spec.filename)
                        do {
                            try pngData.write(to: outURL)
                            print("QA_SCREENSHOT file=\(spec.filename) width=\(Int(spec.width)) height=\(Int(targetHeight)) clientWidth=\(Int(clientWidth)) scrollWidth=\(Int(scrollWidth)) overflowX=\(overflowX) tableOverflowX=\(tableOverflowX) rows=\(rows) bytes=\(pngData.count)")
                        } catch {
                            fputs("ERRO ao salvar PNG (\(spec.filename)): \(error.localizedDescription)\n", stderr)
                            self.hasFailure = true
                        }
                    } else {
                        fputs("ERRO ao converter imagem PNG (\(spec.filename))\n", stderr)
                        self.hasFailure = true
                    }

                    if overflowX {
                        fputs("ALERTA: overflow horizontal detectado em \(spec.filename) (scrollWidth=\(Int(scrollWidth)) > clientWidth=\(Int(clientWidth)))\n", stderr)
                    }

                    self.currentIndex += 1
                    self.runNext()
                }
            }
        }
    }
}

let args = CommandLine.arguments
guard args.count >= 3 else {
    fputs("Uso: swift capture_screenshots.swift <caminho-index.html> <diretorio-saida>\n", stderr)
    exit(2)
}

let htmlPath = URL(fileURLWithPath: args[1]).standardizedFileURL
let outDir = URL(fileURLWithPath: args[2], isDirectory: true).standardizedFileURL

guard FileManager.default.fileExists(atPath: htmlPath.path) else {
    fputs("Arquivo HTML não encontrado: \(htmlPath.path)\n", stderr)
    exit(2)
}

try FileManager.default.createDirectory(at: outDir, withIntermediateDirectories: true)

let specs = [
    CaptureSpec(
        filename: "desktop-1440.png",
        width: 1440,
        minHeight: 900,
        fullPage: true,
        setupJS: nil
    ),
    CaptureSpec(
        filename: "mobile-390.png",
        width: 390,
        minHeight: 844,
        fullPage: true,
        setupJS: nil
    )
]

let app = NSApplication.shared
app.setActivationPolicy(.prohibited)

let capturer = VisualQACapturer(htmlURL: htmlPath, outputDir: outDir, specs: specs)
capturer.start()
app.run()
