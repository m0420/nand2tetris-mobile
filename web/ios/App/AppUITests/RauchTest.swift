import XCTest

/// Cold start on the real device: the web app loads in the WKWebView.
final class RauchTest: XCTestCase {
    func testKaltstartZeigtDreiTabs() {
        continueAfterFailure = false
        let app = XCUIApplication()
        app.launchArguments = ["-uitest-reset", "-AppleLanguages", "(en)"]
        app.launch()

        for name in ["Build", "Learn", "Me"] {
            XCTAssertTrue(
                app.webViews.buttons[name].waitForExistence(timeout: 30),
                "Tab \(name) fehlt:\n\(app.debugDescription)")
        }

        let bild = XCTAttachment(screenshot: XCUIScreen.main.screenshot())
        bild.name = "start"
        bild.lifetime = .keepAlways
        add(bild)
    }
}
