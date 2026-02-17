import { useState } from 'react';
import { X, Save, AlertCircle } from 'lucide-react';

const INITIAL_STATE = {
  nombre: '',
  rut: '',
  email: '',
  password: '123456', 
  objetivo: 'Estar en forma',
  id_entrenador: '',
  fecha_nacimiento: '',
  genero: '',
  direccion: ''
};

// --- UTILIDADES CHILENAS ---

// 1. Formatear RUT (XX.XXX.XXX-Y)
const formatRut = (rut) => {
  // Limpiar todo lo que no sea números o K
  let value = rut.replace(/[^0-9kK]/g, '');
  
  if (value.length > 1) {
    // Separar cuerpo y dígito verificador
    const body = value.slice(0, -1);
    const dv = value.slice(-1).toUpperCase();
    
    // Poner puntos en el cuerpo
    const formattedBody = body.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
    
    return `${formattedBody}-${dv}`;
  }
  return value;
};

// 2. Validar RUT (Módulo 11)
const isValidRut = (rut) => {
  if (!rut || rut.length < 8) return false;
  const cleanRut = rut.replace(/[^0-9kK]/g, '');
  const body = cleanRut.slice(0, -1);
  const dv = cleanRut.slice(-1).toUpperCase();

  if (!body || !dv) return false;

  let suma = 0;
  let multiplo = 2;

  for (let i = body.length - 1; i >= 0; i--) {
    suma += multiplo * parseInt(body.charAt(i));
    multiplo = multiplo < 7 ? multiplo + 1 : 2;
  }

  const dvEsperado = 11 - (suma % 11);
  const dvFinal = (dvEsperado === 11) ? '0' : (dvEsperado === 10) ? 'K' : dvEsperado.toString();

  return dv === dvFinal;
};

export function ClientModal({ isOpen, onClose, clientToEdit, onSave, coaches = [] }) {
  
const [formData, setFormData] = useState(() => {
    if (clientToEdit) {
      // Función helper segura para la fecha
      const safeDate = (dateStr) => {
        if (!dateStr) return '';
        try {
          return new Date(dateStr).toISOString().split('T')[0];
        } catch (e) {
          return '';
        }
      };

      return {
        nombre: clientToEdit.nombre || '',
        rut: clientToEdit.rut || '', // Recuerda que aquí ya aplicas formatRut si quieres
        email: clientToEdit.email || '',
        password: '', 
        objetivo: clientToEdit.objetivo || '',
        id_entrenador: clientToEdit.id_entrenador || '',
        
        // 👇 ASIGNACIÓN SEGURA DE DATOS NUEVOS
        fecha_nacimiento: safeDate(clientToEdit.fecha_nacimiento), 
        genero: clientToEdit.genero || '',
        direccion: clientToEdit.direccion || ''
      };
    }
    return INITIAL_STATE;
  });
  
  const [errors, setErrors] = useState({});

  if (!isOpen) return null;

  // --- VALIDACIONES ---
  const validateForm = () => {
    const newErrors = {};

    // 1. Nombre (Solo letras y espacios)
    if (!formData.nombre.trim()) {
      newErrors.nombre = "El nombre es obligatorio";
    } else if (!/^[a-zA-ZáéíóúÁÉÍÓÚñÑ\s]+$/.test(formData.nombre)) {
      newErrors.nombre = "El nombre solo debe contener letras";
    }
    
    // 2. RUT (Validación Matemática)
    if (!formData.rut.trim()) {
      newErrors.rut = "El RUT es obligatorio";
    } else if (!isValidRut(formData.rut)) {
      newErrors.rut = "RUT inválido (Dígito verificador incorrecto)";
    }

    if (formData.fecha_nacimiento) {
        const fecha = new Date(formData.fecha_nacimiento);
        const hoy = new Date();
        if (fecha > hoy) newErrors.fecha_nacimiento = "La fecha no puede ser futura";
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!formData.email) newErrors.email = "El email es obligatorio";
    else if (!emailRegex.test(formData.email)) newErrors.email = "Formato de email inválido";

    if (!clientToEdit) {
      if (!formData.password) newErrors.password = "Contraseña obligatoria";
      else if (formData.password.length < 6) newErrors.password = "Mínimo 6 caracteres";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // --- MANEJO DE CAMBIOS (CON FORMATO AUTOMÁTICO) ---
  const handleChange = (field, value) => {
    let finalValue = value;

    // A. Formateo automático de RUT
    if (field === 'rut') {
      finalValue = formatRut(value);
    }

    // B. Bloqueo de números en Nombre
    if (field === 'nombre') {
      // Si intenta escribir un número, lo ignoramos
      if (/[0-9]/.test(value)) return;
    }

    setFormData(prev => ({ ...prev, [field]: finalValue }));
    
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: null }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateForm()) return;

    try {
      await onSave(formData);
    } catch (serverErrors) {
      setErrors(prev => ({ ...prev, ...serverErrors }));
    }
  };

  // Helper de estilos
  const inputClass = (error) => `
    w-full bg-black/40 border rounded-lg px-4 py-2.5 text-white outline-none transition-all placeholder-gray-600
    ${error 
      ? 'border-red-500 focus:border-red-500 placeholder-red-300/50' 
      : 'border-white/10 focus:border-gym-orange'
    }
  `;

  const Label = ({ text }) => (
    <label className="text-xs font-bold text-gym-gray uppercase mb-1 block">{text}</label>
  );

  return (
    <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-fade-in overflow-y-auto">
      <div className="bg-gym-card border border-white/10 w-full max-w-2xl rounded-2xl shadow-2xl overflow-hidden my-auto">
        
        {/* Header */}
        <div className="px-8 py-5 border-b border-white/10 flex justify-between items-center bg-white/5">
          <div>
            <h3 className="text-xl font-bold text-white">
              {clientToEdit ? 'Editar Perfil' : 'Registrar Cliente'}
            </h3>
            <p className="text-xs text-gym-gray mt-1">Complete la ficha técnica del socio.</p>
          </div>
          <button onClick={onClose} className="text-gym-gray hover:text-white transition-colors p-2 hover:bg-white/10 rounded-full">
            <X size={24} />
          </button>
        </div>

        {/* Formulario */}
        <form onSubmit={handleSubmit} className="p-8 space-y-6">
          
          {/* SECCIÓN 1 */}
          <div className="space-y-4">
            <h4 className="text-sm font-bold text-gym-orange border-b border-white/5 pb-2">1. Información Personal</h4>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div>
                <Label text="Nombre Completo *" />
                <input 
                  type="text" 
                  className={inputClass(errors.nombre)} 
                  value={formData.nombre} 
                  onChange={e => handleChange('nombre', e.target.value)} 
                  placeholder="Ej: Juan Pérez" 
                />
                {errors.nombre && <p className="text-red-400 text-xs mt-1 flex items-center gap-1"><AlertCircle size={10}/> {errors.nombre}</p>}
              </div>
              <div>
                <Label text="RUT / DNI *" />
                <input 
                  type="text" 
                  className={inputClass(errors.rut)} 
                  value={formData.rut} 
                  onChange={e => handleChange('rut', e.target.value)} 
                  placeholder="12.345.678-9" 
                  maxLength={12} // XX.XXX.XXX-K
                />
                {errors.rut && <p className="text-red-400 text-xs mt-1 flex items-center gap-1"><AlertCircle size={10}/> {errors.rut}</p>}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
               <div>
                  <Label text="Fecha Nacimiento" />
                  <input type="date" className={`${inputClass(errors.fecha_nacimiento)} [color-scheme:dark]`} value={formData.fecha_nacimiento} onChange={e => handleChange('fecha_nacimiento', e.target.value)} />
                  {errors.fecha_nacimiento && <p className="text-red-400 text-xs mt-1 flex items-center gap-1"><AlertCircle size={10}/> {errors.fecha_nacimiento}</p>}
               </div>
               <div>
                  <Label text="Género" />
                  <select className={inputClass(null)} value={formData.genero} onChange={e => handleChange('genero', e.target.value)}>
                     <option value="">Seleccionar...</option>
                     <option value="Masculino">Masculino</option>
                     <option value="Femenino">Femenino</option>
                     <option value="Otro">Otro</option>
                  </select>
               </div>
            </div>
          </div>

          {/* SECCIÓN 2 */}
          <div className="space-y-4">
            <h4 className="text-sm font-bold text-gym-orange border-b border-white/5 pb-2">2. Contacto y Acceso</h4>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
               <div>
                <Label text="Email (Usuario) *" />
                <input type="text" disabled={!!clientToEdit} className={`${inputClass(errors.email)} ${clientToEdit ? 'opacity-50 cursor-not-allowed' : ''}`} value={formData.email} onChange={e => handleChange('email', e.target.value)} placeholder="juan@gym.com" />
                {errors.email && <p className="text-red-400 text-xs mt-1 flex items-center gap-1"><AlertCircle size={10}/> {errors.email}</p>}
              </div>
              
              {!clientToEdit && (
                <div>
                  <Label text="Contraseña Inicial *" />
                  <input type="text" className={inputClass(errors.password)} value={formData.password} onChange={e => handleChange('password', e.target.value)} />
                  {errors.password && <p className="text-red-400 text-xs mt-1 flex items-center gap-1"><AlertCircle size={10}/> {errors.password}</p>}
                </div>
              )}
            </div>

            <div>
               <Label text="Dirección" />
               <input type="text" className={inputClass(null)} value={formData.direccion} onChange={e => handleChange('direccion', e.target.value)} placeholder="Av. Principal 123" />
            </div>
          </div>

          {/* SECCIÓN 3 */}
          <div className="space-y-4">
             <h4 className="text-sm font-bold text-gym-orange border-b border-white/5 pb-2">3. Ficha Deportiva</h4>
             <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div>
                   <Label text="Entrenador Asignado" />
                   <select className={inputClass(null)} value={formData.id_entrenador} onChange={e => handleChange('id_entrenador', e.target.value)}>
                      <option value="">-- Sin asignar --</option>
                      {coaches.map(c => (
                        <option key={c.id} value={c.id}>{c.nombre} ({c.especialidad})</option>
                      ))}
                   </select>
                </div>
                <div>
                   <Label text="Objetivo Principal" />
                   <input type="text" className={inputClass(null)} value={formData.objetivo} onChange={e => handleChange('objetivo', e.target.value)} />
                </div>
             </div>
          </div>

          <div className="pt-6 flex justify-end gap-3 border-t border-white/5">
            <button type="button" onClick={onClose} className="px-6 py-2.5 text-sm font-medium text-gym-gray hover:text-white transition-colors rounded-xl hover:bg-white/5">Cancelar</button>
            <button type="submit" className="bg-gym-orange hover:bg-orange-600 text-white px-8 py-2.5 rounded-xl font-bold shadow-lg shadow-orange-500/20 flex items-center gap-2 transition-all">
               <Save size={18} /> Guardar Ficha
            </button>
          </div>

        </form>
      </div>
    </div>
  );
}