module.exports = ({ config }) => {
  const sharedApiKey = process.env.EXPO_PUBLIC_MAPS_KEY;
  const iosApiKey =
    process.env.EXPO_PUBLIC_IOS_GOOGLE_MAPS_JS_API_KEY ||
    process.env.GOOGLE_MAPS_IOS_API_KEY;
  const androidApiKey =
    process.env.EXPO_PUBLIC_ANDROID_GOOGLE_MAPS_JS_API_KEY ||
    process.env.GOOGLE_MAPS_ANDROID_API_KEY;
  const webApiKey = process.env.EXPO_PUBLIC_GOOGLE_MAPS_JS_API_KEY || sharedApiKey;

  return {
    ...config,
    plugins: [
      ...(config.plugins ?? []),
      [
        'react-native-maps',
        {
          ...(iosApiKey ? { iosGoogleMapsApiKey: iosApiKey } : {}),
          ...(androidApiKey ? { androidGoogleMapsApiKey: androidApiKey } : {}),
        },
      ],
    ],
    extra: {
      ...config.extra,
      googleMapsKeysConfigured: {
        ios: Boolean(iosApiKey),
        android: Boolean(androidApiKey),
        web: Boolean(webApiKey),
      },
    },
  };
};
