import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import axios from '../api/axios';
import { Search, Plus, Calendar, Dumbbell, Edit, Trash2, Filter, ArrowUpDown, XCircle, Users } from 'lucide-react';
import { ClientModal } from '../components/Clientes/ClientModal';
import { ClientDetailModal } from '../components/Clientes/ClientDetailModal';

export function Clientes() {
  const [clients, setClients] = useState([]);
  const [coaches, setCoaches] = useState([]);
  const [loading, setLoading] = useState(true);

  // Filtros
  const [searchParams, setSearchParams] = useSearchParams();
  const [searchTerm, setSearchTerm] = useState("");
  const [filterStatus, setFilterStatus] = useState("all");
  const [sortOrder, setSortOrder] = useState("none");

  // Modales
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedClient, setSelectedClient] = useState(null);
  const [detailClient, setDetailClient] = useState(null);

  useEffect(() => {
    const statusParam = searchParams.get('estado');
    if (statusParam) setFilterStatus(statusParam);
    fetchData();
  }, [searchParams]);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [resClients, resCoaches] = await Promise.all([
        axios.get('/clientes'),
        axios.get('/entrenadores').catch(() => ({ data: { body: [] } }))
      ]);

      // Normalización de datos
      let clientsData = resClients.data.body || resClients.data || [];
      if (clientsData.body) clientsData = clientsData.body;

      let coachesData = resCoaches.data.body || resCoaches.data || [];
      if (coachesData.body) coachesData = coachesData.body;

      setClients(Array.isArray(clientsData) ? clientsData : []);
      setCoaches(Array.isArray(coachesData) ? coachesData : []);
    } catch (error) {
      console.error("Error datos:", error);
      setClients([]);
    } finally {
      setLoading(false);
    }
  };

  const handleStatusChange = (newStatus) => {
    setFilterStatus(newStatus);
    if (newStatus !== 'all') setSearchParams({ estado: newStatus });
    else setSearchParams({});
  };

  const handleClearFilters = () => {
    setFilterStatus('all');
    setSearchTerm('');
    setSortOrder('none');
    setSearchParams({});
  };

  const handleSave = async (formData) => {
    try {
      if (selectedClient) {
        // Limpiar campos vacíos para evitar errores
        const payload = { ...formData };
        if (!payload.password) delete payload.password;
        await axios.patch(`/clientes/${selectedClient.id}`, payload);
      } else {
        await axios.post('/clientes', formData);
      }
      setIsModalOpen(false);
      fetchData();
    } catch (error) {
      console.error(error);
      alert(error.response?.data?.error || "Error al guardar cliente");
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("¿Seguro que deseas desactivar este cliente?")) return;
    try { await axios.delete(`/clientes/${id}`); fetchData(); }
    catch (error) { alert("Error al eliminar"); }
  };

  // Filtrado
  const filteredClients = clients
    .filter(c => {
      const matchesSearch = c.nombre?.toLowerCase().includes(searchTerm.toLowerCase()) || c.rut?.includes(searchTerm);
      if (filterStatus === 'all') return matchesSearch;
      if (filterStatus === 'none') return matchesSearch && !c.estado_membresia;
      return matchesSearch && c.estado_membresia === filterStatus;
    })
    .sort((a, b) => {
      if (sortOrder === 'none') return 0;
      const dateA = a.vencimiento_plan ? new Date(a.vencimiento_plan).getTime() : 0;
      const dateB = b.vencimiento_plan ? new Date(b.vencimiento_plan).getTime() : 0;
      return sortOrder === 'asc' ? dateA - dateB : dateB - dateA;
    });

  return (
    <div className="space-y-6 animate-fade-in-up pb-10">

      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold text-white">Gestión de Clientes</h2>
          <p className="text-gym-gray">Administra perfiles y membresías.</p>
        </div>
        <button onClick={() => { setSelectedClient(null); setIsModalOpen(true); }} className="bg-gym-orange hover:bg-orange-600 text-white px-4 py-2.5 rounded-xl font-medium flex items-center gap-2 shadow-lg">
          <Plus size={20} /> Nuevo Cliente
        </button>
      </div>

      {/* BARRA DE FILTROS */}
      <div className="bg-gym-card p-4 rounded-xl border border-white/5 flex flex-col md:flex-row items-center gap-4">
        <div className="relative flex-1 w-full">
          <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gym-gray" />
          <input
            type="text" placeholder="Buscar por nombre o RUT..."
            className="w-full bg-black/20 border border-white/10 rounded-lg pl-10 pr-4 py-2 text-sm text-white focus:border-gym-orange outline-none transition-colors"
            value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>

        <div className="flex items-center gap-2 w-full md:w-auto">
          <Filter size={18} className="text-gym-gray" />
          <select className="bg-black/20 border border-white/10 rounded-lg px-3 py-2 text-sm text-white outline-none cursor-pointer w-full md:w-40" value={filterStatus} onChange={(e) => handleStatusChange(e.target.value)}>
            <option value="all">Todos</option>
            <option value="active">Activos</option>
            <option value="expired">Vencidos</option>
            <option value="none">Sin Plan</option>
          </select>
        </div>

        <div className="flex items-center gap-2 w-full md:w-auto">
          <ArrowUpDown size={18} className="text-gym-gray" />
          <select className="bg-black/20 border border-white/10 rounded-lg px-3 py-2 text-sm text-white outline-none cursor-pointer w-full md:w-48" value={sortOrder} onChange={(e) => setSortOrder(e.target.value)}>
            <option value="none">Por Defecto</option>
            <option value="asc">Vence Pronto</option>
            <option value="desc">Vence Lejos</option>
          </select>
        </div>

        {(filterStatus !== 'all' || searchTerm !== '' || sortOrder !== 'none') && (
          <button onClick={handleClearFilters} className="p-2 text-red-400 hover:bg-red-500/10 rounded-lg"><XCircle size={20} /></button>
        )}
      </div>

      {/* TABLA */}
      <div className="bg-gym-card rounded-2xl border border-white/5 overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-white/5 border-b border-white/5 text-gym-gray text-xs uppercase tracking-wider">
                <th className="p-4 font-semibold">Cliente</th>
                <th className="p-4 font-semibold">Estado</th>
                <th className="p-4 font-semibold hidden md:table-cell">Entrenador</th>
                <th className="p-4 font-semibold hidden lg:table-cell">Vencimiento</th>
                <th className="p-4 font-semibold text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {loading ? (
                <tr><td colSpan="5" className="p-8 text-center text-gym-gray">Cargando...</td></tr>
              ) : filteredClients.length === 0 ? (
                <tr><td colSpan="5" className="p-12 text-center text-zinc-500">No se encontraron clientes.</td></tr>
              ) : (
                filteredClients.map((client) => (
                  <tr key={client.id} className="hover:bg-white/5 transition-colors group">
                    <td className="p-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-gradient-to-br from-zinc-700 to-zinc-900 border border-white/10 flex items-center justify-center text-white font-bold text-sm shadow-md">
                          {client.nombre.charAt(0)}
                        </div>
                        <div>
                          <p className="font-medium text-white">{client.nombre}</p>
                          <p className="text-xs text-gym-gray">{client.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="p-4"><StatusBadge status={client.estado_membresia} /></td>
                    <td className="p-4 hidden md:table-cell text-sm text-zinc-300">
                      {client.nombre_entrenador ? <span className="flex items-center gap-1"><Dumbbell size={14} className="text-gym-orange" /> {client.nombre_entrenador}</span> : <span className="opacity-50 italic">Sin asignar</span>}
                    </td>
                    <td className="p-4 hidden lg:table-cell text-sm text-zinc-300">
                      {client.vencimiento_plan ? new Date(client.vencimiento_plan).toLocaleDateString() : '--'}
                    </td>
                    <td className="p-4 text-right">
                      <div className="flex justify-end gap-1">
                        <button onClick={() => setDetailClient(client)} className="p-2 hover:bg-green-500/10 rounded-lg text-zinc-400 hover:text-green-400 font-bold">$</button>
                        <button onClick={() => { setSelectedClient(client); setIsModalOpen(true); }} className="p-2 hover:bg-blue-500/10 rounded-lg text-zinc-400 hover:text-blue-400"><Edit size={16} /></button>
                        <button onClick={() => handleDelete(client.id)} className="p-2 hover:bg-red-500/10 rounded-lg text-zinc-400 hover:text-red-400"><Trash2 size={16} /></button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <ClientModal
        isOpen={isModalOpen} onClose={() => setIsModalOpen(false)}
        clientToEdit={selectedClient} onSave={handleSave} coaches={coaches}
      />

      <ClientDetailModal
        isOpen={!!detailClient} onClose={() => setDetailClient(null)}
        client={detailClient} onUpdate={fetchData}
      />
    </div>
  );
}

function StatusBadge({ status }) {
  const config = {
    active: { style: 'bg-green-500/10 text-green-400 border-green-500/20', label: 'Vigente' },
    expired: { style: 'bg-red-500/10 text-red-400 border-red-500/20', label: 'Vencido' },
    none: { style: 'bg-zinc-800/50 text-zinc-400 border-zinc-700', label: 'Sin Plan' }
  };
  const { style, label } = config[status] || config.none;
  return <span className={`px-2 py-1 rounded border text-[10px] font-bold uppercase tracking-wider ${style}`}>{label}</span>;
}