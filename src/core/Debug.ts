export interface DebugState {
  godMode: boolean;
  noclip: boolean;
  showAnomalies: boolean;
  autopilotAudit: boolean;
  freezeEntities: boolean;
}

export const DEBUG: DebugState = {
  godMode: false,
  noclip: false,
  showAnomalies: false,
  autopilotAudit: false,
  freezeEntities: false,
};

export function attachDebugWindow(api: Record<string, unknown>): void {
  (window as unknown as Record<string, unknown>)["STILLWATER"] = {
    debug: DEBUG,
    ...api,
  };
}
