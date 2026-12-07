
import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";

const useAuthStore = create(
    persist(
        (set) => ({
            user: null,
            isHydrated: false,

            // Hydration status
            setIsHydrated: () => set({ isHydrated: true }),

            // Save user information
            setUser: (userData) => set({ user: userData }),

            // Update user information later
            updateUser: (updatedData) =>
                set((state) => ({
                    user: {
                        ...state.user,
                        ...updatedData,
                    },
                })),

            // Logout
            logout: () => set({ user: null }),
        }),
        {
            name: "auth-storage",
            storage: createJSONStorage(() => localStorage),

            partialize: (state) => ({
                user: state.user,
            }),

            onRehydrateStorage: () => (state, error) => {
                if (!error) {
                    state?.setIsHydrated();
                } else {
                    console.error("Zustand hydration failed:", error);
                }
            },
        }
    )
);

export default useAuthStore;
