import { useState, useEffect } from 'react'
import { toast } from 'react-hot-toast'
import { 
  AlertTriangle, 
  TrendingUp, 
  TrendingDown, 
  DollarSign, 
  Calculator,
  User,
  Building,
  CheckCircle,
  XCircle
} from 'lucide-react'
import api from '../services/api'

const RiskAnalysis = () => {
  const [clientes, setClientes] = useState([])
  const [selectedCliente, setSelectedCliente] = useState('')
  const [riskResult, setRiskResult] = useState(null)
  const [loading, setLoading] = useState(false)
  const [loadingClientes, setLoadingClientes] = useState(true)

  useEffect(() => {
    fetchClientes()
  }, [])

  const fetchClientes = async () => {
    try {
      const response = await api.get('/crm/clientes')
      setClientes(response.data.clientes || [])
    } catch (error) {
      toast.error('Erro ao carregar clientes')
    } finally {
      setLoadingClientes(false)
    }
  }

  const calculateRisk = async () => {
    if (!selectedCliente) {
      toast.error('Selecione um cliente para análise')
      return
    }

    setLoading(true)
    try {
      const response = await api.post(`/risk/calculate/${selectedCliente}`)
      setRiskResult(response.data)
      toast.success('Análise de risco realizada com sucesso!')
    } catch (error) {
      toast.error(error.response?.data?.error || 'Erro ao calcular risco')
    } finally {
      setLoading(false)
    }
  }

  const getRiskColor = (classification) => {
    switch (classification?.toLowerCase()) {
      case 'baixo':
        return 'text-green-600 bg-green-100'
      case 'médio':
        return 'text-yellow-600 bg-yellow-100'
      case 'alto':
        return 'text-red-600 bg-red-100'
      default:
        return 'text-gray-600 bg-gray-100'
    }
  }

  const getRiskIcon = (classification) => {
    switch (classification?.toLowerCase()) {
      case 'baixo':
        return <CheckCircle className="w-6 h-6 text-green-600" />
      case 'médio':
        return <AlertTriangle className="w-6 h-6 text-yellow-600" />
      case 'alto':
        return <XCircle className="w-6 h-6 text-red-600" />
      default:
        return <AlertTriangle className="w-6 h-6 text-gray-600" />
    }
  }

  const selectedClienteData = clientes.find(c => c.id === selectedCliente)

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Análise de Risco</h1>
        <p className="text-gray-600">Calcule e visualize o score de crédito dos seus clientes</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Selection Panel */}
        <div className="lg:col-span-1">
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">
              Selecionar Cliente
            </h2>

            {loadingClientes ? (
              <div className="flex items-center justify-center py-8">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
              </div>
            ) : (
              <>
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Escolha o cliente para análise:
                    </label>
                    <select
                      value={selectedCliente}
                      onChange={(e) => {
                        setSelectedCliente(e.target.value)
                        setRiskResult(null)
                      }}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="">Selecione um cliente...</option>
                      {clientes.map((cliente) => (
                        <option key={cliente.id} value={cliente.id}>
                          {cliente.nome}
                        </option>
                      ))}
                    </select>
                  </div>

                  {selectedClienteData && (
                    <div className="bg-gray-50 rounded-lg p-4">
                      <h3 className="font-medium text-gray-900 mb-3">Dados do Cliente:</h3>
                      <div className="space-y-2 text-sm">
                        <div className="flex items-center space-x-2">
                          {selectedClienteData.tipo_pessoa === 'pessoa_fisica' ? 
                            <User className="w-4 h-4 text-gray-500" /> : 
                            <Building className="w-4 h-4 text-gray-500" />
                          }
                          <span className="font-medium">{selectedClienteData.nome}</span>
                        </div>
                        <div className="text-gray-600">
                          <strong>Email:</strong> {selectedClienteData.email}
                        </div>
                        <div className="text-gray-600">
                          <strong>CPF/CNPJ:</strong> {selectedClienteData.cpf_cnpj}
                        </div>
                        {selectedClienteData.setor && (
                          <div className="text-gray-600">
                            <strong>Setor:</strong> {selectedClienteData.setor}
                          </div>
                        )}
                        {selectedClienteData.faturamento_anual && (
                          <div className="text-gray-600">
                            <strong>Faturamento:</strong> R$ {Number(selectedClienteData.faturamento_anual).toLocaleString()}
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  <button
                    onClick={calculateRisk}
                    disabled={!selectedCliente || loading}
                    className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed text-white px-4 py-3 rounded-lg flex items-center justify-center space-x-2 transition-colors"
                  >
                    <Calculator className="w-5 h-5" />
                    <span>{loading ? 'Calculando...' : 'Calcular Risco'}</span>
                  </button>
                </div>
              </>
            )}
          </div>
        </div>

        {/* Results Panel */}
        <div className="lg:col-span-2">
          {riskResult ? (
            <div className="space-y-6">
              {/* Score Overview */}
              <div className="bg-white rounded-lg shadow p-6">
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-xl font-semibold text-gray-900">
                    Resultado da Análise
                  </h2>
                  {getRiskIcon(riskResult.classificacao)}
                </div>

                <div className="grid grid-cols-2 gap-6">
                  {/* Score */}
                  <div className="text-center">
                    <div className="text-3xl font-bold text-gray-900 mb-2">
                      {riskResult.score}
                    </div>
                    <div className="text-sm text-gray-600">Score de Crédito</div>
                    <div className="mt-2">
                      <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${getRiskColor(riskResult.classificacao)}`}>
                        {riskResult.classificacao?.toUpperCase()} RISCO
                      </span>
                    </div>
                  </div>

                  {/* Classification Details */}
                  <div className="space-y-3">
                    <div className="flex justify-between">
                      <span className="text-gray-600">Classificação:</span>
                      <span className="font-medium capitalize">{riskResult.classificacao}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Data da Análise:</span>
                      <span className="font-medium">
                        {new Date(riskResult.data_calculo).toLocaleDateString('pt-BR')}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Financial Details */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Credit Limit */}
                <div className="bg-white rounded-lg shadow p-6">
                  <div className="flex items-center space-x-3 mb-4">
                    <div className="p-2 bg-green-100 rounded-lg">
                      <DollarSign className="w-6 h-6 text-green-600" />
                    </div>
                    <div>
                      <h3 className="text-lg font-semibold text-gray-900">Limite de Crédito</h3>
                      <p className="text-sm text-gray-600">Valor máximo recomendado</p>
                    </div>
                  </div>
                  <div className="text-2xl font-bold text-green-600">
                    R$ {riskResult.limite_credito?.toLocaleString()}
                  </div>
                </div>

                {/* Interest Rate */}
                <div className="bg-white rounded-lg shadow p-6">
                  <div className="flex items-center space-x-3 mb-4">
                    <div className="p-2 bg-blue-100 rounded-lg">
                      <TrendingUp className="w-6 h-6 text-blue-600" />
                    </div>
                    <div>
                      <h3 className="text-lg font-semibold text-gray-900">Taxa de Juros</h3>
                      <p className="text-sm text-gray-600">Recomendada para o perfil</p>
                    </div>
                  </div>
                  <div className="text-2xl font-bold text-blue-600">
                    {riskResult.taxa_juros}% a.m.
                  </div>
                </div>
              </div>

              {/* Score Range Indicator */}
              <div className="bg-white rounded-lg shadow p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">
                  Faixa de Score
                </h3>
                <div className="relative">
                  <div className="flex justify-between text-sm text-gray-600 mb-2">
                    <span>300</span>
                    <span>500</span>
                    <span>700</span>
                    <span>850</span>
                  </div>
                  <div className="h-4 bg-gradient-to-r from-red-200 via-yellow-200 to-green-200 rounded-full">
                    <div 
                      className="h-4 bg-gradient-to-r from-red-500 via-yellow-500 to-green-500 rounded-full relative"
                      style={{ width: `${((riskResult.score - 300) / 550) * 100}%` }}
                    >
                      <div className="absolute top-0 right-0 w-2 h-4 bg-gray-800 rounded-full transform translate-x-1"></div>
                    </div>
                  </div>
                  <div className="flex justify-between text-xs text-gray-500 mt-1">
                    <span>Alto Risco</span>
                    <span>Médio Risco</span>
                    <span>Baixo Risco</span>
                  </div>
                </div>
                <div className="mt-3 text-center">
                  <span className="text-lg font-semibold">Score: {riskResult.score}</span>
                </div>
              </div>

              {/* Recommendations */}
              <div className="bg-white rounded-lg shadow p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">
                  Recomendações
                </h3>
                <div className="space-y-3">
                  {riskResult.classificacao === 'baixo' && (
                    <div className="flex items-start space-x-3 p-3 bg-green-50 rounded-lg">
                      <CheckCircle className="w-5 h-5 text-green-600 mt-0.5" />
                      <div>
                        <p className="text-sm font-medium text-green-800">Perfil de Baixo Risco</p>
                        <p className="text-sm text-green-700">
                          Cliente com excelente perfil de crédito. Recomendado para aprovação com condições favoráveis.
                        </p>
                      </div>
                    </div>
                  )}
                  
                  {riskResult.classificacao === 'médio' && (
                    <div className="flex items-start space-x-3 p-3 bg-yellow-50 rounded-lg">
                      <AlertTriangle className="w-5 h-5 text-yellow-600 mt-0.5" />
                      <div>
                        <p className="text-sm font-medium text-yellow-800">Perfil de Risco Moderado</p>
                        <p className="text-sm text-yellow-700">
                          Cliente com perfil intermediário. Recomendado análise adicional e condições moderadas.
                        </p>
                      </div>
                    </div>
                  )}
                  
                  {riskResult.classificacao === 'alto' && (
                    <div className="flex items-start space-x-3 p-3 bg-red-50 rounded-lg">
                      <XCircle className="w-5 h-5 text-red-600 mt-0.5" />
                      <div>
                        <p className="text-sm font-medium text-red-800">Perfil de Alto Risco</p>
                        <p className="text-sm text-red-700">
                          Cliente com perfil de alto risco. Recomendada análise criteriosa e condições restritivas.
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          ) : (
            <div className="bg-white rounded-lg shadow p-12">
              <div className="text-center">
                <Calculator className="w-16 h-16 text-gray-400 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">
                  Nenhuma análise realizada
                </h3>
                <p className="text-gray-600 mb-6">
                  Selecione um cliente e clique em "Calcular Risco" para ver os resultados da análise.
                </p>
                {clientes.length === 0 && (
                  <p className="text-sm text-gray-500">
                    Você precisa ter clientes cadastrados para realizar análises de risco.
                  </p>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default RiskAnalysis