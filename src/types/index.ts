export * from './user'
export * from './pet'
export * from './service'
export * from './booking'
export * from './timeline'
export * from './invoice'
export * from './review'
export * from './report'
export * from './notification'
export * from './boarding-room'
export * from './dashboard'
export * from './chatbot'

export interface Pagination {
  total: number
  page: number
  limit: number
  totalPages: number
}
