const notificationRepo = require('../repositories/notificationRepo');

/**
 * 📢 ADMIN - Tạo thông báo toàn công ty
 */
exports.createCompanyNotification = async (req, res) => {
    try {
        const { title, content } = req.body;
        const file = req.file;
        const admin_id = req.user.id;

        if (!title || !content) {
            return res.status(400).json({ message: 'Vui lòng nhập đầy đủ tiêu đề và nội dung' });
        }

        // Xử lý hình ảnh nếu có
        let imageBuffer = null;
        if (file && file.buffer) {
            imageBuffer = Buffer.isBuffer(file.buffer) ? file.buffer : Buffer.from(file.buffer);
        }

        const notification = await notificationRepo.createNotification({
            title,
            content,
            type: 'COMPANY',
            created_by: admin_id,
            created_by_role: 'ADMIN',
            department_id: null,
            image: imageBuffer
        });

        return res.json({
            success: true,
            message: 'Tạo thông báo thành công',
            data: notification
        });
    } catch (error) {
        console.error('❌ [ERROR] Creating company notification FAILED:', error);
        return res.status(500).json({
            success: false,
            message: 'Lỗi khi tạo thông báo',
            error: error.message
        });
    }
};

/**
 * 📢 MANAGER - Tạo thông báo phòng ban
 */
exports.createDepartmentNotification = async (req, res) => {
    try {
        const { title, content } = req.body;
        const file = req.file;
        const manager_id = req.user.id;
        const department_id = req.user.department_id;

        if (!title || !content) {
            return res.status(400).json({ message: 'Vui lòng nhập đầy đủ tiêu đề và nội dung' });
        }

        if (!department_id) {
            return res.status(403).json({ message: 'Bạn chưa được phân công phòng ban' });
        }

        // Xử lý hình ảnh nếu có
        let imageBuffer = null;
        if (file && file.buffer) {
            imageBuffer = Buffer.isBuffer(file.buffer) ? file.buffer : Buffer.from(file.buffer);
        }

        const notification = await notificationRepo.createNotification({
            title,
            content,
            type: 'DEPARTMENT',
            created_by: manager_id,
            created_by_role: 'MANAGER',
            department_id,
            image: imageBuffer
        });

        res.json({
            message: 'Tạo thông báo phòng ban thành công',
            notification
        });
    } catch (error) {
        console.error('Error creating department notification:', error);
        res.status(500).json({ message: 'Lỗi khi tạo thông báo' });
    }
};

/**
 * 📋 ADMIN - Xem tất cả thông báo
 */
exports.getAllNotifications = async (req, res) => {
    try {
        const notifications = await notificationRepo.getAllNotifications();
        return res.json({ success: true, data: notifications });
    } catch (error) {
        console.error('Error getting all notifications:', error);
        return res.status(500).json({ success: false, message: 'Lỗi khi lấy danh sách thông báo' });
    }
};;

/**
 * 📋 MANAGER - Xem thông báo phòng ban
 */
exports.getDepartmentNotifications = async (req, res) => {
    try {
        const department_id = req.user.department_id;

        if (!department_id) {
            return res.status(403).json({ message: 'Bạn chưa được phân công phòng ban' });
        }

        const notifications = await notificationRepo.getNotificationsByDepartment(department_id);
        res.json(notifications);
    } catch (error) {
        console.error('Error getting department notifications:', error);
        res.status(500).json({ message: 'Lỗi khi lấy thông báo phòng ban' });
    }
};

/**
 * 📋 EMPLOYEE - Xem thông báo của mình (Tổng + Phòng ban)
 */
exports.getMyNotifications = async (req, res) => {
    try {
        const employee_id = req.user.id;
        const notifications = await notificationRepo.getNotificationsForEmployee(employee_id);

        res.json(notifications);
    } catch (error) {
        console.error('Error getting employee notifications:', error);
        res.status(500).json({ message: 'Lỗi khi lấy thông báo' });
    }
};

/**
 * ✅ EMPLOYEE - Đánh dấu đã đọc
 */
exports.markAsRead = async (req, res) => {
    try {
        const { id } = req.params;
        const employee_id = req.user.id;

        await notificationRepo.markAsRead(id, employee_id);

        res.json({ message: 'Đã đánh dấu đã đọc' });
    } catch (error) {
        console.error('Error marking notification as read:', error);
        res.status(500).json({ message: 'Lỗi khi đánh dấu đã đọc' });
    }
};

/**
 * 📊 EMPLOYEE - Số thông báo chưa đọc (badge)
 */
exports.getUnreadCount = async (req, res) => {
    try {
        const employee_id = req.user.id;
        const count = await notificationRepo.getUnreadCount(employee_id);

        res.json({ unread_count: count });
    } catch (error) {
        console.error('Error getting unread count:', error);
        res.status(500).json({ message: 'Lỗi khi đếm thông báo chưa đọc' });
    }
};

/**
 * 🗑️ ADMIN/MANAGER - Xóa thông báo
 */
exports.deleteNotification = async (req, res) => {
    try {
        const { id } = req.params;
        const user = req.user;

        // Kiểm tra quyền
        const notification = await notificationRepo.getNotificationById(id);

        if (!notification) {
            return res.status(404).json({ message: 'Không tìm thấy thông báo' });
        }

        // Admin xóa được tất cả, Manager chỉ xóa được thông báo của mình
        if (user.userType !== 'ADMIN' && notification.created_by !== user.id) {
            return res.status(403).json({ message: 'Bạn không có quyền xóa thông báo này' });
        }

        await notificationRepo.deleteNotification(id);

        res.json({ message: 'Xóa thông báo thành công' });
    } catch (error) {
        console.error('Error deleting notification:', error);
        res.status(500).json({ message: 'Lỗi khi xóa thông báo' });
    }
};

/**
 * ✏️ ADMIN/MANAGER - Cập nhật thông báo
 */
exports.updateNotification = async (req, res) => {
    try {
        const { id } = req.params;
        const { title, content } = req.body;
        const file = req.file;
        const user = req.user;

        if (!title || !content) {
            return res.status(400).json({ message: 'Vui lòng nhập đầy đủ tiêu đề và nội dung' });
        }

        // Kiểm tra quyền
        const notification = await notificationRepo.getNotificationById(id);

        if (!notification) {
            return res.status(404).json({ message: 'Không tìm thấy thông báo' });
        }

        // Admin sửa được tất cả, Manager chỉ sửa được thông báo của mình
        if (user.userType !== 'ADMIN' && notification.created_by !== user.id) {
            return res.status(403).json({ message: 'Bạn không có quyền sửa thông báo này' });
        }

        // Xử lý hình ảnh nếu có
        const updateData = { title, content };
        if (file && file.buffer) {
            updateData.image = Buffer.isBuffer(file.buffer) ? file.buffer : Buffer.from(file.buffer);
        }

        const updated = await notificationRepo.updateNotification(id, updateData);

        res.json({
            message: 'Cập nhật thông báo thành công',
            notification: updated
        });
    } catch (error) {
        console.error('Error updating notification:', error);
        res.status(500).json({ message: 'Lỗi khi cập nhật thông báo' });
    }
};

/**
 * 🖼️ Lấy hình ảnh của thông báo
 */
exports.getNotificationImage = async (req, res) => {
    try {
        const { id } = req.params;
        const image = await notificationRepo.getNotificationImage(id);
        
        if (!image) {
            return res.status(404).setHeader('Content-Type', 'text/plain').send('Không có hình ảnh');
        }
        
        res.setHeader('Content-Type', 'image/png');
        res.setHeader('Cache-Control', 'public, max-age=3600');
        res.setHeader('Access-Control-Allow-Origin', '*');
        res.send(image);
    } catch (error) {
        console.error('Error getting notification image:', error);
        res.status(500).json({ message: 'Lỗi khi lấy hình ảnh' });
    }
};

module.exports = exports;
