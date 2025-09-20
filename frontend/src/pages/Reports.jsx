// Página de Relatórios
import React, { useState, useEffect } from 'react';
import { 
  FileText, 
  Download, 
  BarChart3, 
  AlertTriangle, 
  Users, 
  Calendar,
  Filter,
  Trash2,
  Eye,
  RefreshCw
} from 'lucide-react';
import { toast } from 'react-hot-toast';
import api from '../services/api';

const Reports = () => {
  const [relatorios, setRelatorios] = useState([]);
  const [loading, setLoading] = useState(false);
  const [generatingReport, setGeneratingReport] = useState('');

  useEffect(() => {
    carregarRelatorios();
  }, []);

  const carregarRelatorios = async () => {
    try {
      const response = await api.get('/reports/lista');
      setRelatorios(response.data.relatorios);
    } catch (error) {
      console.error('Erro ao carregar relatórios:', error);
    }
  };

  const gerarRelatorio = async (tipo) => {
    try {
      setGeneratingReport(tipo);
      let endpoint = '';
      let filtros = {};

      switch (tipo) {
        case 'clientes-pdf':
          endpoint = '/reports/clientes/pdf';
          break;
        case 'risco-excel':
          endpoint = '/reports/risco/excel';
          break;
        case 'inadimplencia-pdf':
          endpoint = '/reports/inadimplencia/pdf';
          break;
        default:
          return;
      }

      const response = await api.post(endpoint, { filtros });
      
      toast.success(`Relatório ${response.data.relatorio.filename} gerado com sucesso!`);
      carregarRelatorios(); // Recarregar lista
    } catch (error) {
      toast.error('Erro ao gerar relatório');
      console.error('Erro:', error);
    } finally {
      setGeneratingReport('');
    }
  };

  const downloadRelatorio = async (filename) => {
    try {
      const response = await api.get(`/reports/download/${filename}`, {
        responseType: 'blob'
      });

      // Criar URL para download
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', filename);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);

      toast.success('Download iniciado!');
    } catch (error) {
      toast.error('Erro ao fazer download do relatório');
      console.error('Erro:', error);
    }
  };

  const removerRelatorio = async (filename) => {
    if (window.confirm('Deseja realmente remover este relatório?')) {
      try {
        await api.delete(`/reports/${filename}`);
        toast.success('Relatório removido com sucesso!');
        carregarRelatorios();
      } catch (error) {
        toast.error('Erro ao remover relatório');
        console.error('Erro:', error);
      }
    }
  };

  const formatFileSize = (bytes) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const getFileIcon = (tipo) => {
    switch (tipo) {
      case 'pdf':
        return <FileText className="h-8 w-8 text-red-600" />;
      case 'xlsx':
        return <BarChart3 className="h-8 w-8 text-green-600" />;
      default:
        return <FileText className="h-8 w-8 text-gray-600" />;
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Relatórios</h1>
          <p className="text-gray-600">Gere e gerencie seus relatórios empresariais</p>
        </div>
        <button
          onClick={carregarRelatorios}
          className="flex items-center space-x-2 px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700"
        >
          <RefreshCw className="w-4 h-4" />
          <span>Atualizar</span>
        </button>
      </div>

      {/* Tipos de Relatórios */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Relatório de Clientes */}
        <div className="bg-white rounded-lg shadow-md p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center space-x-3">
              <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                <Users className="w-6 h-6 text-blue-600" />
              </div>
              <div>
                <h3 className="text-lg font-semibold text-gray-900">Relatório de Clientes</h3>
                <p className="text-sm text-gray-600">Lista completa com estatísticas</p>
              </div>
            </div>
          </div>
          
          <div className="space-y-2 mb-4">
            <div className="text-sm text-gray-600">
              • Dados completos dos clientes
            </div>
            <div className="text-sm text-gray-600">
              • Volume transacional
            </div>
            <div className="text-sm text-gray-600">
              • Histórico de análises de risco
            </div>
          </div>

          <button
            onClick={() => gerarRelatorio('clientes-pdf')}
            disabled={generatingReport === 'clientes-pdf'}
            className="w-full flex items-center justify-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {generatingReport === 'clientes-pdf' ? (
              <RefreshCw className="w-4 h-4 animate-spin" />
            ) : (
              <Download className="w-4 h-4" />
            )}
            <span>Gerar PDF</span>
          </button>
        </div>

        {/* Relatório de Risco */}
        <div className="bg-white rounded-lg shadow-md p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center space-x-3">
              <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
                <BarChart3 className="w-6 h-6 text-green-600" />
              </div>
              <div>
                <h3 className="text-lg font-semibold text-gray-900">Análise de Risco</h3>
                <p className="text-sm text-gray-600">Scores e classificações detalhadas</p>
              </div>
            </div>
          </div>
          
          <div className="space-y-2 mb-4">
            <div className="text-sm text-gray-600">
              • Scores de crédito
            </div>
            <div className="text-sm text-gray-600">
              • Classificações de risco
            </div>
            <div className="text-sm text-gray-600">
              • Limites sugeridos
            </div>
          </div>

          <button
            onClick={() => gerarRelatorio('risco-excel')}
            disabled={generatingReport === 'risco-excel'}
            className="w-full flex items-center justify-center space-x-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {generatingReport === 'risco-excel' ? (
              <RefreshCw className="w-4 h-4 animate-spin" />
            ) : (
              <Download className="w-4 h-4" />
            )}
            <span>Gerar Excel</span>
          </button>
        </div>

        {/* Relatório de Inadimplência */}
        <div className="bg-white rounded-lg shadow-md p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center space-x-3">
              <div className="w-12 h-12 bg-red-100 rounded-lg flex items-center justify-center">
                <AlertTriangle className="w-6 h-6 text-red-600" />
              </div>
              <div>
                <h3 className="text-lg font-semibold text-gray-900">Inadimplência</h3>
                <p className="text-sm text-gray-600">Acompanhamento de pendências</p>
              </div>
            </div>
          </div>
          
          <div className="space-y-2 mb-4">
            <div className="text-sm text-gray-600">
              • Casos de inadimplência
            </div>
            <div className="text-sm text-gray-600">
              • Valores em atraso
            </div>
            <div className="text-sm text-gray-600">
              • Status e prazos
            </div>
          </div>

          <button
            onClick={() => gerarRelatorio('inadimplencia-pdf')}
            disabled={generatingReport === 'inadimplencia-pdf'}
            className="w-full flex items-center justify-center space-x-2 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {generatingReport === 'inadimplencia-pdf' ? (
              <RefreshCw className="w-4 h-4 animate-spin" />
            ) : (
              <Download className="w-4 h-4" />
            )}
            <span>Gerar PDF</span>
          </button>
        </div>
      </div>

      {/* Lista de Relatórios Gerados */}
      <div className="bg-white rounded-lg shadow-md">
        <div className="px-6 py-4 border-b border-gray-200">
          <h2 className="text-lg font-semibold text-gray-900">Relatórios Gerados</h2>
        </div>
        
        <div className="p-6">
          {relatorios.length === 0 ? (
            <div className="text-center py-12">
              <FileText className="w-12 h-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">Nenhum relatório encontrado</h3>
              <p className="text-gray-500">Gere seu primeiro relatório usando os botões acima</p>
            </div>
          ) : (
            <div className="space-y-4">
              {relatorios.map((relatorio, index) => (
                <div key={index} className="flex items-center justify-between p-4 border border-gray-200 rounded-lg hover:bg-gray-50">
                  <div className="flex items-center space-x-4">
                    {getFileIcon(relatorio.tipo)}
                    <div>
                      <h4 className="font-medium text-gray-900">{relatorio.nome}</h4>
                      <div className="flex items-center space-x-4 text-sm text-gray-500">
                        <span>{formatFileSize(relatorio.tamanho)}</span>
                        <span>•</span>
                        <span>{new Date(relatorio.dataModificacao).toLocaleDateString('pt-BR')}</span>
                        <span>•</span>
                        <span className="uppercase">{relatorio.tipo}</span>
                      </div>
                    </div>
                  </div>
                  
                  <div className="flex items-center space-x-2">
                    <button
                      onClick={() => downloadRelatorio(relatorio.nome)}
                      className="p-2 text-gray-600 hover:text-blue-600 hover:bg-blue-50 rounded"
                    >
                      <Download className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => removerRelatorio(relatorio.nome)}
                      className="p-2 text-gray-600 hover:text-red-600 hover:bg-red-50 rounded"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Reports;