import { isRunningInExpoGo } from "expo";
import { Platform } from "react-native";

const ANDROID_DEFAULT_CHANNEL = "default";

let handlerConfigured = false;

/**
 * Expo Go on Android cannot load this module without printing a startup warning,
 * and it cannot deliver remote notifications. The installed app from Android
 * Studio can. Skip the import there; the screen still shows its own alert.
 */
function canUseSystemNotifications(): boolean {
  return Platform.OS !== "web" && !isRunningInExpoGo();
}

/** Call once before scheduling; safe to call multiple times. */
export function ensureLibraryVisitNotificationHandler(): void {
  if (!canUseSystemNotifications() || handlerConfigured) {
    return;
  }
  handlerConfigured = true;
  void import("expo-notifications").then((Notifications) => {
    Notifications.setNotificationHandler({
      handleNotification: async () => ({
        shouldShowBanner: true,
        shouldShowList: true,
        shouldPlaySound: true,
        shouldSetBadge: false,
      }),
    });
  });
}

/** Shows a system notification after successful API registration (native app only). */
export async function notifyLibraryVisitRegistrationSuccess(params: {
  registrationNumber: string;
  nextSteps: string[];
}): Promise<void> {
  if (!canUseSystemNotifications()) {
    return;
  }

  try {
    ensureLibraryVisitNotificationHandler();
    const Notifications = await import("expo-notifications");

    if (Platform.OS === "android") {
      await Notifications.setNotificationChannelAsync(ANDROID_DEFAULT_CHANNEL, {
        name: "Default",
        importance: Notifications.AndroidImportance.DEFAULT,
      });
    }

    const { status: existing } = await Notifications.getPermissionsAsync();
    let final = existing;
    if (existing !== "granted") {
      const { status } = await Notifications.requestPermissionsAsync();
      final = status;
    }
    if (final !== "granted") {
      return;
    }

    const summary =
      params.nextSteps.length > 0
        ? params.nextSteps[0]!
        : "Library staff will contact you with visit details.";

    await Notifications.scheduleNotificationAsync({
      content: {
        title: "Library visit registered",
        subtitle: params.registrationNumber,
        body: summary,
        data: {
          type: "library_visit_registration",
          registration_number: params.registrationNumber,
        },
      },
      trigger: null,
    });
  } catch {
    // The in-app alert still has the registration details.
  }
}
