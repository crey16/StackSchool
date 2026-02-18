import { create } from "zustand";
import { getCompletedLessons } from "../api/client";

interface ProgressState {
  completedLessonIds: Set<number>;
  isLoaded: boolean;
  markComplete: (lessonId: number) => void;
  loadProgress: () => Promise<void>;
  isComplete: (lessonId: number) => boolean;
}

export const useProgressStore = create<ProgressState>((set, get) => ({
  completedLessonIds: new Set(),
  isLoaded: false,

  markComplete: (lessonId: number) => {
    const updated = new Set(get().completedLessonIds);
    updated.add(lessonId);
    set({ completedLessonIds: updated });
  },

  loadProgress: async () => {
    try {
      const entries = await getCompletedLessons();
      const ids = entries.map((e) => e.lesson_id);
      set({ completedLessonIds: new Set(ids), isLoaded: true });
    } catch {
      set({ isLoaded: true });
    }
  },

  isComplete: (lessonId: number) => {
    return get().completedLessonIds.has(lessonId);
  },
}));
