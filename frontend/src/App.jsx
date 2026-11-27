import { Navigate, Route, Routes } from 'react-router-dom';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import AboutPage from './pages/AboutPage.jsx';
import CampusMapPage from './pages/CampusMapPage.jsx';
import HomePage from './pages/HomePage.jsx';
import EventSettingsPage from './pages/EventSettingsPage.jsx';
import LayoutPage from './pages/LayoutPage.jsx';
import LoginPage from './pages/LoginPage.jsx';
import PersonnelDashboardPage from './pages/PersonnelDashboardPage.jsx';
import SignupPage from './pages/SignupPage.jsx';

export default function App() {
  return <Routes>
    <Route path="/" element={<HomePage />} />
    <Route path="/parking-layout" element={<LayoutPage />} />
    <Route path="/campus-map" element={<CampusMapPage />} />
    <Route path="/about" element={<AboutPage />} />
    <Route path="/login" element={<LoginPage />} />
    <Route path="/signup" element={<SignupPage />} />
    <Route element={<ProtectedRoute />}>
      <Route path="/personnel" element={<PersonnelDashboardPage />} />
      <Route path="/personnel/vehicles" element={<Navigate to="/personnel" replace />} />
    </Route>
    <Route element={<ProtectedRoute admin />}>
      <Route path="/personnel/event-settings" element={<EventSettingsPage />} />
    </Route>
    <Route path="*" element={<Navigate to="/" replace />} />
  </Routes>;
}
