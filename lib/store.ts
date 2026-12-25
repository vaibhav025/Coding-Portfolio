import { create } from "zustand";
import type { Project } from "@/content/site";

type Store = {
  ready: boolean; // 3D is loaded
  entered: boolean; // the 3D world, or the light page, has taken over
  webgl: boolean | null;
  section: number;
  chip: "none" | "explore" | "gallery" | "studio";
  skill: number;
  project: Project | null;
  set: (p: Partial<Omit<Store, "set">>) => void;
};
export const useStore = create<Store>((set) => ({
  ready: false, entered: false, webgl: null, section: 0, chip: "none", skill: 0, project: null,
  set: (p) => set(p),
}));
