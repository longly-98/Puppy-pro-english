import AVFoundation
import Speech
import UIKit
import WebKit

@main
final class AppDelegate: UIResponder, UIApplicationDelegate {}

final class SceneDelegate: UIResponder, UIWindowSceneDelegate {
    var window: UIWindow?
    func scene(_ scene: UIScene, willConnectTo session: UISceneSession, options: UIScene.ConnectionOptions) {
        guard let scene = scene as? UIWindowScene else { return }
        let w = UIWindow(windowScene: scene)
        w.rootViewController = WebController()
        w.makeKeyAndVisible()
        window = w
    }
}

/// Vỏ iOS: mở giao diện trong thư mục www, nối giọng đọc và nhận dạng giọng nói của máy.
final class WebController: UIViewController {
    /// Tăng số này mỗi khi sửa phần native, cùng với "shell" trong scripts/release.py
    private let shell = 3
    private let store = UserDefaults.standard
    private var updated = false
    private var web: WKWebView!
    private let synth = AVSpeechSynthesizer()
    private var ids: [ObjectIdentifier: Int] = [:]
    private let recognizer = SFSpeechRecognizer(locale: Locale(identifier: "en-US"))
    private let engine = AVAudioEngine()
    private var request: SFSpeechAudioBufferRecognitionRequest?
    private var task: SFSpeechRecognitionTask?
    private var silence: Timer?

    override func loadView() {
        let c = WKWebViewConfiguration()
        c.setURLSchemeHandler(self, forURLScheme: "puppy")
        c.userContentController.add(self, name: "puppy")
        c.allowsInlineMediaPlayback = true
        c.mediaTypesRequiringUserActionForPlayback = []
        web = WKWebView(frame: .zero, configuration: c)
        web.uiDelegate = self
        web.navigationDelegate = self
        web.isOpaque = false
        web.scrollView.contentInsetAdjustmentBehavior = .never
        view = web
        bar(dark: false)
    }

    override func viewDidLoad() {
        super.viewDidLoad()
        synth.delegate = self
        playMode()
        pickVersion()
        web.load(URLRequest(url: URL(string: "puppy://app/index.html")!))
    }

    private func send(_ m: [String: Any]) {
        guard let d = try? JSONSerialization.data(withJSONObject: m), let s = String(data: d, encoding: .utf8) else { return }
        DispatchQueue.main.async { self.web.evaluateJavaScript("window.__native&&__native(\(s))", completionHandler: nil) }
    }

    private func bar(dark: Bool) {
        overrideUserInterfaceStyle = dark ? .dark : .light
        web.backgroundColor = dark ? UIColor(red: 0.051, green: 0.086, blue: 0.157, alpha: 1) : UIColor(red: 0.933, green: 0.957, blue: 0.984, alpha: 1)
    }

    // MARK: Cập nhật trong app. Bản tải về nằm ở Application Support/www, hỏng thì tự quay về bản đi kèm

    private func dir(_ n: String) -> URL {
        FileManager.default.urls(for: .applicationSupportDirectory, in: .userDomainMask)[0].appendingPathComponent(n, isDirectory: true)
    }

    private func bundled() -> Int {
        guard let u = Bundle.main.resourceURL?.appendingPathComponent("www/update.json"), let d = try? Data(contentsOf: u),
              let m = try? JSONSerialization.jsonObject(with: d) as? [String: Any] else { return 0 }
        return m["v"] as? Int ?? 0
    }

    private func pickVersion() {
        let v = store.integer(forKey: "up.v"), tries = store.integer(forKey: "up.tries")
        updated = v > bundled() && tries < 2
        if updated { store.set(tries + 1, forKey: "up.tries") } else if v > 0 {
            try? FileManager.default.removeItem(at: dir("www"))
            store.removeObject(forKey: "up.v")
            store.removeObject(forKey: "up.tries")
        }
    }

    private static func safe(_ n: String) -> Bool { n.range(of: "^[a-z]+\\.(js|css|html)$", options: .regularExpression) != nil }

    private func update(_ c: String, _ m: [String: Any]) {
        let fm = FileManager.default, new = dir("www.new")
        switch c {
        case "upBegin":
            try? fm.removeItem(at: new)
            try? fm.createDirectory(at: new, withIntermediateDirectories: true)
        case "upFile":
            guard let n = m["name"] as? String, let t = m["text"] as? String, Self.safe(n) else { return }
            do { try Data(t.utf8).write(to: new.appendingPathComponent(n)) } catch { try? fm.removeItem(at: new) }
        default:
            guard let v = m["v"] as? Int, fm.fileExists(atPath: new.appendingPathComponent("index.html").path) else { return }
            try? fm.removeItem(at: dir("www"))
            guard (try? fm.moveItem(at: new, to: dir("www"))) != nil else { return }
            store.set(v, forKey: "up.v")
            store.set(0, forKey: "up.tries")
            pickVersion()
            web.load(URLRequest(url: URL(string: "puppy://app/index.html")!))
        }
    }

    // MARK: Giọng đọc

    private func playMode() {
        let s = AVAudioSession.sharedInstance()
        try? s.setCategory(.playback, mode: .default, options: [.duckOthers])
        try? s.setActive(true)
    }

    private func say(_ m: [String: Any]) {
        guard let text = m["text"] as? String, let id = m["id"] as? Int else { return }
        let u = AVSpeechUtterance(string: text)
        let us = AVSpeechSynthesisVoice.speechVoices().filter { $0.language == "en-US" }
        u.volume = Float(m["vol"] as? Double ?? 1)
        u.voice = us.first { $0.identifier == m["voice"] as? String } ?? us.first { $0.quality != .default } ?? AVSpeechSynthesisVoice(language: "en-US")
        u.rate = AVSpeechUtteranceDefaultSpeechRate * Float(m["rate"] as? Double ?? 1)
        u.pitchMultiplier = Float(m["pitch"] as? Double ?? 1)
        ids[ObjectIdentifier(u)] = id
        synth.speak(u)
    }

    fileprivate func spoken(_ u: AVSpeechUtterance) {
        if let id = ids.removeValue(forKey: ObjectIdentifier(u)) { send(["ev": "tts", "id": id]) }
    }

    // MARK: Nghe người học nói

    private func hear() {
        SFSpeechRecognizer.requestAuthorization { a in
            AVAudioSession.sharedInstance().requestRecordPermission { mic in
                DispatchQueue.main.async {
                    if a == .authorized && mic { self.listen() } else { self.send(["ev": "err", "code": "perm"]) }
                }
            }
        }
    }

    private func listen() {
        stopHearing()
        guard let recognizer = recognizer, recognizer.isAvailable else { send(["ev": "err", "code": "unavailable"]); return }
        let r = SFSpeechAudioBufferRecognitionRequest()
        r.shouldReportPartialResults = true
        r.requiresOnDeviceRecognition = recognizer.supportsOnDeviceRecognition
        do {
            let s = AVAudioSession.sharedInstance()
            try s.setCategory(.playAndRecord, mode: .default, options: [.defaultToSpeaker, .duckOthers])
            try s.setActive(true)
            let input = engine.inputNode
            input.installTap(onBus: 0, bufferSize: 1024, format: input.outputFormat(forBus: 0)) { b, _ in r.append(b) }
            engine.prepare()
            try engine.start()
        } catch {
            stopHearing()
            send(["ev": "err", "code": "audio"])
            return
        }
        request = r
        wait(6)
        task = recognizer.recognitionTask(with: r) { [weak self] res, err in
            DispatchQueue.main.async {
                guard let self = self, self.request === r else { return }
                if let res = res {
                    if res.isFinal {
                        self.stopHearing()
                        self.send(["ev": "stt", "alts": res.transcriptions.prefix(5).map { $0.formattedString }])
                        return
                    }
                    self.send(["ev": "part", "text": res.bestTranscription.formattedString])
                    self.wait(1.4)
                }
                if err != nil {
                    self.stopHearing()
                    self.send(["ev": "err", "code": "no-match"])
                }
            }
        }
    }

    /// Im lặng đủ lâu thì chốt câu.
    private func wait(_ t: TimeInterval) {
        silence?.invalidate()
        silence = Timer.scheduledTimer(withTimeInterval: t, repeats: false) { [weak self] _ in self?.finishHearing() }
    }

    private func finishHearing() {
        silence?.invalidate()
        if engine.isRunning { engine.stop(); engine.inputNode.removeTap(onBus: 0) }
        request?.endAudio()
    }

    private func stopHearing() {
        finishHearing()
        request = nil
        task?.cancel()
        task = nil
        playMode()
    }
}

extension WebController: WKScriptMessageHandler {
    func userContentController(_ c: WKUserContentController, didReceive message: WKScriptMessage) {
        guard let m = message.body as? [String: Any], let cmd = m["c"] as? String else { return }
        switch cmd {
        case "say": say(m)
        case "stop": synth.stopSpeaking(at: .immediate)
        case "hear": hear()
        case "unhear": finishHearing()
        case "upBegin", "upFile", "upCommit": update(cmd, m)
        case "booted": store.set(0, forKey: "up.tries")
        case "openUrl":
            if let s = m["url"] as? String, (s.hasPrefix("https://github.com/longly-98/voca-farm/") || s.hasPrefix("https://github.com/longly-98/Puppy-pro-english/")), let u = URL(string: s) { UIApplication.shared.open(u) }
        case "bar": bar(dark: m["dark"] as? Bool ?? false)
        case "caps": send(["ev": "caps", "os": "ios", "shell": shell, "tts": AVSpeechSynthesisVoice(language: "en-US") != nil, "stt": recognizer != nil, "voices": AVSpeechSynthesisVoice.speechVoices().filter { $0.language == "en-US" }.map { ["id": $0.identifier, "name": $0.name] }])
        case "buzz":
            switch m["k"] as? String {
            case "ok", "big": UINotificationFeedbackGenerator().notificationOccurred(.success)
            case "no": UINotificationFeedbackGenerator().notificationOccurred(.error)
            default: UIImpactFeedbackGenerator(style: .light).impactOccurred()
            }
        default: break
        }
    }
}

extension WebController: AVSpeechSynthesizerDelegate {
    func speechSynthesizer(_ s: AVSpeechSynthesizer, didFinish u: AVSpeechUtterance) { spoken(u) }
    func speechSynthesizer(_ s: AVSpeechSynthesizer, didCancel u: AVSpeechUtterance) { spoken(u) }
}

extension WebController: WKUIDelegate, WKNavigationDelegate {
    func webView(_ w: WKWebView, requestMediaCapturePermissionFor origin: WKSecurityOrigin, initiatedByFrame f: WKFrameInfo, type: WKMediaCaptureType, decisionHandler: @escaping (WKPermissionDecision) -> Void) {
        decisionHandler(origin.protocol == "puppy" && type == .microphone ? .grant : .deny)
    }
    func webView(_ w: WKWebView, decidePolicyFor a: WKNavigationAction, decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        decisionHandler(a.request.url?.scheme == "puppy" ? .allow : .cancel)
    }
}

extension WebController: WKURLSchemeHandler {
    func webView(_ w: WKWebView, start t: WKURLSchemeTask) {
        guard let url = t.request.url, let base = Bundle.main.resourceURL?.appendingPathComponent("www").standardizedFileURL else { return }
        let name = String(url.path.dropFirst()), fresh = dir("www").appendingPathComponent(name)
        let useNew = updated && Self.safe(name) && FileManager.default.fileExists(atPath: fresh.path)
        let file = useNew ? fresh : base.appendingPathComponent(url.path).standardizedFileURL
        let types = ["html": "text/html; charset=utf-8", "js": "text/javascript; charset=utf-8", "css": "text/css; charset=utf-8", "woff2": "font/woff2"]
        let data = useNew || file.path.hasPrefix(base.path) ? try? Data(contentsOf: file) : nil
        let head = ["Content-Type": types[file.pathExtension] ?? "text/plain; charset=utf-8", "Content-Length": String(data?.count ?? 0)]
        t.didReceive(HTTPURLResponse(url: url, statusCode: data == nil ? 404 : 200, httpVersion: "HTTP/1.1", headerFields: head)!)
        t.didReceive(data ?? Data())
        t.didFinish()
    }
    func webView(_ w: WKWebView, stop t: WKURLSchemeTask) {}
}
