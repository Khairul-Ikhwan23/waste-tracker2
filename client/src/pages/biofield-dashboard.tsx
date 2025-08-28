import { useState } from "react";
import { useUser } from "@/contexts/UserContext";
import Layout from "@/components/layout/Layout";
import Header from "@/components/layout/Header";
import BioFieldDashboard from "@/components/biofield/BioFieldDashboard";

export default function BioFieldDashboardPage() {
  const { currentUser } = useUser();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <Layout 
      sidebarOpen={sidebarOpen} 
      onSidebarClose={() => setSidebarOpen(false)}
    >
      <Header 
        title="BioField Operations Dashboard"
        subtitle="Manage pickup requests and operator assignments"
        onMenuClick={() => setSidebarOpen(true)}
      />

      <main className="px-4 sm:px-6 lg:px-8 py-8">
        <BioFieldDashboard />
      </main>
    </Layout>
  );
}
