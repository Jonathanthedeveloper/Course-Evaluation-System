import { createContext, useContext, useEffect, type ReactNode } from "react";
import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";

type NotificationSettings = {
  emailNotifications: boolean;
  forumNotifications: boolean;
  evaluationReminders: boolean;
  registrationNotifications: boolean;
};

export type SystemSettings = {
  systemName: string;
  institutionName: string;
  semesterName: string;
  maxCourseRegistrations: number;
  enableGuestAccess: boolean;
  maintenanceMode: boolean;
  systemMessage?: string | null;
  notificationSettings: NotificationSettings;
  createdAt: number;
  updatedAt?: number | null;
} | null;

const SettingsContext = createContext<{ settings: SystemSettings } | undefined>(
  undefined
);

export function SystemSettingsProvider({ children }: { children: ReactNode }) {
  const settings = useQuery(api.queries.getSystemSettings) as SystemSettings;

  // Apply a site-wide document title
  useEffect(() => {
    if (settings?.systemName) {
      document.title = `${settings.systemName} | ${settings.institutionName}`;
    }
  }, [settings]);

  return (
    <SettingsContext.Provider value={{ settings }}>
      {children}
    </SettingsContext.Provider>
  );
}

export function useSystemSettings() {
  const ctx = useContext(SettingsContext);
  if (!ctx)
    throw new Error(
      "useSystemSettings must be used within SystemSettingsProvider"
    );
  return ctx.settings;
}

export function SettingsBanner() {
  const settings = useSystemSettings();
  if (!settings) return null;

  const { maintenanceMode, systemMessage } = settings;

  return (
    <div className="w-full">
      {maintenanceMode && (
        <div className="bg-red-600 text-white text-center py-2">
          The system is currently in maintenance mode — access is limited.
        </div>
      )}
      {systemMessage && !maintenanceMode && (
        <div className="bg-yellow-50 text-slate-800 text-center py-2 border-b">
          {systemMessage}
        </div>
      )}
    </div>
  );
}

export default SystemSettingsProvider;
