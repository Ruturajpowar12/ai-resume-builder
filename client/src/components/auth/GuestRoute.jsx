import { Navigate } from 'react-router-dom';
import { useAuth } from '../../context/useAuth';

function GuestRoute({ children }) {
  const { isAuthenticated } = useAuth();
  return isAuthenticated ? <Navigate to="/app" replace /> : children;
}

export default GuestRoute;
