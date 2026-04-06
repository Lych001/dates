"use client";

import { useEffect, useState } from 'react';
import { CalendarHeart, Camera, MapPin, X, CheckCircle2, Edit2, CalendarDays, ChevronLeft, ChevronRight, Download } from 'lucide-react';
import { supabase } from '@/app/lib/supabase';
import { format, parseISO } from 'date-fns';
import { es } from 'date-fns/locale';
// 1. Importamos la librería de Toasts
import toast, { Toaster } from 'react-hot-toast';

const ITEMS_PER_PAGE = 5;

export default function Home() {
  const [activeTab, setActiveTab] = useState<'pendientes' | 'historial'>('pendientes');
  const [planesPendientes, setPlanesPendientes] = useState<any[]>([]);
  const [historialPlanes, setHistorialPlanes] = useState<any[]>([]);
  
  const [mostrarFormulario, setMostrarFormulario] = useState(false);
  const [subiendoId, setSubiendoId] = useState<string | null>(null);
  const [editandoPlanId, setEditandoPlanId] = useState<string | null>(null);

  const [titulo, setTitulo] = useState('');
  const [lugar, setLugar] = useState('');
  const [fecha, setFecha] = useState(format(new Date(), 'yyyy-MM-dd'));

  const [currentPage, setCurrentPage] = useState(1);
  const [totalHistoryCount, setTotalHistoryCount] = useState(0);

  const cargarDatos = async () => {
    const { data: pendientes } = await supabase
      .from('planes')
      .select('*')
      .eq('completado', false)
      .order('fecha_cita', { ascending: true });

    if (pendientes) setPlanesPendientes(pendientes);

    const { count } = await supabase
      .from('planes')
      .select('*', { count: 'exact', head: true })
      .eq('completado', true);
    
    if (count !== null) setTotalHistoryCount(count);

    const from = (currentPage - 1) * ITEMS_PER_PAGE;
    const to = from + ITEMS_PER_PAGE - 1;

    const { data: historial } = await supabase
      .from('planes')
      .select('*')
      .eq('completado', true)
      .order('creado_en', { ascending: false })
      .range(from, to);

    if (historial) setHistorialPlanes(historial);
  };

  useEffect(() => {
    cargarDatos();
  }, [currentPage]);

  const limpiarFormulario = () => {
    setTitulo('');
    setLugar('');
    setFecha(format(new Date(), 'yyyy-MM-dd'));
    setMostrarFormulario(false);
    setEditandoPlanId(null);
  };

  const abrirEditarPlan = (plan: any) => {
    setTitulo(plan.titulo);
    setLugar(plan.descripcion || '');
    setFecha(plan.fecha_cita);
    setEditandoPlanId(plan.id);
    setMostrarFormulario(true);
  };

  const guardarOActualizarPlan = async () => {
    // 2. Reemplazamos el alert() por un toast.error()
    if (!titulo || !fecha) {
      toast.error('¡Ups! El título y la fecha son obligatorios.');
      return;
    }

    const datosPlan = {
      titulo: titulo,
      descripcion: lugar,
      fecha_cita: fecha,
    };

    if (editandoPlanId) {
      const { error } = await supabase.from('planes').update(datosPlan).eq('id', editandoPlanId);
      if (error) {
        toast.error('Hubo un error al actualizar el plan.');
      } else {
        toast.success('¡Plan reagendado con éxito!');
      }
    } else {
      const { error } = await supabase.from('planes').insert([datosPlan]);
      if (error) {
        toast.error('Hubo un error al guardar el plan.');
      } else {
        toast.success('¡Nuevo plan agendado!');
      }
    }

    limpiarFormulario();
    cargarDatos();
  };

  const subirMultiplesFotos = async (e: React.ChangeEvent<HTMLInputElement>, idPlan: string) => {
    try {
      const files = Array.from(e.target.files || []);
      if (files.length === 0) return;

      // Un toast de "Cargando" para que sepan que está trabajando
      const toastId = toast.loading('Guardando recuerdos...');
      setSubiendoId(idPlan);
      const urlsSubidas: string[] = [];

      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        const fileExt = file.name.split('.').pop();
        const fileName = `${idPlan}-${Date.now()}-${i}.${fileExt}`;

        const { error: uploadError } = await supabase.storage
          .from('fotos_citas')
          .upload(fileName, file);

        if (uploadError) throw uploadError;

        const { data: { publicUrl } } = supabase.storage
          .from('fotos_citas')
          .getPublicUrl(fileName);

        urlsSubidas.push(publicUrl);
      }

      const { error: updateError } = await supabase
        .from('planes')
        .update({ completado: true, fotos_urls: urlsSubidas })
        .eq('id', idPlan);

      if (updateError) throw updateError;

      // 3. Reemplazamos el alert() y quitamos el estado de carga
      toast.success(`¡Misión cumplida! ${files.length} recuerdo(s) guardados.`, {
        id: toastId, // Reemplaza el toast de "Cargando"
      });
      cargarDatos();
    } catch (error) {
      console.error('Error:', error);
      toast.error('Hubo un error al subir las fotos. Intenta de nuevo.');
      toast.dismiss(); // Quita el toast de carga si hay error
    } finally {
      setSubiendoId(null);
    }
  };

  const formatearFechaLarga = (fechaISO: string) => {
    if (!fechaISO) return '';
    return format(parseISO(fechaISO), "eeee, d 'de' MMMM", { locale: es });
  };

  const totalPages = Math.ceil(totalHistoryCount / ITEMS_PER_PAGE);

  return (
    <main className="min-h-screen bg-fondoOscuro text-gray-200 p-6 flex flex-col font-sans pb-28">
      {/* 4. Agregamos el componente Toaster personalizado */}
      <Toaster 
        position="top-center"
        toastOptions={{
          style: {
            background: '#2A2A35', // Fondo de la tarjeta oscura
            color: '#fff',         // Texto blanco
            border: '1px solid #FFB5A7', // Borde rosado suave
            borderRadius: '1rem',
          },
          success: {
            iconTheme: {
              primary: '#F28482', // Check en rosado acento
              secondary: '#1A1A24',
            },
          },
        }} 
      />

      <header className="py-8 text-center space-y-2">
        <h1 className="text-3xl font-bold text-rosaSuave">Nuestras Citas</h1>
        <p className="text-sm text-gray-400">Planes por cumplir y recuerdos logrados</p>
      </header>

      <nav className="flex bg-tarjetaOscura rounded-full p-1 mb-8 shadow-inner border border-gray-700/50">
        {(['pendientes', 'historial'] as const).map((tab) => (
          <button 
            key={tab}
            onClick={() => { setActiveTab(tab); setCurrentPage(1); }}
            className={`flex-1 text-center py-3 rounded-full text-sm font-semibold capitalize transition-colors flex items-center justify-center gap-2 ${
              activeTab === tab 
              ? 'bg-rosaAcento text-fondoOscuro shadow-md' 
              : 'text-gray-400 hover:text-white'
            }`}
          >
            {tab === 'pendientes' ? <CalendarDays size={16}/> : <CheckCircle2 size={16}/>}
            {tab}
          </button>
        ))}
      </nav>

      {!mostrarFormulario ? (
        <button 
          onClick={() => setMostrarFormulario(true)}
          className="w-full bg-rosaAcento text-fondoOscuro font-bold py-4 rounded-2xl shadow-lg flex items-center justify-center gap-2 mb-8 active:scale-95 transition-transform"
        >
          <CalendarHeart size={24} />
          Agendar Nuevo Plan
        </button>
      ) : (
        <div className="bg-tarjetaOscura p-5 rounded-2xl mb-8 space-y-4 border border-rosaAcento/30 shadow-lg">
          <div className="flex justify-between items-center">
            <h3 className="text-rosaSuave font-bold">
              {editandoPlanId ? 'Reagendar / Editar Plan' : 'Nuevo Plan'}
            </h3>
            <button onClick={limpiarFormulario}><X size={20} className="text-gray-400"/></button>
          </div>
          <input type="text" placeholder="¿Qué haremos?" className="input-custom" value={titulo} onChange={(e) => setTitulo(e.target.value)} />
          <input type="text" placeholder="¿Dónde? (Opcional)" className="input-custom" value={lugar} onChange={(e) => setLugar(e.target.value)} />
          <div className="relative">
            <input type="date" className="input-custom w-full pl-11 text-white" value={fecha} onChange={(e) => setFecha(e.target.value)} />
            <CalendarDays size={20} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500"/>
          </div>
          <button onClick={guardarOActualizarPlan} className="w-full bg-rosaSuave text-fondoOscuro font-bold py-3 rounded-xl shadow-md active:scale-95 transition-all">
            {editandoPlanId ? 'Guardar Cambios' : 'Agendar Plan'}
          </button>
        </div>
      )}

      <section className="flex-1 space-y-6">
        {activeTab === 'pendientes' && (
          <>
            <h2 className="text-xl font-semibold text-white mb-4">Próximas Salidas ({planesPendientes.length})</h2>
            {planesPendientes.length === 0 && <p className="text-center text-gray-500 italic mt-10">¡No hay planes pendientes!</p>}
            
            {planesPendientes.map((plan) => (
              <div key={plan.id} className="card-custom">
                <div className="flex justify-between items-start gap-2 mb-3">
                  <div className='flex-1'>
                    <h3 className="font-bold text-lg text-white leading-tight">{plan.titulo}</h3>
                    {plan.descripcion && <p className="text-xs text-gray-400 mt-1 flex items-center gap-1"><MapPin size={12}/> {plan.descripcion}</p>}
                  </div>
                  <button onClick={() => abrirEditarPlan(plan)} className='text-gray-600 hover:text-rosaSuave p-1'><Edit2 size={16}/></button>
                </div>
                
                <div className="flex items-center gap-2 text-sm bg-fondoOscuro/50 px-3 py-2 rounded-lg text-rosaSuave border border-gray-700/50 mb-5 capitalize">
                  <CalendarDays size={16} />
                  {formatearFechaLarga(plan.fecha_cita)}
                </div>

                <div className="mt-4">
                  <label htmlFor={`foto-${plan.id}`} className={`btn-camera ${subiendoId === plan.id ? 'opacity-50 cursor-not-allowed' : ''}`}>
                    <Camera size={20} />
                    {subiendoId === plan.id ? 'Guardando...' : 'Cumplir y Subir Fotos'}
                  </label>
                  <input type="file" id={`foto-${plan.id}`} accept="image/*" multiple className="hidden" onChange={(e) => subirMultiplesFotos(e, plan.id)} disabled={subiendoId === plan.id} />
                </div>
              </div>
            ))}
          </>
        )}

        {activeTab === 'historial' && (
          <>
            <h2 className="text-xl font-semibold text-white mb-4">Nuestro Historial ({totalHistoryCount})</h2>
            {historialPlanes.length === 0 && <p className="text-center text-gray-500 italic mt-10">Aún no hay recuerdos.</p>}

            {historialPlanes.map((plan) => {
              const fotosMostrar = plan.fotos_urls && plan.fotos_urls.length > 0 
                ? plan.fotos_urls 
                : (plan.foto_url ? [plan.foto_url] : []);

              return (
                <div key={plan.id} className="card-custom border-green-900/20">
                  <div className="flex justify-between items-center mb-3">
                    <h3 className="font-bold text-lg text-white">{plan.titulo}</h3>
                    <span className='text-xs px-3 py-1 rounded-full font-medium flex items-center gap-1 bg-green-950/50 text-green-400'>
                      <CheckCircle2 size={12}/> Logrado
                    </span>
                  </div>
                  <p className="text-xs text-gray-500 mb-4 capitalize">Logrado el: {format(parseISO(plan.creado_en), "PPP", {locale: es})}</p>

                  {fotosMostrar.length > 0 && (
                    <div className="flex overflow-x-auto gap-3 pb-2 no-scrollbar snap-x snap-mandatory">
                      {fotosMostrar.map((url: string, index: number) => (
                        <div key={index} className="relative min-w-[85%] sm:min-w-[60%] snap-center rounded-xl overflow-hidden border-2 border-tarjetaOscura bg-fondoOscuro shadow-inner group">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={url} alt={`Recuerdo ${index + 1}`} className="w-full h-64 object-cover" />
                          
                          <a 
                            href={`${url}?download=`} 
                            download 
                            className="absolute bottom-3 right-3 bg-fondoOscuro/80 p-2.5 rounded-full text-rosaAcento shadow-lg backdrop-blur-sm active:scale-90 transition-transform"
                            title="Descargar Foto"
                          >
                            <Download size={20} />
                          </a>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}

            {totalPages > 1 && (
              <div className="flex justify-between items-center bg-tarjetaOscura p-2 rounded-full border border-gray-700/50 mt-10 shadow-lg">
                <button onClick={() => setCurrentPage(p => Math.max(1, p - 1))} disabled={currentPage === 1} className="p-3 bg-fondoOscuro rounded-full text-gray-400 disabled:opacity-30 active:scale-95"><ChevronLeft size={20} /></button>
                <span className="text-sm text-gray-300">Página {currentPage} de {totalPages}</span>
                <button onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))} disabled={currentPage === totalPages} className="p-3 bg-fondoOscuro rounded-full text-gray-400 disabled:opacity-30 active:scale-95"><ChevronRight size={20} /></button>
              </div>
            )}
          </>
        )}
      </section>
    </main>
  );
}