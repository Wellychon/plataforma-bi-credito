// Componente de Perfil Completo do Cliente
import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { 
  User, 
  TrendingUp, 
  AlertTriangle, 
  FileText, 
  Phone, 
  MessageSquare,
  DollarSign,
  Calendar,
  Activity,
  BarChart3,
  Download,
  Plus
} from 'lucide-react';
import api from '../services/api';

const ClientProfile = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [clientData, setClientData] = useState({});
  const [activeTab, setActiveTab] = useState('dashboard');
  const [interacoes, setInteracoes] = useState([]);
  const [historicoFinanceiro, setHistoricoFinanceiro] = useState([]);
  const [inadimplencias, setInadimplencias] = useState([]);
  const [bureaus, setBureaus] = useState([]);
  const [novaInteracao, setNovaInteracao] = useState({
    tipo: '',
    descricao: '',
    canal: '',
    status: 'concluida'
  });

  useEffect(() => {
    carregarDadosCliente();
  }, [id]);

  const carregarDadosCliente = async () => {
    try {
      setLoading(true);
      
      // Carregar dashboard consolidado
      const dashboardResponse = await api.get(`/clientes/${id}/dashboard`);
      setClientData(dashboardResponse.data);

      // Carregar dados específicos baseado na aba ativa
      if (activeTab === 'interacoes') {
        const interacoesResponse = await api.get(`/clientes/${id}/interacoes`);
        setInteracoes(interacoesResponse.data.interacoes);
      } else if (activeTab === 'financeiro') {
        const financeiroResponse = await api.get(`/clientes/${id}/historico-financeiro`);
        setHistoricoFinanceiro(financeiroResponse.data.historico);
      } else if (activeTab === 'inadimplencias') {
        const inadimplenciasResponse = await api.get(`/clientes/${id}/inadimplencias`);
        setInadimplencias(inadimplenciasResponse.data.inadimplencias);
      } else if (activeTab === 'bureaus') {
        const bureausResponse = await api.get(`/clientes/${id}/bureaus`);
        setBureaus(bureausResponse.data.bureaus);
      }

    } catch (error) {
      console.error('Erro ao carregar dados do cliente:', error);
    } finally {
      setLoading(false);
    }
  };

  const adicionarInteracao = async () => {
    try {
      await api.post(`/clientes/${id}/interacoes`, novaInteracao);
      setNovaInteracao({ tipo: '', descricao: '', canal: '', status: 'concluida' });
      carregarDadosCliente(); // Recarregar dados
    } catch (error) {
      console.error('Erro ao adicionar interação:', error);
    }
  };

  const gerarRelatorio = async (tipo) => {
    try {
      let endpoint = '';
      if (tipo === 'cliente-pdf') endpoint = '/reports/clientes/pdf';
      else if (tipo === 'risco-excel') endpoint = '/reports/risco/excel';
      else if (tipo === 'inadimplencia-pdf') endpoint = '/reports/inadimplencia/pdf';

      const response = await api.post(endpoint, {
        filtros: { cliente_id: id }
      });

      alert(`Relatório ${response.data.relatorio.filename} gerado com sucesso!`);
    } catch (error) {
      console.error('Erro ao gerar relatório:', error);
    }
  };

  if (loading) {
    return (
      <div className="p-6 flex items-center justify-center">
        <div className="text-lg">Carregando perfil do cliente...</div>
      </div>
    );
  }

  const { cliente, score, estatisticas_financeiras, inadimplencias: inadStats, interacoes_recentes } = clientData;

  return (
    <div className="p-6 max-w-7xl mx-auto">
      {/* Header do Cliente */}
      <div className="bg-white rounded-lg shadow-md p-6 mb-6">
        <div className="flex items-start justify-between">
          <div className="flex items-center space-x-4">
            <div className="w-16 h-16 bg-blue-500 rounded-full flex items-center justify-center text-white text-2xl font-bold">
              {cliente?.nome?.charAt(0)}
            </div>
            <div>
              <h1 className="text-2xl font-bold text-gray-800">{cliente?.nome}</h1>
              <p className="text-gray-600">{cliente?.email}</p>
              <p className="text-sm text-gray-500">{cliente?.telefone} • {cliente?.setor}</p>
            </div>
          </div>
          
          <div className="text-right">
            {score && (
              <div className="mb-2">
                <span className="text-3xl font-bold text-blue-600">{score.score_credito}</span>
                <div className={`inline-block ml-2 px-3 py-1 rounded-full text-sm font-medium ${
                  score.classificacao_risco === 'baixo' ? 'bg-green-100 text-green-800' :
                  score.classificacao_risco === 'medio' ? 'bg-yellow-100 text-yellow-800' :
                  'bg-red-100 text-red-800'
                }`}>
                  Risco {score.classificacao_risco}
                </div>
              </div>
            )}
            <div className="space-x-2">
              <button
                onClick={() => gerarRelatorio('cliente-pdf')}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center space-x-2"
              >
                <Download size={16} />
                <span>Relatório</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Métricas Rápidas */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-6">
        <div className="bg-white p-6 rounded-lg shadow-md">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Volume Total</p>
              <p className="text-2xl font-bold text-gray-900">
                R$ {parseFloat(estatisticas_financeiras?.volume_total || 0).toLocaleString('pt-BR')}
              </p>
            </div>
            <DollarSign className="h-8 w-8 text-green-600" />
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg shadow-md">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Transações</p>
              <p className="text-2xl font-bold text-gray-900">
                {estatisticas_financeiras?.total_transacoes || 0}
              </p>
            </div>
            <Activity className="h-8 w-8 text-blue-600" />
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg shadow-md">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Ticket Médio</p>
              <p className="text-2xl font-bold text-gray-900">
                R$ {parseFloat(estatisticas_financeiras?.ticket_medio || 0).toLocaleString('pt-BR')}
              </p>
            </div>
            <BarChart3 className="h-8 w-8 text-purple-600" />
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg shadow-md">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Inadimplências</p>
              <p className="text-2xl font-bold text-red-600">
                R$ {parseFloat(inadStats?.valor_total || 0).toLocaleString('pt-BR')}
              </p>
            </div>
            <AlertTriangle className="h-8 w-8 text-red-600" />
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="bg-white rounded-lg shadow-md">
        <div className="border-b border-gray-200">
          <nav className="-mb-px flex space-x-8 px-6">
            {[
              { key: 'dashboard', label: 'Dashboard', icon: BarChart3 },
              { key: 'interacoes', label: 'Interações', icon: MessageSquare },
              { key: 'financeiro', label: 'Histórico Financeiro', icon: DollarSign },
              { key: 'inadimplencias', label: 'Inadimplências', icon: AlertTriangle },
              { key: 'bureaus', label: 'Bureaus', icon: FileText }
            ].map((tab) => (
              <button
                key={tab.key}
                onClick={() => {
                  setActiveTab(tab.key);
                  carregarDadosCliente();
                }}
                className={`${
                  activeTab === tab.key
                    ? 'border-blue-500 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700'
                } whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm flex items-center space-x-2`}
              >
                <tab.icon size={16} />
                <span>{tab.label}</span>
              </button>
            ))}
          </nav>
        </div>

        <div className="p-6">
          {/* Dashboard Tab */}
          {activeTab === 'dashboard' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Interações Recentes por Tipo */}
                <div className="bg-gray-50 rounded-lg p-4">
                  <h3 className="font-semibold text-gray-800 mb-4">Interações Últimos 30 Dias</h3>
                  {interacoes_recentes?.map((item, index) => (
                    <div key={index} className="flex justify-between items-center py-2">
                      <span className="capitalize">{item.tipo}</span>
                      <span className="font-semibold">{item.quantidade}</span>
                    </div>
                  ))}
                </div>

                {/* Informações de Score */}
                {score && (
                  <div className="bg-gray-50 rounded-lg p-4">
                    <h3 className="font-semibold text-gray-800 mb-4">Análise de Risco</h3>
                    <div className="space-y-2">
                      <div className="flex justify-between">
                        <span>Score:</span>
                        <span className="font-semibold">{score.score_credito}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Limite Sugerido:</span>
                        <span className="font-semibold text-green-600">
                          R$ {score.limite_credito_sugerido?.toLocaleString('pt-BR')}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span>Taxa Sugerida:</span>
                        <span className="font-semibold">{score.taxa_juros_sugerida}% a.m.</span>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Interações Tab */}
          {activeTab === 'interacoes' && (
            <div className="space-y-6">
              {/* Formulário Nova Interação */}
              <div className="bg-gray-50 rounded-lg p-4">
                <h3 className="font-semibold text-gray-800 mb-4 flex items-center">
                  <Plus size={16} className="mr-2" />
                  Nova Interação
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                  <select
                    value={novaInteracao.tipo}
                    onChange={(e) => setNovaInteracao({...novaInteracao, tipo: e.target.value})}
                    className="p-2 border border-gray-300 rounded-lg"
                  >
                    <option value="">Tipo</option>
                    <option value="ligacao">Ligação</option>
                    <option value="email">Email</option>
                    <option value="reuniao">Reunião</option>
                    <option value="visita">Visita</option>
                  </select>
                  
                  <select
                    value={novaInteracao.canal}
                    onChange={(e) => setNovaInteracao({...novaInteracao, canal: e.target.value})}
                    className="p-2 border border-gray-300 rounded-lg"
                  >
                    <option value="">Canal</option>
                    <option value="telefone">Telefone</option>
                    <option value="email">Email</option>
                    <option value="whatsapp">WhatsApp</option>
                    <option value="presencial">Presencial</option>
                  </select>

                  <input
                    type="text"
                    placeholder="Descrição da interação"
                    value={novaInteracao.descricao}
                    onChange={(e) => setNovaInteracao({...novaInteracao, descricao: e.target.value})}
                    className="p-2 border border-gray-300 rounded-lg"
                  />

                  <button
                    onClick={adicionarInteracao}
                    className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                  >
                    Adicionar
                  </button>
                </div>
              </div>

              {/* Lista de Interações */}
              <div className="space-y-4">
                {interacoes.map((interacao) => (
                  <div key={interacao.id} className="border border-gray-200 rounded-lg p-4">
                    <div className="flex items-start justify-between">
                      <div>
                        <h4 className="font-semibold capitalize">{interacao.tipo}</h4>
                        <p className="text-gray-600 mt-1">{interacao.descricao}</p>
                        <div className="flex items-center space-x-4 mt-2 text-sm text-gray-500">
                          <span>Canal: {interacao.canal}</span>
                          <span>Por: {interacao.usuario_nome}</span>
                          <span>{new Date(interacao.created_at).toLocaleString('pt-BR')}</span>
                        </div>
                      </div>
                      <div className={`px-2 py-1 rounded text-xs font-medium ${
                        interacao.status === 'concluida' ? 'bg-green-100 text-green-800' :
                        'bg-yellow-100 text-yellow-800'
                      }`}>
                        {interacao.status}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Histórico Financeiro Tab */}
          {activeTab === 'financeiro' && (
            <div className="space-y-4">
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Data
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Tipo
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Valor
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Descrição
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {historicoFinanceiro.map((item) => (
                      <tr key={item.id}>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                          {new Date(item.data_transacao).toLocaleDateString('pt-BR')}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 capitalize">
                          {item.tipo_transacao}
                        </td>
                        <td className={`px-6 py-4 whitespace-nowrap text-sm font-medium ${
                          parseFloat(item.valor) >= 0 ? 'text-green-600' : 'text-red-600'
                        }`}>
                          R$ {parseFloat(item.valor).toLocaleString('pt-BR')}
                        </td>
                        <td className="px-6 py-4 text-sm text-gray-900">
                          {item.descricao}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Inadimplências Tab */}
          {activeTab === 'inadimplencias' && (
            <div className="space-y-4">
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Valor
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Dias Atraso
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Vencimento
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Status
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {inadimplencias.map((item) => (
                      <tr key={item.id}>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-red-600">
                          R$ {parseFloat(item.valor_divida).toLocaleString('pt-BR')}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                          {item.dias_atraso} dias
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                          {new Date(item.data_vencimento).toLocaleDateString('pt-BR')}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className={`px-2 py-1 rounded text-xs font-medium ${
                            item.status === 'pendente' ? 'bg-red-100 text-red-800' :
                            'bg-green-100 text-green-800'
                          }`}>
                            {item.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Bureaus Tab */}
          {activeTab === 'bureaus' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {bureaus.map((bureau) => (
                  <div key={bureau.id} className="bg-gray-50 rounded-lg p-4">
                    <h4 className="font-semibold text-gray-800 mb-2">{bureau.bureau}</h4>
                    <div className="space-y-2">
                      <div className="flex justify-between">
                        <span>Score:</span>
                        <span className="font-semibold">{bureau.score}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Status:</span>
                        <span className={`font-semibold ${
                          bureau.status === 'positivo' ? 'text-green-600' : 'text-red-600'
                        }`}>
                          {bureau.status}
                        </span>
                      </div>
                      <div className="text-xs text-gray-500">
                        Consultado em: {new Date(bureau.data_consulta).toLocaleDateString('pt-BR')}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ClientProfile;