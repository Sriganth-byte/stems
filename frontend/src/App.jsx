import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './auth/AuthContext';
import RoleBasedRoute from './auth/RoleBasedRoute';
import Layout from './components/common/Layout';
import ToastContainer from './components/common/Toast';

import Login from './pages/Login';
import Landing from './pages/Landing';
import NotFound from './pages/NotFound';
import Unauthorized from './pages/Unauthorized';
import Profile from './pages/Profile';

import AdminDashboard from './pages/admin/AdminDashboard';
import UserManagement from './pages/admin/UserManagement';
import DepartmentManagement from './pages/admin/DepartmentManagement';
import ProjectMonitoring from './pages/admin/ProjectMonitoring';
import TaskMonitoring from './pages/admin/TaskMonitoring';
import Reports from './pages/admin/Reports';
import AuditLogs from './pages/admin/AuditLogs';

import DepartmentDashboard from './pages/departmentHead/DepartmentDashboard';
import DepartmentProjects from './pages/departmentHead/DepartmentProjects';
import DepartmentEmployees from './pages/departmentHead/DepartmentEmployees';
import DepartmentReports from './pages/departmentHead/DepartmentReports';
import DepartmentTasks from './pages/departmentHead/DepartmentTasks';

import ManagerDashboard from './pages/projectManager/ManagerDashboard';
import ManageProjects from './pages/projectManager/ManageProjects';
import ManageTasks from './pages/projectManager/ManageTasks';
import TeamWorkload from './pages/projectManager/TeamWorkload';
import TaskReviews from './pages/projectManager/TaskReviews';
import ManagerReports from './pages/projectManager/ManagerReports';

import EmployeeDashboard from './pages/employee/EmployeeDashboard';
import MyTasks from './pages/employee/MyTasks';
import MyPerformance from './pages/employee/MyPerformance';

import ClientDashboard from './pages/client/ClientDashboard';
import ClientProjects from './pages/client/ClientProjects';
import ProjectFeedback from './pages/client/ProjectFeedback';

import ViewerDashboard from './pages/viewer/ViewerDashboard';
import ViewerReports from './pages/viewer/ViewerReports';

import AdminLayout from './components/admin/AdminLayout';
import SystemSettings from './pages/admin/SystemSettings';

const AdminRoutes = () => (
  <Routes>
    <Route element={<AdminLayout />}>
      <Route index element={<Navigate to="dashboard" replace />} />
      <Route path="dashboard" element={<AdminDashboard />} />
      <Route path="users" element={<UserManagement />} />
      <Route path="departments" element={<DepartmentManagement />} />
      <Route path="projects" element={<ProjectMonitoring />} />
      <Route path="tasks" element={<TaskMonitoring />} />
      <Route path="reports" element={<Reports />} />
      <Route path="audit-logs" element={<AuditLogs />} />
      <Route path="settings" element={<SystemSettings />} />
    </Route>
  </Routes>
);

const DepartmentHeadRoutes = () => (
  <Layout>
    <Routes>
      <Route index element={<Navigate to="dashboard" replace />} />
      <Route path="dashboard" element={<DepartmentDashboard />} />
      <Route path="projects" element={<DepartmentProjects />} />
      <Route path="employees" element={<DepartmentEmployees />} />
      <Route path="tasks" element={<DepartmentTasks />} />
      <Route path="reports" element={<DepartmentReports />} />
    </Routes>
  </Layout>
);

const ManagerRoutes = () => (
  <Layout>
    <Routes>
      <Route index element={<Navigate to="dashboard" replace />} />
      <Route path="dashboard" element={<ManagerDashboard />} />
      <Route path="projects" element={<ManageProjects />} />
      <Route path="tasks" element={<ManageTasks />} />
      <Route path="reviews" element={<TaskReviews />} />
      <Route path="workload" element={<TeamWorkload />} />
      <Route path="reports" element={<ManagerReports />} />
    </Routes>
  </Layout>
);

const EmployeeRoutes = () => (
  <Layout>
    <Routes>
      <Route index element={<Navigate to="dashboard" replace />} />
      <Route path="dashboard" element={<EmployeeDashboard />} />
      <Route path="tasks" element={<MyTasks />} />
      <Route path="performance" element={<MyPerformance />} />
    </Routes>
  </Layout>
);

const ClientRoutes = () => (
  <Layout>
    <Routes>
      <Route index element={<Navigate to="dashboard" replace />} />
      <Route path="dashboard" element={<ClientDashboard />} />
      <Route path="projects" element={<ClientProjects />} />
      <Route path="feedback" element={<ProjectFeedback />} />
    </Routes>
  </Layout>
);

const ViewerRoutes = () => (
  <Layout>
    <Routes>
      <Route index element={<Navigate to="dashboard" replace />} />
      <Route path="dashboard" element={<ViewerDashboard />} />
      <Route path="reports" element={<ViewerReports />} />
    </Routes>
  </Layout>
);

const AppRoutes = () => {
  const { user } = useAuth();

  const PublicRoute = ({ children }) => {
    if (user) {
      const roleRoutes = {
        ADMIN: '/admin/dashboard',
        DEPARTMENT_HEAD: '/department/dashboard',
        PROJECT_MANAGER: '/manager/dashboard',
        EMPLOYEE: '/employee/dashboard',
        CLIENT: '/client/dashboard',
        VIEWER: '/viewer/dashboard',
      };
      return <Navigate to={roleRoutes[user.role] || '/login'} replace />;
    }
    return children;
  };

  return (
    <Routes>
      <Route path="/" element={<PublicRoute><Landing /></PublicRoute>} />
      <Route path="/login" element={<PublicRoute><Login /></PublicRoute>} />
      <Route path="/unauthorized" element={<Unauthorized />} />
      <Route path="/profile" element={<RoleBasedRoute allowedRoles={['ADMIN', 'DEPARTMENT_HEAD', 'PROJECT_MANAGER', 'EMPLOYEE', 'CLIENT', 'VIEWER']}><Layout><Profile /></Layout></RoleBasedRoute>} />
      <Route path="/admin/*" element={<RoleBasedRoute allowedRoles={['ADMIN']}><AdminRoutes /></RoleBasedRoute>} />
      <Route path="/department/*" element={<RoleBasedRoute allowedRoles={['DEPARTMENT_HEAD']}><DepartmentHeadRoutes /></RoleBasedRoute>} />
      <Route path="/manager/*" element={<RoleBasedRoute allowedRoles={['PROJECT_MANAGER']}><ManagerRoutes /></RoleBasedRoute>} />
      <Route path="/employee/*" element={<RoleBasedRoute allowedRoles={['EMPLOYEE']}><EmployeeRoutes /></RoleBasedRoute>} />
      <Route path="/client/*" element={<RoleBasedRoute allowedRoles={['CLIENT']}><ClientRoutes /></RoleBasedRoute>} />
      <Route path="/viewer/*" element={<RoleBasedRoute allowedRoles={['VIEWER']}><ViewerRoutes /></RoleBasedRoute>} />
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
};

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
        <ToastContainer />
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
