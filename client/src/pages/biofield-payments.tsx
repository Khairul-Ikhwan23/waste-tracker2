import { useState } from "react";
import { useUser } from "@/contexts/UserContext";
import Layout from "@/components/layout/Layout";
import Header from "@/components/layout/Header";
import BioFieldPayments from "@/components/biofield/BioFieldPayments";

export default function BioFieldPaymentsPage() {
  const { currentUser } = useUser();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <Layout 
      sidebarOpen={sidebarOpen} 
      onSidebarClose={() => setSidebarOpen(false)}
    >
      <Header 
        title="BioField Payments & Billing"
        subtitle="Manage customer subscriptions, monthly billing, and payment tracking"
        onMenuClick={() => setSidebarOpen(true)}
      />

      <main className="px-4 sm:px-6 lg:px-8 py-8">
        <BioFieldPayments />
      </main>
    </Layout>
  );
}
