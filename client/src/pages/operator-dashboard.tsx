import { useState } from "react";
import { useUser } from "@/contexts/UserContext";
import Layout from "@/components/layout/Layout";
import Header from "@/components/layout/Header";
import OperatorInterface from "@/components/operator/OperatorInterface";

export default function OperatorDashboard() {
  const { currentUser } = useUser();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Mock operator data - in real app this would come from user context
  const operatorId = currentUser?.id || "op_001";
  const operatorName = currentUser?.name || "Operator A";

  return (
    <Layout 
      sidebarOpen={sidebarOpen} 
      onSidebarClose={() => setSidebarOpen(false)}
    >
      <Header 
        title="Operator Dashboard"
        subtitle="Manage your assigned pickups"
        onMenuClick={() => setSidebarOpen(true)}
      />

      <main className="px-4 sm:px-6 lg:px-8 py-8">
        <OperatorInterface 
          operatorId={operatorId}
          operatorName={operatorName}
        />
      </main>
    </Layout>
  );
}
