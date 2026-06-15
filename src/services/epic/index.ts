import { TauriEpicService } from "./TauriEpicService";
import type { PlatformService } from "./EpicService";

export type { PlatformService } from "./EpicService";

/**
 * Active platform service. Today this is always Epic; adding a platform later
 * means registering it here and letting the UI choose.
 */
export const epicService: PlatformService = new TauriEpicService();
