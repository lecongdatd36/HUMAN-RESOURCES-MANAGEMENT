/**
 * Standardized API Response Helper
 * Đảm bảo tất cả API endpoints trả về format thống nhất
 */

class ApiResponse {
    /**
     * Success response
     * @param {Object} res - Express response object
     * @param {*} data - Data to return
     * @param {String} message - Success message
     * @param {Number} statusCode - HTTP status code (default 200)
     */
    static success(res, data, message = 'Success', statusCode = 200) {
        return res.status(statusCode).json({
            success: true,
            message,
            data,
            timestamp: new Date().toISOString()
        });
    }

    /**
     * Error response
     * @param {Object} res - Express response object
     * @param {String} message - Error message
     * @param {Number} statusCode - HTTP status code (default 500)
     * @param {String} errorCode - Error code for client handling
     */
    static error(res, message, statusCode = 500, errorCode = 'INTERNAL_ERROR') {
        return res.status(statusCode).json({
            success: false,
            message,
            error: {
                code: errorCode,
                timestamp: new Date().toISOString()
            }
        });
    }

    /**
     * Paginated response
     * @param {Object} res - Express response object
     * @param {Array} data - Data array
     * @param {Number} page - Current page
     * @param {Number} limit - Items per page
     * @param {Number} total - Total items count
     */
    static paginated(res, data, page, limit, total, message = 'Success') {
        return res.status(200).json({
            success: true,
            message,
            data,
            pagination: {
                page: parseInt(page),
                limit: parseInt(limit),
                total,
                totalPages: Math.ceil(total / limit),
                hasNext: page * limit < total,
                hasPrev: page > 1
            },
            timestamp: new Date().toISOString()
        });
    }

    /**
     * Not Found response
     * @param {Object} res - Express response object
     * @param {String} message - Not found message
     */
    static notFound(res, message = 'Resource not found') {
        return this.error(res, message, 404, 'NOT_FOUND');
    }

    /**
     * Validation Error response
     * @param {Object} res - Express response object
     * @param {String} message - Validation error message
     * @param {Array} errors - Array of validation errors
     */
    static validationError(res, message = 'Validation failed', errors = []) {
        return res.status(400).json({
            success: false,
            message,
            error: {
                code: 'VALIDATION_ERROR',
                details: errors,
                timestamp: new Date().toISOString()
            }
        });
    }

    /**
     * Unauthorized response
     * @param {Object} res - Express response object
     * @param {String} message - Unauthorized message
     */
    static unauthorized(res, message = 'Unauthorized access') {
        return this.error(res, message, 401, 'UNAUTHORIZED');
    }

    /**
     * Forbidden response
     * @param {Object} res - Express response object
     * @param {String} message - Forbidden message
     */
    static forbidden(res, message = 'Access forbidden') {
        return this.error(res, message, 403, 'FORBIDDEN');
    }
}

module.exports = ApiResponse;
