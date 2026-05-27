import { Route, Routes } from 'react-router-dom';
import Dashboard from './components/Dashboard.jsx';
import IncidentDetail from './components/IncidentDetail.jsx';

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Dashboard />} />
      <Route path="/incidents/:id" element={<IncidentDetail />} />
    </Routes>
  );
}
