import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from '../api/axios';
import { Users, DollarSign, Activity, AlertCircle } from 'lucide-react';

// Componentes
import { StatCard } from '../components/Dashboard/StatCard';
import { TrendsChart } from '../components/Dashboard/TrendsChart';
import { PeakHoursChart } from '../components/Dashboard/PeakHoursChart';
import { LiveFeed } from '../components/Dashboard/Livefeed';
import { OpportunityRadar } from '../components/Dashboard/OpportunityRadar';
import { StaffTimeline } from '../components/Dashboard/StaffTimeline';
import { formatMoney } from '../utils/format'; // Asegúrate de tener este util

// --- HELPER: Generar etiquetas de los últimos 7 días ---
const getLast7DaysLabels = () => {
  const days = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const dayName = d.toLocaleDateString('es-CL', { weekday: 'short' });
    const dayNum = d.getDate();
    const dayStr = dayName.charAt(0).toUpperCase() + dayName.slice(1);
    days.push(`${dayStr} ${dayNum}`);
  }
  return days;
};

export function Dashboard() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const weekLabels = getLast7DaysLabels();

  const navigate = useNavigate();

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const response = await axios.get('/dashboard/summary');

        // --- CORRECCIÓN DEL ERROR "Assignment to constant variable" ---
        // Usamos 'let' porque podríamos necesitar reasignarlo si viene anidado
        let raw = response.data.body || response.data;

        // Protección contra doble anidación { body: { body: ... } }
        if (raw && raw.body) {
          raw = raw.body;
        }

        // Si raw es nulo después de esto, detenemos para evitar crash
        if (!raw || !raw.chart) {
          console.error("Estructura de datos inválida:", raw);
          return;
        }

        // =========================================================
        // 1. FINANZAS (Mapeo Seguro)
        // =========================================================
        const financeData = Array.isArray(raw.chart.finance) ? raw.chart.finance : [];
        const revenueYear = financeData.map(item => ({
          year: parseInt(item.anio),
          name: item.mes,
          value: parseInt(item.total)
        }));

        // Simulamos semana basado en el promedio diario del mes actual
        const lastMonthRevenue = revenueYear.length > 0 ? revenueYear[revenueYear.length - 1].value : 0;
        const avgDailyRevenue = lastMonthRevenue / 30;
        const revenueWeek = weekLabels.map(label => ({
          name: label,
          value: Math.floor(avgDailyRevenue * (0.5 + Math.random() * 1.0))
        }));

        // =========================================================
        // 2. ASISTENCIA (Mapeo Seguro)
        // =========================================================
        const attendanceData = Array.isArray(raw.chart.attendance) ? raw.chart.attendance : [];
        const attendanceYear = attendanceData.map(item => ({
          year: parseInt(item.anio),
          name: item.mes,
          value: parseInt(item.total)
        }));

        const lastMonthAttendance = attendanceYear.length > 0 ? attendanceYear[attendanceYear.length - 1].value : 0;
        const avgDailyAttendance = lastMonthAttendance / 30;
        const attendanceWeek = weekLabels.map((label) => ({
          name: label,
          value: Math.floor(avgDailyAttendance * (0.8 + Math.random() * 0.4))
        }));

        // =========================================================
        // 3. PLANES
        // =========================================================
        const pieActive = Array.isArray(raw.pie.active) ? raw.pie.active : [];
        const pieHistory = Array.isArray(raw.pie.history) ? raw.pie.history : [];

        const membershipActive = pieActive.map(item => ({ name: item.nombre, value: parseInt(item.value) }));
        const membershipHistory = pieHistory.map(item => ({ name: item.nombre, value: parseInt(item.value) }));

        // =========================================================
        // 4. MAPA DE CALOR
        // =========================================================
        const hoursToShow = [];
        for (let i = 6; i <= 22; i++) hoursToShow.push(i);

        const peakHoursRaw = Array.isArray(raw.peakHours) ? raw.peakHours : [];
        const peakHoursData = hoursToShow.map(hour => {
          const record = peakHoursRaw.find(r => parseInt(r.hora) === hour);
          return {
            hour: `${hour.toString().padStart(2, '0')}:00`,
            count: record ? parseInt(record.cantidad) : 0
          };
        });

        // Construcción final del objeto de estado
        const adaptedData = {
          kpi: {
            activeMembers: raw.kpi.activeMembers || 0,
            monthlyRevenue: raw.kpi.income || 0,
            todayAttendance: raw.kpi.todayAttendance || 0,
            machinesMaintenance: raw.kpi.machinesBroken || 0
          },
          charts: {
            revenueYear, revenueWeek,
            attendanceYear, attendanceWeek,
            membershipActive, membershipHistory,
            peakHours: peakHoursData
          },
          recentLogs: Array.isArray(raw.recentLogs) ? raw.recentLogs : []
        };

        setStats(adaptedData);
      } catch (error) {
        console.error("Error Dashboard:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchStats();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="space-y-8 animate-fade-in-up pb-12">

      {/* HEADER */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4">
        <div>
          <h2 className="text-3xl font-bold text-white tracking-tight">Centro de Comando</h2>
          <p className="text-gym-gray mt-1">Visión general en tiempo real.</p>
        </div>
      </div>

      {/* 2. KPIS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard
          title="Miembros Activos"
          value={loading ? "..." : stats?.kpi.activeMembers}
          trend={5} icon={<Users size={24} />} color="blue"
          onClick={() => navigate('/clientes?estado=active')}
        />
        <StatCard
          title="Ingresos (Mes)"
          value={loading ? "..." : formatMoney(stats?.kpi.monthlyRevenue || 0)}
          trend={12} icon={<DollarSign size={24} />} color="orange"
          onClick={() => navigate('/finanzas')}
        />
        <StatCard
          title="Asistencia Hoy"
          value={loading ? "..." : stats?.kpi.todayAttendance}
          trend={0} icon={<Activity size={24} />} color="green"
          onClick={() => navigate('/asistencia-historial?filter=today')}
        />
        <StatCard
          title="Máquinas Dañadas"
          value={loading ? "..." : stats?.kpi.machinesMaintenance}
          trend={stats?.kpi.machinesMaintenance > 0 ? -1 : 0}
          icon={<AlertCircle size={24} />} color={stats?.kpi.machinesMaintenance > 0 ? "purple" : "green"}
          onClick={() => navigate('/inventario?status=issues')}
        />
      </div>

      {/* 3. SECCIÓN ANALÍTICA */}
      <div className="grid grid-cols-12 gap-6">

        {/* GRÁFICO PRINCIPAL */}
        <div
          className="col-span-12 xl:col-span-8 h-[450px] min-w-0"
          title="Tendencias"
        >
          {!loading && stats && <TrendsChart data={stats.charts} />}
        </div>

        {/* MAPA DE CALOR */}
        <div className="col-span-12 xl:col-span-4 h-[450px] min-w-0">
          {!loading && stats && <PeakHoursChart data={stats.charts.peakHours} />}
        </div>

      </div>

      {/* 4. SECCIÓN OPERATIVA */}
      <div className="grid grid-cols-12 gap-6">

        {/* LIVE FEED */}
        <div className="col-span-12 xl:col-span-8 h-[350px] min-w-0">
          <LiveFeed
            logs={stats?.recentLogs}
            onViewAll={() => navigate('/asistencia-historial?filter=today')}
          />
        </div>

        {/* TIMELINE STAFF */}
        <div className="col-span-12 xl:col-span-4 h-[350px] min-w-0">
          <StaffTimeline />
        </div>

      </div>

      {/* RADAR DE OPORTUNIDADES */}
      <div className="grid grid-cols-12 gap-6">
        <div className="col-span-12 xl:col-span-4 h-[350px] min-w-0">
          <OpportunityRadar />
        </div>
      </div>

    </div>
  );
}