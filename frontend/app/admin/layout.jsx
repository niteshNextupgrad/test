
import AdminShell from '@/components/admin/AdminShell';

export const metadata = {
    title: 'Admin Dashboard | MyStore',
    description: 'Manage your MyStore e-commerce store.',
    robots: { index: false, follow: false },
};

export default function AdminLayout({ children }) {
    return (
        <AdminShell>
            {children}
        </AdminShell>
    );
}
