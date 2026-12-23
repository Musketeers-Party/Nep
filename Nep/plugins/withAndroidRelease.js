const { AndroidConfig, withAppBuildGradle, withGradleProperties } = require('expo/config-plugins');

const properties = {
  'android.enableMinifyInReleaseBuilds': 'true',
  'android.enableShrinkResourcesInReleaseBuilds': 'true',
  'android.enableBundleCompression': 'true',
  'expo.gif.enabled': 'false',
  'expo.webp.enabled': 'false',
};

module.exports = function withAndroidRelease(config) {
  withGradleProperties(config, (mod) => {
    for (const [key, value] of Object.entries(properties)) {
      AndroidConfig.BuildProperties.updateAndroidBuildProperty(mod.modResults, key, value);
    }
    return mod;
  });

  // Only the APK workflow requests splits. Keep the single output expected by expo run:android.
  return withAppBuildGradle(config, (mod) => {
    if (!mod.modResults.contents.includes('nepSplitApks')) {
      mod.modResults.contents += `
if (project.hasProperty('nepSplitApks')) {
    android.splits.abi {
        enable true
        reset()
        include(*project.property('reactNativeArchitectures').split(','))
        universalApk true
    }
}
`;
    }
    return mod;
  });
};
