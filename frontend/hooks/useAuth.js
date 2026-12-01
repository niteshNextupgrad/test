
import useAuthStore from "@/store/auth-store";

const useAuth = () => {
    const user = useAuthStore((state) => state.user);
    const setUser = useAuthStore((state) => state.setUser);
    const updateUser = useAuthStore((state) => state.updateUser);
    const logout = useAuthStore((state) => state.logout);
    const isHydrated = useAuthStore((state) => state.isHydrated);

    return {
        user,
        setUser,
        updateUser,
        logout,
        isLoggedIn: !!user,
        isHydrated,
    };
};

export default useAuth;
