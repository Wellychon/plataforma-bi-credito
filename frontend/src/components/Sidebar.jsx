import { NavLink } from 'react-router-dom'
import { 
  LayoutDashboard, 
  Users, 
  AlertTriangle, 
  BarChart3,
  LogOut
} from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'

const Sidebar = () => {
  const { logout, user } = useAuth()

  const menuItems = [
    {
      name: 'Dashboard',
      path: '/dashboard',
      icon: LayoutDashboard
    },
    {
      name: 'Clientes',
      path: '/clientes',
      icon: Users
    },
    {
      name: 'Análise de Risco',
      path: '/analise-risco',
      icon: AlertTriangle
    },
    {
      name: 'Relatórios',
      path: '/relatorios',
      icon: BarChart3
    }
  ]

  return (
    <div className="bg-gray-900 text-white w-64 space-y-6 py-7 px-2 absolute inset-y-0 left-0 transform -translate-x-full md:relative md:translate-x-0 transition duration-200 ease-in-out">
      {/* Logo */}
      <div className="text-center">
        <h1 className="text-2xl font-bold text-blue-400">
          BI Platform
        </h1>
        <p className="text-gray-400 text-sm mt-1">
          Análise de Crédito & Risco
        </p>
      </div>

      {/* Navigation */}
      <nav className="mt-8">
        {menuItems.map((item) => (
          <NavLink
            key={item.name}
            to={item.path}
            className={({ isActive }) =>
              `flex items-center space-x-2 py-2.5 px-4 rounded transition duration-200 hover:bg-gray-700 ${
                isActive ? 'bg-blue-600 text-white' : 'text-gray-300'
              }`
            }
          >
            <item.icon className="w-5 h-5" />
            <span>{item.name}</span>
          </NavLink>
        ))}
      </nav>

      {/* User Info & Logout */}
      <div className="absolute bottom-0 w-full px-2 py-4">
        <div className="bg-gray-800 rounded-lg p-3 mb-4">
          <p className="text-sm font-medium">{user?.email}</p>
          <p className="text-xs text-gray-400 capitalize">{user?.perfil}</p>
        </div>
        
        <button
          onClick={logout}
          className="flex items-center space-x-2 w-full py-2.5 px-4 rounded transition duration-200 hover:bg-gray-700 text-gray-300"
        >
          <LogOut className="w-5 h-5" />
          <span>Sair</span>
        </button>
      </div>
    </div>
  )
}

export default Sidebar