/**
 * HTTP Status Codes
 */
export const HttpStatus = {
  // Success
  OK: 200,
  CREATED: 201,
  ACCEPTED: 202,
  NO_CONTENT: 204,

  // Client Errors
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  UNPROCESSABLE_ENTITY: 422,
  TOO_MANY_REQUESTS: 429,

  // Server Errors
  INTERNAL_SERVER_ERROR: 500,
  NOT_IMPLEMENTED: 501,
  BAD_GATEWAY: 502,
  SERVICE_UNAVAILABLE: 503,
} as const;

/**
 * Common API Messages
 */
export const ApiMessages = {
  // Auth
  LOGIN_SUCCESS: "Đăng nhập thành công",
  LOGOUT_SUCCESS: "Đăng xuất thành công",
  REGISTER_SUCCESS: "Đăng ký thành công",
  TOKEN_REFRESH_SUCCESS: "Đã làm mới phiên đăng nhập",
  PASSWORD_CHANGED: "Đã đổi mật khẩu",
  PROFILE_UPDATED: "Đã cập nhật hồ sơ",

  // Resource (generic)
  RESOURCE_CREATED: "Đã tạo dữ liệu",
  RESOURCE_UPDATED: "Đã cập nhật dữ liệu",
  RESOURCE_DELETED: "Đã xóa dữ liệu",
  RESOURCE_FETCHED: "Đã tải dữ liệu",
  RESOURCE_TOGGLE: "Đã đổi trạng thái",

  // Errors
  UNAUTHORIZED: "Vui lòng đăng nhập",
  FORBIDDEN: "Bạn không có quyền truy cập",
  NOT_FOUND: "Không tìm thấy dữ liệu",
  VALIDATION_ERROR: "Dữ liệu không hợp lệ",
  INTERNAL_ERROR: "Hệ thống gặp lỗi. Vui lòng thử lại sau.",
  INVALID_CREDENTIALS: "Email hoặc mật khẩu không đúng",
  EMAIL_ALREADY_EXISTS: "Email đã được đăng ký",
  INVALID_TOKEN: "Phiên đăng nhập không hợp lệ hoặc đã hết hạn",

  // General
  SUCCESS: "Thao tác thành công",
  FAILED: "Thao tác không thành công",
} as const;

/**
 * Pagination defaults
 */
export const Pagination = {
  DEFAULT_PAGE: 1,
  DEFAULT_LIMIT: 10,
  MAX_LIMIT: 100,
} as const;

/**
 * Token expiration times (in seconds or string format)
 */
export const TokenExpiration = {
  ACCESS_TOKEN: "15m", // 15 minutes
  REFRESH_TOKEN: "7d", // 7 days
  RESET_PASSWORD: "1h", // 1 hour
  EMAIL_VERIFICATION: "24h", // 24 hours
} as const;

/**
 * Regex patterns
 */
export const RegexPatterns = {
  EMAIL: /^\S+@\S+\.\S+$/,
  PHONE_VN: /^(0|\+84)[0-9]{9,10}$/,
  PASSWORD: /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)[a-zA-Z\d@$!%*?&]{8,}$/,
  URL: /^https?:\/\/.+/,
} as const;
