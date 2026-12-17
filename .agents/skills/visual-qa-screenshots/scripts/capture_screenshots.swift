import AppKit
import Foundation
import WebKit

struct CaptureSpec {
    let filename: String
    let label: String
    let width: CGFloat
    let minHeight: CGFloat
    let fullPage: Bool
    let testKeyboardFocus: Bool
    let testResizeFocus: Bool
    let testLogoutFlow: Bool
    let setupJS: String?
    let expectedModule: String
    let expectedMobileNavOpen: Bool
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
    private var reports: [[String: Any]] = []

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

        DispatchQueue.main.asyncAfter(deadline: .now() + 90.0) {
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
            writeJSONReport()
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
        DispatchQueue.main.asyncAfter(deadline: .now() + 0.30) {
            if let setupJS = spec.setupJS {
                webView.evaluateJavaScript(setupJS) { _, error in
                    if let error = error {
                        fputs("ERRO no setupJS (\(spec.filename)): \(error.localizedDescription)\n", stderr)
                        self.hasFailure = true
                    }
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
          const clientWidth = docEl.clientWidth;
          const scrollWidth = Math.max(docEl.scrollWidth, body ? body.scrollWidth : 0);
          const scrollHeight = Math.max(docEl.scrollHeight, body ? body.scrollHeight : 0);
          const departures = document.querySelectorAll('[data-departure-id]').length;
          const loginView = document.getElementById('login-view');
          const loginVisible = Boolean(loginView && !loginView.hidden);
          const visibleModuleEl = Array.from(document.querySelectorAll('[data-module-view]')).find((el) => !el.hidden);
          const activeModule = loginVisible ? 'login' : (visibleModuleEl ? visibleModuleEl.getAttribute('data-module-view') : '');
          const logoutBtn = document.getElementById('logout-btn');
          const logoutRect = logoutBtn && !loginVisible ? logoutBtn.getBoundingClientRect() : null;
          const logoutBtnVisible = Boolean(logoutRect && logoutRect.width > 0 && logoutRect.height > 0);
          const rawSession = window.localStorage ? window.localStorage.getItem('central_pier_demo_session_v1') : null;
          const sessionHasPassword = Boolean(rawSession && (rawSession.indexOf('demo-pier-2026') !== -1 || rawSession.indexOf('password') !== -1));
          const mobileDrawer = document.getElementById('mobile-nav-drawer');
          const mobileNavOpen = Boolean(mobileDrawer && !mobileDrawer.hidden);
          const sidebarEl = document.querySelector('.app-sidebar');
          const sidebarWidth = sidebarEl ? Math.round(sidebarEl.getBoundingClientRect().width) : 0;
          const bodyBg = body ? window.getComputedStyle(body).backgroundColor : '';
          const sidebarBg = sidebarEl ? window.getComputedStyle(sidebarEl).backgroundColor : '';
          const firstNavItem = document.querySelector('#sidebar-nav .nav-item');
          const navFontSize = firstNavItem ? parseFloat(window.getComputedStyle(firstNavItem).fontSize) || 0 : 0;
          const firstNavSvg = document.querySelector('#sidebar-nav .nav-item__icon svg');
          const navIconSize = firstNavSvg ? Math.round(firstNavSvg.getBoundingClientRect().width) : 0;
          let navItemsOverflow = false;
          if (sidebarWidth > 0) {
            const navLabels = document.querySelectorAll('#sidebar-nav .nav-item__label');
            for (let n = 0; n < navLabels.length; n += 1) {
              const lbl = navLabels[n];
              if (lbl.scrollWidth > lbl.clientWidth + 1) {
                navItemsOverflow = true;
                break;
              }
            }
          }
          const offendingElements = [];
          const all = document.querySelectorAll('*');
          for (let i = 0; i < all.length; i += 1) {
            const el = all[i];
            const style = window.getComputedStyle(el);
            if (style.display === 'none' || style.visibility === 'hidden') continue;
            if (el.classList && (el.classList.contains('skip-link') || el.classList.contains('sr-only'))) continue;
            const rect = el.getBoundingClientRect();
            if (rect.width === 0 || rect.height === 0) continue;
            if (rect.right > clientWidth + 1.5 || rect.left < -1.5) {
              const idPart = el.id ? '#' + el.id : '';
              const clsPart = typeof el.className === 'string' && el.className.trim()
                ? '.' + el.className.trim().split(/\\s+/).slice(0, 2).join('.')
                : '';
              offendingElements.push({
                selector: el.tagName.toLowerCase() + idPart + clsPart,
                left: Math.round(rect.left * 10) / 10,
                right: Math.round(rect.right * 10) / 10,
                clientWidth: clientWidth
              });
              if (offendingElements.length >= 10) break;
            }
          }
          return {
            clientWidth: clientWidth,
            scrollWidth: scrollWidth,
            scrollHeight: scrollHeight,
            departures: departures,
            activeModule: activeModule,
            logoutBtnVisible: logoutBtnVisible,
            sessionHasPassword: sessionHasPassword,
            mobileNavOpen: mobileNavOpen,
            sidebarWidth: sidebarWidth,
            bodyBg: bodyBg,
            sidebarBg: sidebarBg,
            navFontSize: navFontSize,
            navIconSize: navIconSize,
            navItemsOverflow: navItemsOverflow,
            offendingElements: offendingElements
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
            let departures = (dict["departures"] as? NSNumber)?.intValue ?? 0
            let activeModule = dict["activeModule"] as? String ?? ""
            let logoutBtnVisible = (dict["logoutBtnVisible"] as? NSNumber)?.boolValue ?? false
            let sessionHasPassword = (dict["sessionHasPassword"] as? NSNumber)?.boolValue ?? false
            let mobileNavOpen = (dict["mobileNavOpen"] as? NSNumber)?.boolValue ?? false
            let sidebarWidth = (dict["sidebarWidth"] as? NSNumber)?.intValue ?? 0
            let bodyBg = dict["bodyBg"] as? String ?? ""
            let sidebarBg = dict["sidebarBg"] as? String ?? ""
            let navFontSize = (dict["navFontSize"] as? NSNumber)?.doubleValue ?? 0
            let navIconSize = (dict["navIconSize"] as? NSNumber)?.intValue ?? 0
            let navItemsOverflow = (dict["navItemsOverflow"] as? NSNumber)?.boolValue ?? false
            let offendingElements = dict["offendingElements"] as? [[String: Any]] ?? []
            let overflowX = scrollWidth > (clientWidth + 1.0) || !offendingElements.isEmpty

            let targetHeight = spec.fullPage
                ? max(spec.minHeight, CGFloat(ceil(scrollHeight)))
                : spec.minHeight

            let fullSize = NSSize(width: spec.width, height: targetHeight)
            self.window.setContentSize(fullSize)
            self.webView.frame = NSRect(origin: .zero, size: fullSize)

            DispatchQueue.main.asyncAfter(deadline: .now() + 0.25) {
                let snapshotConfig = WKSnapshotConfiguration()
                snapshotConfig.rect = CGRect(origin: .zero, size: fullSize)
                snapshotConfig.snapshotWidth = NSNumber(value: Double(spec.width))

                self.webView.takeSnapshot(with: snapshotConfig) { image, snapError in
                    var savedBytes = 0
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
                            savedBytes = pngData.count
                        } catch {
                            fputs("ERRO ao salvar PNG (\(spec.filename)): \(error.localizedDescription)\n", stderr)
                            self.hasFailure = true
                        }
                    } else {
                        fputs("ERRO ao converter imagem PNG (\(spec.filename))\n", stderr)
                        self.hasFailure = true
                    }

                    self.verifyFocusIfNeeded(spec: spec) { focusPreserved in
                        self.verifyResizeFocusIfNeeded(spec: spec) { resizeFocusPreserved in
                            self.verifyLogoutFlowIfNeeded(spec: spec) { logoutFlowVerified in
                                if overflowX {
                                    fputs("ERRO: overflow horizontal detectado em \(spec.filename) (scrollWidth=\(Int(scrollWidth)) clientWidth=\(Int(clientWidth)) offending=\(offendingElements.count))\n", stderr)
                                    self.hasFailure = true
                                }
                                if activeModule != spec.expectedModule {
                                    fputs("ERRO: módulo ativo inesperado em \(spec.filename) (esperado=\(spec.expectedModule) obtido=\(activeModule))\n", stderr)
                                    self.hasFailure = true
                                }
                                if mobileNavOpen != spec.expectedMobileNavOpen {
                                    fputs("ERRO: estado inesperado de mobileNavOpen em \(spec.filename) (esperado=\(spec.expectedMobileNavOpen) obtido=\(mobileNavOpen))\n", stderr)
                                    self.hasFailure = true
                                }
                                if sessionHasPassword {
                                    fputs("ERRO: sessão local não pode guardar senha em \(spec.filename)\n", stderr)
                                    self.hasFailure = true
                                }
                                if spec.testKeyboardFocus && !focusPreserved {
                                    fputs("ERRO: foco de teclado perdido ao selecionar saída em \(spec.filename)\n", stderr)
                                    self.hasFailure = true
                                }
                                if spec.testResizeFocus && !resizeFocusPreserved {
                                    fputs("ERRO: foco de teclado perdido ao redimensionar entre 1024px e 390px em \(spec.filename)\n", stderr)
                                    self.hasFailure = true
                                }
                                if spec.testLogoutFlow && (!logoutBtnVisible || !logoutFlowVerified) {
                                    fputs("ERRO: botão Sair ou fluxo de logout falhou em \(spec.filename) (visible=\(logoutBtnVisible) flow=\(logoutFlowVerified))\n", stderr)
                                    self.hasFailure = true
                                }

                                print("QA_SCREENSHOT file=\(spec.filename) module=\(activeModule) mobileNavOpen=\(mobileNavOpen) width=\(Int(spec.width)) height=\(Int(targetHeight)) clientWidth=\(Int(clientWidth)) scrollWidth=\(Int(scrollWidth)) sidebarWidth=\(sidebarWidth) overflowX=\(overflowX) offendingCount=\(offendingElements.count) departures=\(departures) focusPreserved=\(focusPreserved) resizeFocusPreserved=\(resizeFocusPreserved) logoutBtnVisible=\(logoutBtnVisible) logoutFlowVerified=\(logoutFlowVerified) bytes=\(savedBytes)")

                                var entry: [String: Any] = [
                                    "label": spec.label,
                                    "file": spec.filename,
                                    "activeModule": activeModule,
                                    "mobileNavOpen": mobileNavOpen,
                                    "viewportWidth": Int(spec.width),
                                    "capturedHeight": Int(targetHeight),
                                    "clientWidth": Int(clientWidth),
                                    "scrollWidth": Int(scrollWidth),
                                    "sidebarWidth": sidebarWidth,
                                    "bodyBg": bodyBg,
                                    "sidebarBg": sidebarBg,
                                    "navFontSize": navFontSize,
                                    "navIconSize": navIconSize,
                                    "navItemsOverflow": navItemsOverflow,
                                    "overflowX": overflowX,
                                    "offendingElements": offendingElements,
                                    "departuresCount": departures,
                                    "logoutBtnVisible": logoutBtnVisible,
                                    "sessionHasPassword": sessionHasPassword,
                                    "bytes": savedBytes
                                ]
                                if spec.testKeyboardFocus {
                                    entry["focusPreserved"] = focusPreserved
                                }
                                if spec.testResizeFocus {
                                    entry["resizeFocusPreserved"] = resizeFocusPreserved
                                }
                                if spec.testLogoutFlow {
                                    entry["logoutFlowVerified"] = logoutFlowVerified
                                }
                                self.reports.append(entry)

                                self.currentIndex += 1
                                self.runNext()
                            }
                        }
                    }
                }
            }
        }
    }

    private func verifyFocusIfNeeded(spec: CaptureSpec, completion: @escaping (Bool) -> Void) {
        guard spec.testKeyboardFocus else {
            completion(true)
            return
        }

        let focusJS = """
        (() => {
          const triggers = document.querySelectorAll('button[data-departure-id]');
          if (triggers.length < 2) return false;
          const target = triggers[triggers.length - 1];
          const targetId = target.getAttribute('data-departure-id');
          target.focus();
          target.click();
          const active = document.activeElement;
          return Boolean(active && active.getAttribute('data-departure-id') === targetId && active.getAttribute('aria-pressed') === 'true');
        })();
        """

        webView.evaluateJavaScript(focusJS) { result, _ in
            let ok = (result as? NSNumber)?.boolValue ?? false
            completion(ok)
        }
    }

    private func verifyResizeFocusIfNeeded(spec: CaptureSpec, completion: @escaping (Bool) -> Void) {
        guard spec.testResizeFocus else {
            completion(true)
            return
        }

        let focusSidebarJS = """
        (() => {
          const btn = document.querySelector('#sidebar-nav [data-nav-item="agenda"]');
          if (!btn) return false;
          btn.focus();
          return document.activeElement === btn;
        })();
        """

        webView.evaluateJavaScript(focusSidebarJS) { result, _ in
            let focusedSidebar = (result as? NSNumber)?.boolValue ?? false
            guard focusedSidebar else {
                completion(false)
                return
            }

            let mobileSize = NSSize(width: 390, height: 844)
            self.window.setContentSize(mobileSize)
            self.webView.frame = NSRect(origin: .zero, size: mobileSize)

            DispatchQueue.main.asyncAfter(deadline: .now() + 0.25) {
                let checkMobileFocusJS = """
                (() => {
                  const toggle = document.getElementById('mobile-nav-toggle');
                  return Boolean(toggle && document.activeElement === toggle);
                })();
                """

                self.webView.evaluateJavaScript(checkMobileFocusJS) { mobResult, _ in
                    let toMobileOk = (mobResult as? NSNumber)?.boolValue ?? false
                    guard toMobileOk else {
                        completion(false)
                        return
                    }

                    let openMobileDrawerAndFocusJS = """
                    (() => {
                      const toggle = document.getElementById('mobile-nav-toggle');
                      const drawer = document.getElementById('mobile-nav-drawer');
                      if (!toggle || !drawer) return false;
                      toggle.click();
                      const chip = drawer.querySelector('[data-nav-item="clientes"]');
                      if (!chip || drawer.hidden) return false;
                      chip.focus();
                      return document.activeElement === chip;
                    })();
                    """

                    self.webView.evaluateJavaScript(openMobileDrawerAndFocusJS) { openRes, _ in
                        let openedDrawer = (openRes as? NSNumber)?.boolValue ?? false
                        guard openedDrawer else {
                            completion(false)
                            return
                        }

                        let desktopSize = NSSize(width: 1024, height: 900)
                        self.window.setContentSize(desktopSize)
                        self.webView.frame = NSRect(origin: .zero, size: desktopSize)

                        DispatchQueue.main.asyncAfter(deadline: .now() + 0.25) {
                            let checkDesktopFocusJS = """
                            (() => {
                              const sidebar = document.getElementById('sidebar-nav');
                              const drawer = document.getElementById('mobile-nav-drawer');
                              const toggle = document.getElementById('mobile-nav-toggle');
                              const active = document.activeElement;
                              const drawerClosed = Boolean(drawer && drawer.hidden && toggle && toggle.getAttribute('aria-expanded') === 'false');
                              return Boolean(drawerClosed && sidebar && active && sidebar.contains(active) && active.getAttribute('data-nav-item') === 'agenda');
                            })();
                            """

                            self.webView.evaluateJavaScript(checkDesktopFocusJS) { deskResult, _ in
                                let toDesktopOk = (deskResult as? NSNumber)?.boolValue ?? false
                                completion(toMobileOk && toDesktopOk)
                            }
                        }
                    }
                }
            }
        }
    }

    private func verifyLogoutFlowIfNeeded(spec: CaptureSpec, completion: @escaping (Bool) -> Void) {
        guard spec.testLogoutFlow else {
            completion(true)
            return
        }

        let logoutJS = """
        (() => {
          const btn = document.getElementById('logout-btn');
          const loginView = document.getElementById('login-view');
          const appShell = document.getElementById('app-shell');
          if (!btn || !loginView || !appShell) return false;
          btn.click();
          const cleared = window.localStorage ? window.localStorage.getItem('central_pier_demo_session_v1') === null : true;
          return Boolean(cleared && !loginView.hidden && appShell.hidden);
        })();
        """

        webView.evaluateJavaScript(logoutJS) { result, _ in
            let ok = (result as? NSNumber)?.boolValue ?? false
            completion(ok)
        }
    }

    private func writeJSONReport() {
        let formatter = ISO8601DateFormatter()
        let payload: [String: Any] = [
            "sourceHtml": htmlURL.lastPathComponent,
            "generatedAt": formatter.string(from: Date()),
            "allPassed": !hasFailure,
            "viewports": reports
        ]

        let reportURL = outputDir.appendingPathComponent("qa-report.json")
        do {
            let data = try JSONSerialization.data(withJSONObject: payload, options: [.prettyPrinted, .sortedKeys])
            try data.write(to: reportURL)
            print("QA_REPORT file=qa-report.json allPassed=\(!hasFailure)")
        } catch {
            fputs("ERRO ao gravar qa-report.json: \(error.localizedDescription)\n", stderr)
            hasFailure = true
        }
    }
}

let ensureLoggedInSnippet = """
const loginView = document.getElementById('login-view');
if (loginView && !loginView.hidden) {
  const email = document.getElementById('login-email');
  const pass = document.getElementById('login-password');
  const submit = document.getElementById('login-submit-btn');
  if (email && pass && submit) {
    email.value = 'operacao@pier.example';
    pass.value = 'demo-pier-2026';
    submit.click();
  }
}
"""

let loginOnlyJS = """
(() => {
  \(ensureLoggedInSnippet)
})();
"""

func desktopModuleClickJS(_ moduleKey: String) -> String {
    return """
    (() => {
      \(ensureLoggedInSnippet)
      const btn = document.querySelector('#sidebar-nav [data-nav-item="\(moduleKey)"]');
      if (btn) btn.click();
    })();
    """
}

func mobileModuleClickJS(_ moduleKey: String) -> String {
    return """
    (() => {
      \(ensureLoggedInSnippet)
      const toggle = document.getElementById('mobile-nav-toggle');
      if (toggle) toggle.click();
      const btn = document.querySelector('#mobile-nav-drawer [data-nav-item="\(moduleKey)"]');
      if (btn) btn.click();
    })();
    """
}

let openMobileNavJS = """
(() => {
  \(ensureLoggedInSnippet)
  const toggle = document.getElementById('mobile-nav-toggle');
  if (toggle) toggle.click();
})();
"""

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
        filename: "desktop-login-1440.png",
        label: "desktop-login",
        width: 1440,
        minHeight: 900,
        fullPage: true,
        testKeyboardFocus: false,
        testResizeFocus: false,
        testLogoutFlow: false,
        setupJS: nil,
        expectedModule: "login",
        expectedMobileNavOpen: false
    ),
    CaptureSpec(
        filename: "mobile-login-390.png",
        label: "mobile-login",
        width: 390,
        minHeight: 844,
        fullPage: true,
        testKeyboardFocus: false,
        testResizeFocus: false,
        testLogoutFlow: false,
        setupJS: nil,
        expectedModule: "login",
        expectedMobileNavOpen: false
    ),
    CaptureSpec(
        filename: "desktop-1440.png",
        label: "desktop",
        width: 1440,
        minHeight: 900,
        fullPage: true,
        testKeyboardFocus: true,
        testResizeFocus: false,
        testLogoutFlow: false,
        setupJS: loginOnlyJS,
        expectedModule: "agenda",
        expectedMobileNavOpen: false
    ),
    CaptureSpec(
        filename: "desktop-1024.png",
        label: "desktop-1024",
        width: 1024,
        minHeight: 900,
        fullPage: true,
        testKeyboardFocus: false,
        testResizeFocus: true,
        testLogoutFlow: false,
        setupJS: loginOnlyJS,
        expectedModule: "agenda",
        expectedMobileNavOpen: false
    ),
    CaptureSpec(
        filename: "desktop-reservas-1440.png",
        label: "desktop-reservas",
        width: 1440,
        minHeight: 900,
        fullPage: true,
        testKeyboardFocus: false,
        testResizeFocus: false,
        testLogoutFlow: false,
        setupJS: desktopModuleClickJS("reservas"),
        expectedModule: "reservas",
        expectedMobileNavOpen: false
    ),
    CaptureSpec(
        filename: "desktop-clientes-1440.png",
        label: "desktop-clientes",
        width: 1440,
        minHeight: 900,
        fullPage: true,
        testKeyboardFocus: false,
        testResizeFocus: false,
        testLogoutFlow: false,
        setupJS: desktopModuleClickJS("clientes"),
        expectedModule: "clientes",
        expectedMobileNavOpen: false
    ),
    CaptureSpec(
        filename: "desktop-embarcacoes-1440.png",
        label: "desktop-embarcacoes",
        width: 1440,
        minHeight: 900,
        fullPage: true,
        testKeyboardFocus: false,
        testResizeFocus: false,
        testLogoutFlow: false,
        setupJS: desktopModuleClickJS("embarcacoes"),
        expectedModule: "embarcacoes",
        expectedMobileNavOpen: false
    ),
    CaptureSpec(
        filename: "desktop-financeiro-1440.png",
        label: "desktop-financeiro",
        width: 1440,
        minHeight: 900,
        fullPage: true,
        testKeyboardFocus: false,
        testResizeFocus: false,
        testLogoutFlow: false,
        setupJS: desktopModuleClickJS("financeiro"),
        expectedModule: "financeiro",
        expectedMobileNavOpen: false
    ),
    CaptureSpec(
        filename: "desktop-configuracoes-1440.png",
        label: "desktop-configuracoes",
        width: 1440,
        minHeight: 900,
        fullPage: true,
        testKeyboardFocus: false,
        testResizeFocus: false,
        testLogoutFlow: true,
        setupJS: desktopModuleClickJS("configuracoes"),
        expectedModule: "configuracoes",
        expectedMobileNavOpen: false
    ),
    CaptureSpec(
        filename: "mobile-390.png",
        label: "mobile",
        width: 390,
        minHeight: 844,
        fullPage: true,
        testKeyboardFocus: false,
        testResizeFocus: false,
        testLogoutFlow: false,
        setupJS: loginOnlyJS,
        expectedModule: "agenda",
        expectedMobileNavOpen: false
    ),
    CaptureSpec(
        filename: "mobile-menu-open-390.png",
        label: "mobile-menu-open",
        width: 390,
        minHeight: 844,
        fullPage: true,
        testKeyboardFocus: false,
        testResizeFocus: false,
        testLogoutFlow: false,
        setupJS: openMobileNavJS,
        expectedModule: "agenda",
        expectedMobileNavOpen: true
    ),
    CaptureSpec(
        filename: "mobile-reservas-390.png",
        label: "mobile-reservas",
        width: 390,
        minHeight: 844,
        fullPage: true,
        testKeyboardFocus: false,
        testResizeFocus: false,
        testLogoutFlow: false,
        setupJS: mobileModuleClickJS("reservas"),
        expectedModule: "reservas",
        expectedMobileNavOpen: false
    ),
    CaptureSpec(
        filename: "mobile-clientes-390.png",
        label: "mobile-clientes",
        width: 390,
        minHeight: 844,
        fullPage: true,
        testKeyboardFocus: false,
        testResizeFocus: false,
        testLogoutFlow: false,
        setupJS: mobileModuleClickJS("clientes"),
        expectedModule: "clientes",
        expectedMobileNavOpen: false
    ),
    CaptureSpec(
        filename: "mobile-embarcacoes-390.png",
        label: "mobile-embarcacoes",
        width: 390,
        minHeight: 844,
        fullPage: true,
        testKeyboardFocus: false,
        testResizeFocus: false,
        testLogoutFlow: false,
        setupJS: mobileModuleClickJS("embarcacoes"),
        expectedModule: "embarcacoes",
        expectedMobileNavOpen: false
    ),
    CaptureSpec(
        filename: "mobile-financeiro-390.png",
        label: "mobile-financeiro",
        width: 390,
        minHeight: 844,
        fullPage: true,
        testKeyboardFocus: false,
        testResizeFocus: false,
        testLogoutFlow: false,
        setupJS: mobileModuleClickJS("financeiro"),
        expectedModule: "financeiro",
        expectedMobileNavOpen: false
    ),
    CaptureSpec(
        filename: "mobile-configuracoes-390.png",
        label: "mobile-configuracoes",
        width: 390,
        minHeight: 844,
        fullPage: true,
        testKeyboardFocus: false,
        testResizeFocus: false,
        testLogoutFlow: true,
        setupJS: mobileModuleClickJS("configuracoes"),
        expectedModule: "configuracoes",
        expectedMobileNavOpen: false
    )
]

let app = NSApplication.shared
app.setActivationPolicy(.prohibited)

let capturer = VisualQACapturer(htmlURL: htmlPath, outputDir: outDir, specs: specs)
capturer.start()
app.run()
