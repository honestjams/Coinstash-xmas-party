import { AdminTabs } from "@/components/admin/admin-tabs";
import { Eyebrow } from "@/components/ui/card";

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <>
      <section className="pt-4">
        <Eyebrow>Admin · Trading desk</Eyebrow>
        <h1 className="mt-2 font-display text-4xl font-extrabold tracking-tight">Control room</h1>
      </section>
      <AdminTabs />
      {children}
    </>
  );
}
