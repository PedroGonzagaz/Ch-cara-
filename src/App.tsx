import React, { useState, useEffect } from 'react';
import { 
  ChevronLeft, 
  ChevronRight, 
  Plus, 
  Trash2, 
  Calendar as CalendarIcon, 
  User, 
  FileText,
  Menu,
  X,
  Lock,
  Unlock,
  Moon,
  Sun,
  Info
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Booking, DayInfo } from './types';

// Reusable Modal Component
const Modal = ({ isOpen, onClose, title, children, type = 'default' }: { 
  isOpen: boolean, 
  onClose: () => void, 
  title: string, 
  children: React.ReactNode,
  type?: 'default' | 'danger'
}) => (
  <AnimatePresence>
    {isOpen && (
      <div className="fixed inset-0 z-50 flex items-center justify-center p-6">
        <motion.div 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="absolute inset-0 bg-black/40 backdrop-blur-sm"
        />
        <motion.div 
          initial={{ opacity: 0, y: 20, scale: 0.95 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 20, scale: 0.95 }}
          className="relative bg-white dark:bg-dark-surface rounded-3xl shadow-2xl w-full max-w-md overflow-hidden"
        >
          <div className={`${type === 'danger' ? 'bg-red-500' : 'bg-primary'} p-6 text-white flex justify-between items-center`}>
            <h3 className="serif text-2xl">{title}</h3>
            <button onClick={onClose} className="hover:bg-white/10 p-1 rounded-full">
              <X size={24} />
            </button>
          </div>
          <div className="p-6">
            {children}
          </div>
        </motion.div>
      </div>
    )}
  </AnimatePresence>
);

export default function App() {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [currentDate, setCurrentDate] = useState(new Date());
  const [isAdmin, setIsAdmin] = useState(false);
  const [isDarkMode, setIsDarkMode] = useState(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('theme') === 'dark' || 
        (!localStorage.getItem('theme') && window.matchMedia('(prefers-color-scheme: dark)').matches);
    }
    return false;
  });
  const [showAddModal, setShowAddModal] = useState(false);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [showSelector, setShowSelector] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState<{show: boolean, id: number | null}>({show: false, id: null});
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [formError, setFormError] = useState('');
  const [newBooking, setNewBooking] = useState({
    startDate: '',
    endDate: '',
    customerName: '',
    notes: ''
  });
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (isDarkMode) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('theme', 'light');
    }
  }, [isDarkMode]);

  useEffect(() => {
    fetchBookings();
  }, []);

  const fetchBookings = async () => {
    try {
      const response = await fetch('/api/bookings');
      const data = await response.json();
      setBookings(data);
    } catch (error) {
      console.error('Error fetching bookings:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleAddBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (new Date(newBooking.startDate) > new Date(newBooking.endDate)) {
      setFormError('A data de fim não pode ser anterior à data de início');
      return;
    }

    try {
      const response = await fetch('/api/bookings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newBooking)
      });
      
      if (response.ok) {
        fetchBookings();
        setShowAddModal(false);
        setNewBooking({ startDate: '', endDate: '', customerName: '', notes: '' });
      } else {
        const data = await response.json();
        setFormError(data.error || 'Falha ao criar reserva');
      }
    } catch (error) {
      console.error('Error adding booking:', error);
      setFormError('Erro de conexão');
    }
  };

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    try {
      const response = await fetch('/api/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password })
      });
      const data = await response.json();
      if (data.success) {
        setIsAdmin(true);
        setShowAuthModal(false);
        setPassword('');
      } else {
        setAuthError('Senha incorreta');
      }
    } catch (error) {
      setAuthError('Erro ao validar senha');
    }
  };

  const handleAdminToggle = () => {
    if (isAdmin) {
      setIsAdmin(false);
    } else {
      setShowAuthModal(true);
    }
  };

  const jumpToDate = (month: number, year: number) => {
    setCurrentDate(new Date(year, month, 1));
    setShowSelector(false);
  };

  const handleDeleteBooking = async (e: React.MouseEvent, id: number) => {
    e.stopPropagation();
    setShowDeleteConfirm({ show: true, id });
  };

  const confirmDelete = async () => {
    if (showDeleteConfirm.id === null) return;
    
    try {
      const response = await fetch(`/api/bookings/${showDeleteConfirm.id}`, { method: 'DELETE' });
      if (response.ok) {
        fetchBookings();
        setShowDeleteConfirm({ show: false, id: null });
      } else {
        const errorData = await response.json();
        setAuthError(`Erro ao excluir: ${errorData.error || 'Erro desconhecido'}`);
        setShowAuthModal(true);
      }
    } catch (error) {
      console.error('Error deleting booking:', error);
    }
  };

  const getDaysInMonth = (date: Date): DayInfo[] => {
    const year = date.getFullYear();
    const month = date.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    
    const days: DayInfo[] = [];
    
    // Previous month padding
    const startPadding = firstDay.getDay();
    for (let i = startPadding - 1; i >= 0; i--) {
      const d = new Date(year, month, -i);
      days.push({ date: d, isCurrentMonth: false, isToday: false });
    }
    
    // Current month
    const today = new Date();
    for (let i = 1; i <= lastDay.getDate(); i++) {
      const d = new Date(year, month, i);
      const isToday = d.toDateString() === today.toDateString();
      
      // Find if this day is booked
      const booking = bookings.find(b => {
        const start = new Date(b.startDate);
        const end = new Date(b.endDate);
        // Normalize time for comparison
        const check = new Date(d);
        check.setHours(0,0,0,0);
        start.setHours(0,0,0,0);
        end.setHours(0,0,0,0);
        return check >= start && check <= end;
      });

      days.push({ date: d, isCurrentMonth: true, isToday, booking });
    }
    
    // Next month padding
    const endPadding = 42 - days.length;
    for (let i = 1; i <= endPadding; i++) {
      const d = new Date(year, month + 1, i);
      days.push({ date: d, isCurrentMonth: false, isToday: false });
    }
    
    return days;
  };

  const monthNames = [
    "Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho",
    "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"
  ];

  const nextMonth = () => setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1));
  const prevMonth = () => setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1));

  return (
    <div className="min-h-screen pb-12">
      {/* Header */}
      <header className="bg-white dark:bg-dark-surface border-b border-black/5 dark:border-white/10 px-6 py-8 mb-8 transition-colors">
        <div className="max-w-5xl mx-auto flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="serif text-4xl font-medium text-primary tracking-tight">
              Holiday Eventos
            </h1>
            <p className="text-sm text-black/50 dark:text-white/40 mt-1 uppercase tracking-widest font-medium">
              Disponibilidade e Reservas
            </p>
          </div>
          
          <div className="flex items-center gap-3">
            <button 
              onClick={() => setIsDarkMode(!isDarkMode)}
              className="p-2 bg-black/5 dark:bg-white/5 text-black/60 dark:text-white/60 rounded-full hover:bg-black/10 dark:hover:bg-white/10 transition-all"
              title={isDarkMode ? "Modo Claro" : "Modo Escuro"}
            >
              {isDarkMode ? <Sun size={20} /> : <Moon size={20} />}
            </button>

            <button 
              onClick={handleAdminToggle}
              className={`flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium transition-all ${
                isAdmin ? 'bg-primary text-white' : 'bg-black/5 dark:bg-white/5 text-black/60 dark:text-white/60 hover:bg-black/10 dark:hover:bg-white/10'
              }`}
            >
              {isAdmin ? <Unlock size={16} /> : <Lock size={16} />}
              {isAdmin ? 'Modo Admin' : 'Acesso Restrito'}
            </button>
            
            {isAdmin && (
              <button 
                onClick={() => setShowAddModal(true)}
                className="flex items-center gap-2 px-4 py-2 bg-accent text-white rounded-full text-sm font-medium hover:opacity-90 transition-all shadow-md"
              >
                <Plus size={16} />
                Nova Reserva
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-6">
        {/* Calendar Controls */}
        <div className="flex items-center justify-between mb-6">
          <div className="relative">
            <button 
              onClick={() => setShowSelector(!showSelector)}
              className="serif text-2xl font-medium flex items-center gap-2 hover:bg-black/5 dark:hover:bg-white/5 px-3 py-1 rounded-xl transition-colors dark:text-white"
            >
              {monthNames[currentDate.getMonth()]} {currentDate.getFullYear()}
              <ChevronLeft size={16} className={`transition-transform rotate-270 ${showSelector ? 'rotate-90' : '-rotate-90'}`} />
            </button>

            <AnimatePresence>
              {showSelector && (
                <motion.div 
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 10 }}
                  className="absolute top-full left-0 mt-2 bg-white dark:bg-dark-surface rounded-2xl shadow-xl border border-black/5 dark:border-white/10 p-4 z-40 w-[300px]"
                >
                  <div className="grid grid-cols-3 gap-2 mb-4">
                    {monthNames.map((name, i) => (
                      <button 
                        key={name}
                        onClick={() => jumpToDate(i, currentDate.getFullYear())}
                        className={`text-xs py-2 rounded-lg transition-colors ${
                          currentDate.getMonth() === i ? 'bg-primary text-white' : 'hover:bg-black/5 dark:hover:bg-white/5 dark:text-white/70'
                        }`}
                      >
                        {name.substring(0, 3)}
                      </button>
                    ))}
                  </div>
                  <div className="border-t border-black/5 dark:border-white/10 pt-4 flex items-center justify-between dark:text-white">
                    <button onClick={() => jumpToDate(currentDate.getMonth(), currentDate.getFullYear() - 1)} className="p-1 hover:bg-black/5 dark:hover:bg-white/5 rounded-full">
                      <ChevronLeft size={16} />
                    </button>
                    <span className="font-bold">{currentDate.getFullYear()}</span>
                    <button onClick={() => jumpToDate(currentDate.getMonth(), currentDate.getFullYear() + 1)} className="p-1 hover:bg-black/5 dark:hover:bg-white/5 rounded-full">
                      <ChevronRight size={16} />
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
          
          <div className="flex gap-2">
            <button onClick={prevMonth} className="p-2 hover:bg-black/5 dark:hover:bg-white/5 rounded-full transition-colors dark:text-white">
              <ChevronLeft size={24} />
            </button>
            <button onClick={nextMonth} className="p-2 hover:bg-black/5 dark:hover:bg-white/5 rounded-full transition-colors dark:text-white">
              <ChevronRight size={24} />
            </button>
          </div>
        </div>

        {/* Calendar Grid */}
        <div className="bg-white dark:bg-dark-surface rounded-3xl shadow-sm border border-black/5 dark:border-white/10 overflow-hidden transition-colors">
          <div className="grid grid-cols-7 border-b border-black/5 dark:border-white/10">
            {['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'].map(day => (
              <div key={day} className="py-4 text-center text-xs font-bold uppercase tracking-widest text-black/40 dark:text-white/30">
                {day}
              </div>
            ))}
          </div>
          
          <div className="grid grid-cols-7">
            {getDaysInMonth(currentDate).map((day, idx) => (
              <div 
                key={idx} 
                className={`min-h-[100px] md:min-h-[140px] p-2 border-r border-b border-black/5 dark:border-white/10 relative group transition-colors ${
                  !day.isCurrentMonth ? 'bg-black/[0.02] dark:bg-white/[0.02] text-black/20 dark:text-white/10' : 'text-black/80 dark:text-white/80'
                } ${day.isToday ? 'bg-primary/5 dark:bg-primary/10' : ''}`}
              >
                <span className={`text-sm font-medium ${day.isToday ? 'bg-primary text-white w-7 h-7 flex items-center justify-center rounded-full' : ''}`}>
                  {day.date.getDate()}
                </span>
                
                {day.booking && (
                  <motion.div 
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className={`mt-2 p-1.5 rounded-lg text-[10px] md:text-xs font-medium leading-tight shadow-sm relative group/booking ${
                      isAdmin ? 'bg-accent text-white' : 'bg-primary text-white'
                    }`}
                  >
                    <div className="flex justify-between items-start">
                      <span className="truncate">
                        {isAdmin ? day.booking.customerName || 'Reservado' : 'Ocupado'}
                      </span>
                      {isAdmin && (
                        <button 
                          onClick={(e) => handleDeleteBooking(e, day.booking!.id)}
                          className="ml-1 p-1 hover:bg-white/20 rounded transition-colors"
                          title="Excluir reserva"
                        >
                          <Trash2 size={14} />
                        </button>
                      )}
                    </div>
                    
                    {/* Tooltip for notes */}
                    {day.booking.notes && (
                      <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-48 p-2 bg-black/90 text-white text-[10px] rounded-lg opacity-0 group-hover/booking:opacity-100 pointer-events-none transition-opacity z-50 shadow-xl">
                        <div className="font-bold mb-1 flex items-center gap-1">
                          <Info size={10} /> Notas:
                        </div>
                        {day.booking.notes}
                        <div className="absolute top-full left-1/2 -translate-x-1/2 border-8 border-transparent border-t-black/90"></div>
                      </div>
                    )}

                    {isAdmin && day.booking.notes && (
                      <div className="mt-1 opacity-80 truncate italic">
                        {day.booking.notes}
                      </div>
                    )}
                  </motion.div>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Legend */}
        <div className="mt-8 flex flex-wrap gap-6 text-sm text-black/60 dark:text-white/60">
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 rounded bg-white dark:bg-dark-surface border border-black/10 dark:border-white/20"></div>
            <span className="dark:text-white/80">Disponível</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 rounded bg-primary"></div>
            <span className="dark:text-white/80">Ocupado</span>
          </div>
          {isAdmin && (
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 rounded bg-accent"></div>
              <span className="dark:text-white/80">Sua Reserva (Admin)</span>
            </div>
          )}
        </div>
      </main>

      {/* Add Booking Modal */}
      <Modal 
        isOpen={showAddModal} 
        onClose={() => {
          setShowAddModal(false);
          setFormError('');
        }} 
        title="Nova Reserva"
      >
        <form onSubmit={handleAddBooking} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="text-[10px] uppercase tracking-widest font-bold text-black/40 dark:text-white/30">Início</label>
              <input 
                type="date" 
                required
                value={newBooking.startDate}
                onChange={e => setNewBooking({...newBooking, startDate: e.target.value})}
                className="w-full px-4 py-2 bg-black/5 dark:bg-white/5 border-none rounded-xl focus:ring-2 focus:ring-primary outline-none transition-all dark:text-white"
              />
            </div>
            <div className="space-y-1">
              <label className="text-[10px] uppercase tracking-widest font-bold text-black/40 dark:text-white/30">Fim</label>
              <input 
                type="date" 
                required
                value={newBooking.endDate}
                onChange={e => setNewBooking({...newBooking, endDate: e.target.value})}
                className="w-full px-4 py-2 bg-black/5 dark:bg-white/5 border-none rounded-xl focus:ring-2 focus:ring-primary outline-none transition-all dark:text-white"
              />
            </div>
          </div>
          
          <div className="space-y-1">
            <label className="text-[10px] uppercase tracking-widest font-bold text-black/40 dark:text-white/30">Nome do Cliente</label>
            <div className="relative">
              <User size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-black/30 dark:text-white/20" />
              <input 
                type="text" 
                placeholder="Ex: João Silva"
                value={newBooking.customerName}
                onChange={e => setNewBooking({...newBooking, customerName: e.target.value})}
                className="w-full pl-11 pr-4 py-2 bg-black/5 dark:bg-white/5 border-none rounded-xl focus:ring-2 focus:ring-primary outline-none transition-all dark:text-white"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-[10px] uppercase tracking-widest font-bold text-black/40 dark:text-white/30">Observações</label>
            <div className="relative">
              <FileText size={16} className="absolute left-4 top-3 text-black/30 dark:text-white/20" />
              <textarea 
                placeholder="Detalhes da reserva..."
                rows={3}
                value={newBooking.notes}
                onChange={e => setNewBooking({...newBooking, notes: e.target.value})}
                className="w-full pl-11 pr-4 py-2 bg-black/5 dark:bg-white/5 border-none rounded-xl focus:ring-2 focus:ring-primary outline-none transition-all resize-none dark:text-white"
              />
            </div>
          </div>

          {formError && <p className="text-red-500 text-xs mt-1">{formError}</p>}

          <button 
            type="submit"
            className="w-full py-3 bg-primary text-white rounded-xl font-medium hover:opacity-90 transition-all shadow-lg mt-4"
          >
            Salvar Reserva
          </button>
        </form>
      </Modal>

      {/* Auth Modal */}
      <Modal 
        isOpen={showAuthModal} 
        onClose={() => {
          setShowAuthModal(false);
          setAuthError('');
        }} 
        title="Acesso Restrito"
      >
        <form onSubmit={handleAuth} className="space-y-4">
          <div className="space-y-1">
            <label className="text-[10px] uppercase tracking-widest font-bold text-black/40 dark:text-white/30">Senha de Administrador</label>
            <div className="relative">
              <Lock size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-black/30 dark:text-white/20" />
              <input 
                type="password" 
                required
                autoFocus
                placeholder="••••••••"
                value={password}
                onChange={e => setPassword(e.target.value)}
                className="w-full pl-11 pr-4 py-2 bg-black/5 dark:bg-white/5 border-none rounded-xl focus:ring-2 focus:ring-primary outline-none transition-all dark:text-white"
              />
            </div>
            {authError && <p className="text-red-500 text-xs mt-1">{authError}</p>}
          </div>

          <button 
            type="submit"
            className="w-full py-3 bg-primary text-white rounded-xl font-medium hover:opacity-90 transition-all shadow-lg mt-4"
          >
            Entrar
          </button>
        </form>
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal 
        isOpen={showDeleteConfirm.show} 
        onClose={() => setShowDeleteConfirm({show: false, id: null})} 
        title="Confirmar Exclusão"
        type="danger"
      >
        <div className="space-y-6">
          <p className="text-black/60 dark:text-white/60 text-center">
            Tem certeza que deseja excluir esta reserva? Esta ação não pode ser desfeita.
          </p>

          <div className="flex gap-3">
            <button 
              onClick={() => setShowDeleteConfirm({show: false, id: null})}
              className="flex-1 py-3 bg-black/5 dark:bg-white/5 text-black/60 dark:text-white/60 rounded-xl font-medium hover:bg-black/10 dark:hover:bg-white/10 transition-all"
            >
              Cancelar
            </button>
            <button 
              onClick={confirmDelete}
              className="flex-1 py-3 bg-red-500 text-white rounded-xl font-medium hover:opacity-90 transition-all shadow-lg"
            >
              Excluir
            </button>
          </div>
        </div>
      </Modal>

      {/* Mobile Nav Hint */}
      <div className="fixed bottom-6 left-1/2 -translate-x-1/2 bg-white/80 dark:bg-dark-surface/80 backdrop-blur-md border border-black/5 dark:border-white/10 px-6 py-3 rounded-full shadow-xl flex items-center gap-4 md:hidden transition-colors">
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-full bg-primary"></div>
          <span className="text-xs font-medium dark:text-white">Ocupado</span>
        </div>
        <div className="w-px h-4 bg-black/10 dark:bg-white/10"></div>
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-full bg-white dark:bg-dark-surface border border-black/20 dark:border-white/20"></div>
          <span className="text-xs font-medium dark:text-white">Livre</span>
        </div>
      </div>
    </div>
  );
}
