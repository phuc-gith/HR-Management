import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import AdminLayout from "../components/Layout/AdminLayout";
import Login from "../features/auth/pages/Login";
import EmployeeList from "../features/employee/pages/EmployeeList";

import ContractList from "../features/employee/pages/ContractList";
import AttendanceManager from "../features/attendance/pages/AttendanceManager";
import LeaveRequestsManager from "../features/attendance/pages/LeaveRequestsManager";
import PromotionList from "../features/employee/pages/PromotionList";
import RecruitmentManager from "../features/recruitment/pages/RecruitmentManager";
import PayrollManager from "../features/payroll/pages/PayrollManager";
import BenefitsManager from "../features/payroll/pages/BenefitsManager";
import TrainingManager from "../features/employee/pages/TrainingManager";
import AnnouncementManager from "../features/communication/pages/AnnouncementManager";
import SupportTicketManager from "../features/communication/pages/SupportTicketManager";
import SecurityAuditManager from "../features/system/pages/SecurityAuditManager";
import SystemConfigManager from "../features/system/pages/SystemConfigManager";
import MainDashboard from "../features/dashboard/components/MainDashboard";
import ReportManager from "../features/dashboard/components/ReportManager";
const ProtectedAdminRoute = ({ children }) => {
  const { user, profile } = useAuth();

  if (!user) return <Navigate to="/login" replace />;
  if (profile && profile.role !== "Admin") {
    return <Navigate to="/employee/portal" replace />;
  }
  return children;
};

const AppRoutes = () => {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login />} />

        {/* Luồng quản trị tối cao của Admin bọc qua Khung Layout Xịn Sò */}
        <Route
          path="/"
          element={
            <ProtectedAdminRoute>
              <AdminLayout />
            </ProtectedAdminRoute>
          }
        >
          {/* 1. Phân hệ Dashboard thống kê */}
          <Route index element={<MainDashboard />} />

          {/* 2. Phân hệ Nhân sự đã làm hoàn chỉnh ở Bước Trước */}
          <Route path="admin/employees" element={<EmployeeList />} />

          {/* 3. Toàn bộ các Phân hệ tương lai được Neo sẵn Khung, sau này chỉ việc thay ruột Component */}
          <Route path="admin/contracts" element={<ContractList />} />
          <Route path="admin/promotions" element={<PromotionList />} />
          <Route path="admin/attendance" element={<AttendanceManager />} />
          <Route
            path="admin/leave-requests"
            element={<LeaveRequestsManager />}
          />

          <Route path="admin/payroll" element={<PayrollManager />} />
          <Route path="admin/benefits" element={<BenefitsManager />} />
          <Route path="admin/training" element={<TrainingManager />} />

          <Route path="admin/recruitment" element={<RecruitmentManager />} />

          <Route path="admin/announcements" element={<AnnouncementManager />} />
          <Route path="admin/support" element={<SupportTicketManager />} />

          <Route path="admin/security" element={<SecurityAuditManager />} />
          <Route path="admin/config" element={<SystemConfigManager />} />
          <Route path="admin/reports" element={<ReportManager />} />
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
};

export default AppRoutes;
