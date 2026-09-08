import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { RequireAuth, RequireRole } from './components/ProtectedRoute';
import { AppShell } from './components/AppShell';
import { PortalShell } from './components/PortalShell';
import { Login } from './screens/auth/Login';
import { Dashboard } from './screens/Dashboard';
import { Enquiries } from './screens/Enquiries';
import { NewEnquiry } from './screens/NewEnquiry';
import { Students } from './screens/Students';
import { StudentProfile } from './screens/StudentProfile';
import { Fees } from './screens/Fees';
import { Attendance } from './screens/Attendance';
import { Reports } from './screens/Reports';
import { Reminders } from './screens/Reminders';
import { Expenses } from './screens/Expenses';
import { Counsellors } from './screens/Counsellors';
import { PortalHome } from './screens/portal/PortalHome';

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/login" element={<Login />} />

            <Route element={<RequireAuth />}>
              {/* staff (director/counsellor) — a student landing here bounces to /portal */}
              <Route element={<RequireRole roles={['director', 'counsellor']} />}>
                <Route element={<AppShell />}>
                  <Route index element={<Dashboard />} />
                  <Route path="enquiries" element={<Enquiries />} />
                  <Route path="enquiries/new" element={<NewEnquiry />} />
                  <Route path="students" element={<Students />} />
                  <Route path="students/:id" element={<StudentProfile />} />
                  <Route path="fees" element={<Fees />} />
                  <Route path="attendance" element={<Attendance />} />
                  <Route path="reminders" element={<Reminders />} />

                  <Route element={<RequireRole roles={['director']} />}>
                    <Route path="expenses" element={<Expenses />} />
                    <Route path="reports" element={<Reports />} />
                    <Route path="counsellors" element={<Counsellors />} />
                  </Route>
                </Route>
              </Route>

              {/* study-abroad students — staff landing here bounces to / */}
              <Route element={<RequireRole roles={['student']} />}>
                <Route element={<PortalShell />}>
                  <Route path="portal" element={<PortalHome />} />
                </Route>
              </Route>
            </Route>
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </ThemeProvider>
  );
}
