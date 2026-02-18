const ENV_API_URL = process.env.EXPO_PUBLIC_API_BASE_URL;

if (!ENV_API_URL) {
  throw new Error(
    "[API] EXPO_PUBLIC_API_BASE_URL is not set.\n" +
      "Create mobile/.env containing:\n" +
      "  EXPO_PUBLIC_API_BASE_URL=http://<YOUR_LAN_IP>:8000\n" +
      "Then restart Expo with: npx expo start -c"
  );
}

if (__DEV__) {
  console.log("[API] Base URL:", ENV_API_URL);
}

export const API_BASE_URL = ENV_API_URL;
