// swift-tools-version: 5.9
import PackageDescription

let package = Package(
    name: "FidunioCall",
    platforms: [.iOS(.v15)],
    products: [
        .library(name: "FidunioCall", targets: ["FidunioCallPlugin"])
    ],
    dependencies: [
        .package(url: "https://github.com/ionic-team/capacitor-swift-pm.git", from: "8.0.0"),
        // Google's free calling engine (WebRTC), built for iPhone/iPad. Pinned to one version.
        .package(url: "https://github.com/stasel/WebRTC.git", exact: "159.0.0")
    ],
    targets: [
        .target(
            name: "FidunioCallPlugin",
            dependencies: [
                .product(name: "Capacitor", package: "capacitor-swift-pm"),
                .product(name: "Cordova", package: "capacitor-swift-pm"),
                .product(name: "WebRTC", package: "WebRTC")
            ],
            path: "ios/Sources/FidunioCallPlugin")
    ]
)
