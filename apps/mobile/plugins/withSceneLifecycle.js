/**
 * Adopts the UIScene life cycle on iOS.
 *
 * Apps built with the iOS 27 SDK crash on launch unless they use scenes
 * (EXC_BREAKPOINT in _UIApplicationEvaluateRuntimeIssueForNoSceneLifecycleAdoption).
 * Expo SDK 57 ships `ExpoAppSceneDelegate` but its template doesn't use it yet, so this
 * plugin switches it on. Remove this plugin once the project moves to an Expo SDK whose
 * template generates the scene setup itself (SDK 58+).
 *
 * Optional: set EXPO_PERSONAL_TEAM=1 when building with a free Apple account
 * (Personal Team). Personal teams can't sign the Push Notifications capability, so the
 * aps-environment entitlement is dropped for that build only.
 */
const { withAppDelegate, withInfoPlist, withEntitlementsPlist } = require('expo/config-plugins');

const SCENE_DELEGATE = `
// Added by plugins/withSceneLifecycle.js: iOS 27 requires the UIScene life cycle.
// ExpoAppSceneDelegate creates the window, starts React Native and forwards
// URL / user-activity / life-cycle events to AppDelegate.
class SceneDelegate: ExpoAppSceneDelegate {}
`;

function patchAppDelegate(src) {
  if (src.includes('class SceneDelegate')) return src;
  if (!src.includes('class AppDelegate: ExpoAppDelegate {')) {
    throw new Error('[withSceneLifecycle] AppDelegate.swift has an unexpected shape; update the plugin.');
  }
  let out = src.replace(
    'class AppDelegate: ExpoAppDelegate {',
    'class AppDelegate: ExpoAppDelegate, ExpoReactNativeFactoryProvider {'
  );
  // The scene delegate now creates the window and starts React Native.
  const startBlock =
    /\n#if os\(iOS\) \|\| os\(tvOS\)\s*\n\s*window = UIWindow\(frame: UIScreen\.main\.bounds\)\s*\n\s*factory\.startReactNative\([\s\S]*?\)\s*\n#endif\n/;
  if (!startBlock.test(out)) {
    throw new Error('[withSceneLifecycle] Could not find the window/startReactNative block in AppDelegate.swift.');
  }
  out = out.replace(
    startBlock,
    '\n    // Window creation and startReactNative moved to SceneDelegate (UIScene life cycle).\n'
  );
  return out.trimEnd() + '\n' + SCENE_DELEGATE;
}

const withSceneLifecycle = (config) => {
  config = withAppDelegate(config, (cfg) => {
    if (cfg.modResults.language !== 'swift') {
      throw new Error('[withSceneLifecycle] Only Swift AppDelegates are supported.');
    }
    cfg.modResults.contents = patchAppDelegate(cfg.modResults.contents);
    return cfg;
  });

  config = withInfoPlist(config, (cfg) => {
    cfg.modResults.UIApplicationSceneManifest = {
      UIApplicationSupportsMultipleScenes: false,
      UISceneConfigurations: {
        UIWindowSceneSessionRoleApplication: [
          {
            UISceneConfigurationName: 'Default Configuration',
            UISceneDelegateClassName: '$(PRODUCT_MODULE_NAME).SceneDelegate',
          },
        ],
      },
    };
    return cfg;
  });

  if (process.env.EXPO_PERSONAL_TEAM === '1') {
    config = withEntitlementsPlist(config, (cfg) => {
      delete cfg.modResults['aps-environment'];
      return cfg;
    });
  }

  return config;
};

module.exports = withSceneLifecycle;
module.exports.patchAppDelegate = patchAppDelegate;
