import SwiftUI
import Capacitor

public struct CapacitorView: UIViewControllerRepresentable {
    public func makeUIViewController(context: Context) -> CAPBridgeViewController {
        BridgeViewController()
    }

    public func updateUIViewController(_ vc: CAPBridgeViewController, context: Context) {}
}

private final class BridgeViewController: CAPBridgeViewController {
    // The page scrolls inside its own containers, so iOS's scroll edge effect on
    // the web view has nothing to fade and only lays a grey veil over the paper
    // behind the status bar.
    override func capacitorDidLoad() {
        webView?.scrollView.topEdgeEffect.isHidden = true
        // Papier in Hell und Dunkel (Assets.xcassets/Papier.colorset), solange die
        // Seite lädt. Die Capacitor-Konfiguration kennt nur den hellen Wert.
        if let papier = UIColor(named: "Papier") {
            view.backgroundColor = papier
            webView?.backgroundColor = papier
            webView?.scrollView.backgroundColor = papier
        }
    }
}
