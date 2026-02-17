import { sql } from "../../Backend/bd.js";

export class DashboardModel {
  static async getSummary() {
    const today = new Date();
    const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);

    const [
      [ingresos],
      [activos],
      [nuevos],
      [totalClientes],
      [asistenciaHoy],
      [maquinasMalas],
      financeHistory,
      attendanceHistory,
      planesActive,
      planesHistory,
      ultimosAccesos,
      asistenciaPorHora,
    ] = await Promise.all([
      // 1. KPIs (Filtrados hasta el momento exacto NOW())
      sql`SELECT COALESCE(SUM(monto), 0)::int as total FROM pagos WHERE fecha_pago >= ${startOfMonth} AND fecha_pago <= NOW()`,
      sql`SELECT COUNT(*)::int as total FROM membresias WHERE estado = 'active'`,
      sql`SELECT COUNT(*)::int as total FROM clientes WHERE created_at >= ${startOfMonth} AND created_at <= NOW()`,
      sql`SELECT COUNT(*)::int as count FROM clientes WHERE created_at <= NOW()`,
      sql`SELECT COUNT(*)::int as total FROM asistencia WHERE DATE(fecha_entrada) = CURRENT_DATE AND fecha_entrada <= NOW()`,
      sql`SELECT COUNT(*)::int as total FROM maquinas WHERE estado != 'operativa' AND fecha_adquisicion <= NOW()`,

      // 7. GRÁFICO: Historial Ingresos
      sql`
        SELECT 
          TO_CHAR(fecha_pago, 'YYYY') as anio,
          TO_CHAR(fecha_pago, 'Mon') as mes, 
          SUM(monto)::int as total
        FROM pagos 
        WHERE fecha_pago <= NOW()
        GROUP BY TO_CHAR(fecha_pago, 'YYYY'), TO_CHAR(fecha_pago, 'Mon'), DATE_TRUNC('month', fecha_pago)
        ORDER BY DATE_TRUNC('month', fecha_pago) ASC
      `,

      // 8. GRÁFICO: Historial Asistencia
      sql`
        SELECT 
          TO_CHAR(fecha_entrada, 'YYYY') as anio,
          TO_CHAR(fecha_entrada, 'Mon') as mes, 
          COUNT(*)::int as total
        FROM asistencia 
        WHERE fecha_entrada <= NOW()
        GROUP BY TO_CHAR(fecha_entrada, 'YYYY'), TO_CHAR(fecha_entrada, 'Mon'), DATE_TRUNC('month', fecha_entrada)
        ORDER BY DATE_TRUNC('month', fecha_entrada) ASC
      `,

      // 9. PLANES: Activos
      sql`SELECT p.nombre, COUNT(m.id)::int as value FROM membresias m JOIN planes p ON m.id_plan = p.id WHERE m.estado = 'active' GROUP BY p.nombre`,

      // 10. PLANES: Histórico
      sql`
        SELECT p.nombre, COUNT(m.id)::int as value 
        FROM membresias m 
        JOIN planes p ON m.id_plan = p.id 
        GROUP BY p.nombre
      `,

      // 11. LIVE FEED (CORREGIDO PARA SOPORTAR USUARIOS UNIVERSALES)
      // Ahora hacemos un LEFT JOIN múltiple para encontrar el nombre, sea cliente o staff
      sql`
        SELECT 
            COALESCE(c.nombre, col.nombre, e.nombre, 'Usuario') as nombre,
            a.fecha_entrada, 
            a.estado_acceso
        FROM asistencia a
        LEFT JOIN clientes c ON c.id_usuario = a.id_usuario
        LEFT JOIN colaboradores col ON col.id_usuario = a.id_usuario
        LEFT JOIN entrenadores e ON e.id_usuario = a.id_usuario
        WHERE a.fecha_entrada <= NOW() 
        ORDER BY a.fecha_entrada DESC 
        LIMIT 5
      `,

      // 12. Mapa de Calor
      sql`
          SELECT EXTRACT(HOUR FROM fecha_entrada)::int as hora, COUNT(*)::int as cantidad
          FROM asistencia
          WHERE DATE(fecha_entrada) = CURRENT_DATE AND fecha_entrada <= NOW()
          GROUP BY EXTRACT(HOUR FROM fecha_entrada)
          ORDER BY hora ASC
        `,
    ]);

    return {
      kpi: {
        income: ingresos.total,
        activeMembers: activos.total,
        newMembers: nuevos.total,
        totalClients: totalClientes.count,
        todayAttendance: asistenciaHoy.total,
        machinesBroken: maquinasMalas.total,
      },
      chart: {
        finance: financeHistory,
        attendance: attendanceHistory,
      },
      pie: {
        active: planesActive,
        history: planesHistory,
      },
      recentLogs: ultimosAccesos,
      peakHours: asistenciaPorHora,
    };
  }
}