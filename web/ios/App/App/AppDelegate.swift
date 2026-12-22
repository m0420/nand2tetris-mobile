import UIKit
import Capacitor

class AppDelegate: NSObject, UIApplicationDelegate {
    func application(_ application: UIApplication, didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]?) -> Bool {
        #if DEBUG
        resetForUITest()
        #endif
        return true
    }

    #if DEBUG
    /// Gives a UI test a first start. Only the test app (`….uitest`) may do this, so
    /// the progress of an installed app can never be lost. It runs before SwiftUI
    /// creates the web view, which is why deleting the folders is enough.
    private func resetForUITest() {
        guard ProcessInfo.processInfo.arguments.contains("-uitest-reset"),
              Bundle.main.bundleIdentifier?.hasSuffix(".uitest") == true
        else { return }
        let files = FileManager.default
        let library = files.urls(for: .libraryDirectory, in: .userDomainMask)[0]
        let documents = files.urls(for: .documentDirectory, in: .userDomainMask)[0]
        for url in [library.appendingPathComponent("WebKit"), documents.appendingPathComponent("nand2tetris")]
        where files.fileExists(atPath: url.path) {
            do {
                try files.removeItem(at: url)
            } catch {
                fatalError("UI test reset failed: \(error)")
            }
        }
    }
    #endif

    func application(
        _ application: UIApplication,
        configurationForConnecting connectingSceneSession: UISceneSession,
        options: UIScene.ConnectionOptions
    ) -> UISceneConfiguration {
        let configuration = UISceneConfiguration(name: nil, sessionRole: connectingSceneSession.role)
        configuration.delegateClass = SceneDelegate.self
        return configuration
    }

    func application(
        _ application: UIApplication,
        supportedInterfaceOrientationsFor window: UIWindow?
    ) -> UIInterfaceOrientationMask {
        ApplicationDelegateProxy.shared.application(application, supportedInterfaceOrientationsFor: window)
    }
}
