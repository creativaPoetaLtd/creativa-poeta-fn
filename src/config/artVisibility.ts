import { ART_PUBLIC_ENABLED } from "./publicFeatures";

export const isArtVisible = import.meta.env.DEV || ART_PUBLIC_ENABLED;
