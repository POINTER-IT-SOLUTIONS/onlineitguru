import { create } from "zustand";

interface ChatPresenceState {
    available: boolean;
    loading: boolean;
    error: string | null;
    hydrated: boolean;
    setAvailable: (available: boolean) => void;
    setLoading: (loading: boolean) => void;
    setError: (error: string | null) => void;
    setHydrated: (hydrated: boolean) => void;
}

/** Shared AI/Human presence so navbar toggle and Live Chat inbox stay in sync instantly. */
export const useChatPresenceStore = create<ChatPresenceState>((set) => ({
    available: false,
    loading: false,
    error: null,
    hydrated: false,
    setAvailable: (available) => set({ available }),
    setLoading: (loading) => set({ loading }),
    setError: (error) => set({ error }),
    setHydrated: (hydrated) => set({ hydrated }),
}));
