import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { PlatformShell } from './app/components/layout/PlatformShell';
import { DashboardView } from './app/views/DashboardView';
import { InstancesView } from './app/views/InstancesView';
import { NewInstanceView } from './app/views/NewInstanceView';
import { ModulesView } from './app/views/ModulesView';
import { EmotivaView } from './app/views/EmotivaView';
import { LogisticaView } from './app/views/LogisticaView';
import { MensajePublico } from './app/pages/MensajePublico';
import { TrackingPage } from './app/pages/TrackingPage';
import { TrackingPublico } from './app/pages/TrackingPublico';

function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Rutas públicas - sin autenticación */}
        <Route path="/m/:token" element={<MensajePublico />} />
        <Route path="/seguimiento/:trackingCode" element={<TrackingPage />} />
        <Route path="/t/:code" element={<TrackingPublico />} />
        
        {/* Rutas protegidas dentro de PlatformShell */}
        <Route path="/" element={<PlatformShell />}>
          <Route index element={<DashboardView />} />
          <Route path="instances" element={<InstancesView />} />
          <Route path="instances/new" element={<NewInstanceView />} />
          <Route path="modules" element={<ModulesView />} />
          <Route path="emotiva" element={<EmotivaView />} />
          <Route path="logistics/:tenantId" element={<LogisticaView />} />
          <Route path="logistics/demo" element={<Navigate to="/logistics/demo-tenant" replace />} />
          <Route path="updates" element={<div className="p-6"><h2 className="text-2xl font-bold">Updates</h2><p className="text-gray-600">Página de actualizaciones próximamente</p></div>} />
          <Route path="billing" element={<div className="p-6"><h2 className="text-2xl font-bold">Billing</h2><p className="text-gray-600">Página de facturación próximamente</p></div>} />
          <Route path="settings" element={<div className="p-6"><h2 className="text-2xl font-bold">Settings</h2><p className="text-gray-600">Página de configuración próximamente</p></div>} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;
