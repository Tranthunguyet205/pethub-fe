/** GET /dashboard/stats — số liệu tổng quan cho ADMIN, ngày/tháng theo giờ Việt Nam */
export interface DashboardStats {
  /** Ngày thống kê, dạng YYYY-MM-DD */
  date: string
  bookings: {
    /** Số đơn có lịch hẹn hôm nay (không tính đơn hủy / vắng mặt) */
    today: number
    sameDayLastWeek: number
    /** null khi cùng ngày tuần trước không có đơn nào */
    changePercent: number | null
  }
  /** Tính trên đơn COMPLETED, theo ngày trả thú cưng */
  revenue: {
    today: number
    thisMonth: number
  }
  rooms: {
    /** Không gồm phòng đang bảo trì */
    total: number
    occupied: number
    maintenance: number
    occupancyRate: number
  }
  services: {
    completedToday: number
    /** Số đơn đang CHECKED_IN hoặc IN_PROGRESS */
    activeBookings: number
  }
  /** Top dịch vụ được đặt trong tháng */
  popularServices: PopularService[]
  /** Top nhân viên trong tháng */
  staffPerformance: StaffPerformance[]
}

export interface PopularService {
  serviceId: number
  name: string
  count: number
  percent: number
}

export interface StaffPerformance {
  staffId: number
  fullName: string
  completedServices: number
  /** Tổng giá dịch vụ đã hoàn thành, không gồm tiền phòng */
  revenue: number
}
