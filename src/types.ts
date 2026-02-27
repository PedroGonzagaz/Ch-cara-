export interface Booking {
  id: number;
  startDate: string;
  endDate: string;
  customerName: string;
  notes: string;
}

export interface DayInfo {
  date: Date;
  isCurrentMonth: boolean;
  isToday: boolean;
  booking?: Booking;
}
