const {
  withAndroidManifest,
  withGradleProperties,
} = require("expo/config-plugins");
module.exports = (config) =>
  withGradleProperties(
    withAndroidManifest(config, (c) => {
      const manifest = c.modResults.manifest;
      if (
        !JSON.stringify(manifest.queries || []).includes(
          "android.speech.RecognitionService",
        )
      )
        manifest.queries = [
          ...(manifest.queries || []),
          {
            intent: [
              {
                action: [
                  {
                    $: { "android:name": "android.speech.RecognitionService" },
                  },
                ],
              },
            ],
          },
        ];
      const app = manifest.application[0].$;
      app["android:usesCleartextTraffic"] = "false";
      app["android:allowBackup"] = "false";
      const query = {
        intent: [
          {
            action: [
              { $: { "android:name": "android.intent.action.TTS_SERVICE" } },
            ],
          },
        ],
      };
      if (
        !JSON.stringify(manifest.queries || []).includes(
          "android.intent.action.TTS_SERVICE",
        )
      ) {
        manifest.queries = [...(manifest.queries || []), query];
      }
      return c;
    }),
    (c) => {
      const values = {
        "expo.useLegacyPackaging": "true",
        reactNativeArchitectures: "armeabi-v7a,arm64-v8a,x86_64",
        "android.minSdkVersion": "24",
      };
      for (const [key, value] of Object.entries(values)) {
        c.modResults = c.modResults.filter((x) => x.key !== key);
        c.modResults.push({ type: "property", key, value });
      }
      return c;
    },
  );

const base = module.exports;
module.exports = (config) =>
  require("expo/config-plugins").withMainApplication(base(config), (c) => {
    const path = require("path"),
      root = c.modRequest.projectRoot;
    for (const name of [
      "SpeechPackage.java",
      "ProfilePhoto.java",
      "OfflineSpeech.java",
    ])
      require("fs").copyFileSync(
        path.join(root, name),
        path.join(
          root,
          "android/app/src/main/java/id/ac/ucic/cendekiaspeak",
          name,
        ),
      );
    if (!c.modResults.contents.includes("packages.add(SpeechPackage())")) {
      if (!c.modResults.contents.includes("return packages"))
        throw Error("Check MainApplication package list");
      c.modResults.contents = c.modResults.contents.replace(
        "return packages",
        "packages.add(SpeechPackage())\n            return packages",
      );
    }
    return c;
  });

const withCoach = module.exports;
module.exports = (config) =>
  require("expo/config-plugins").withAppBuildGradle(withCoach(config), (c) => {
    if (!c.modResults.contents.includes("libs/vosk.aar"))
      c.modResults.contents +=
        "\ndependencies { implementation files('libs/vosk.aar','libs/jna.aar') }\n";
    return c;
  });
