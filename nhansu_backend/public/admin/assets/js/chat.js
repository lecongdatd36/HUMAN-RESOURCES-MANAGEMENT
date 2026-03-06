// =====================================================
// CHAT NỘI BỘ - ADMIN/MANAGER
// =====================================================

let currentConversationId = null;
let currentUserId = null;
let currentOtherUserId = null; // Lưu otherUserId hiện tại
let pollingInterval = null;

// Khởi tạo
$(document).ready(() => {
    // Lấy user ID trước
    getCurrentUserId();
    
    // Load dữ liệu
    loadConversations();
    loadUnreadCount();
    startPolling();
    
    // Event handlers
    $('#newChatBtn').on('click', () => {
        loadAvailableUsers();
        $('#newChatModal').modal('show');
    });
    
    $('#newGroupChatBtn').on('click', () => {
        loadAvailableDepartments();
        $('#newGroupChatModal').modal('show');
    });
    
    $('#sendBtn').on('click', sendMessage);
    $('#messageInput').on('keypress', (e) => {
        if (e.which === 13) {
            sendMessage();
        }
    });
    
    $('#searchUsers').on('input', filterUsers);
    $('#searchDepartments').on('input', filterDepartments);
    $('#searchConversations').on('input', filterConversations);
});

// Load danh sách conversations
async function loadConversations() {
    try {
        console.log('💬 [Chat] Loading conversations...');
        const response = await apiCall('/api/chat/conversations', { method: 'GET' });
        console.log('💬 [Chat] Conversations response:', response);
        
        if (response && response.success) {
            const data = response.data || [];
            renderConversations(data);
        } else {
            console.error('❌ [Chat] Error load conversations:', response?.message || response?.error || 'Unknown error');
            $('#conversationsList').html(`
                <div class="empty-state">
                    <i class="fas fa-exclamation-triangle fa-3x mb-3"></i>
                    <p>Lỗi: ${response?.message || response?.error || 'Không thể tải danh sách'}</p>
                </div>
            `);
        }
    } catch (error) {
        console.error('❌ [Chat] Error load conversations:', error);
        $('#conversationsList').html(`
            <div class="empty-state">
                <i class="fas fa-exclamation-triangle fa-3x mb-3"></i>
                <p>Lỗi: ${error.message}</p>
            </div>
        `);
    }
}

// Render danh sách conversations
function renderConversations(conversations) {
    const container = $('#conversationsList');
    
    if (conversations.length === 0) {
        container.html(`
            <div class="empty-state">
                <i class="fas fa-comments fa-3x mb-3"></i>
                <p>Chưa có cuộc trò chuyện nào</p>
            </div>
        `);
        return;
    }
    
    container.empty();
    
    conversations.forEach(conv => {
        const unreadCount = conv.unread_count || 0;
        const lastMessage = conv.last_message || 'Chưa có tin nhắn';
        const displayName = conv.display_name || 'Người dùng';
        const time = formatTime(conv.last_message_at);
        const isGroup = conv.type === 'GROUP';
        const icon = isGroup ? '<i class="fas fa-users mr-2 text-primary"></i>' : '';
        
        const item = $(`
            <div class="conversation-item" data-conversation-id="${conv.conversation_id}" data-user-id="${conv.other_user_id || ''}" data-conversation-type="${conv.type || 'DIRECT'}">
                <div class="d-flex justify-content-between align-items-center">
                    <div>
                        ${icon}<strong>${escapeHtml(displayName)}</strong>
                        ${unreadCount > 0 ? `<span class="unread-badge">${unreadCount}</span>` : ''}
                    </div>
                    <small class="text-muted">${time}</small>
                </div>
                <div class="text-muted mt-1" style="font-size: 0.9em; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">
                    ${escapeHtml(lastMessage)}
                </div>
            </div>
        `);
        
        item.on('click', () => {
            if (isGroup) {
                openGroupConversation(conv.conversation_id, displayName);
            } else {
                openConversation(conv.conversation_id, conv.other_user_id, displayName);
            }
        });
        
        container.append(item);
    });
}

// Mở conversation (1-1)
async function openConversation(conversationId, otherUserId, displayName) {
    currentConversationId = conversationId;
    currentOtherUserId = otherUserId; // Lưu otherUserId
    
    // Update UI
    $('.conversation-item').removeClass('active');
    $(`.conversation-item[data-conversation-id="${conversationId}"]`).addClass('active');
    
    $('#chatHeader').show();
    $('#chatInputArea').show();
    $('#chatUserName').text(displayName);
    
    await loadMessages(conversationId);
}

// Mở group conversation
async function openGroupConversation(conversationId, displayName) {
    currentConversationId = conversationId;
    currentOtherUserId = null; // Group chat không có otherUserId
    
    // Update UI
    $('.conversation-item').removeClass('active');
    $(`.conversation-item[data-conversation-id="${conversationId}"]`).addClass('active');
    
    $('#chatHeader').show();
    $('#chatInputArea').show();
    $('#chatUserName').html(`<i class="fas fa-users mr-2"></i>${escapeHtml(displayName)}`);
    
    await loadMessages(conversationId);
}

// Load tin nhắn
async function loadMessages(conversationId) {
    try {
        const response = await apiCall(`/api/chat/messages/${conversationId}`, { method: 'GET' });
        
        if (response && response.success && response.data) {
            renderMessages(response.data);
            scrollToBottom();
        } else {
            console.error('Lỗi load messages:', response?.message || 'Unknown error');
        }
    } catch (error) {
        console.error('Lỗi load messages:', error);
    }
}

// Render tin nhắn
function renderMessages(messages) {
    const container = $('#chatMessages');
    container.empty();
    
    if (messages.length === 0) {
        container.html(`
            <div class="empty-state">
                <i class="fas fa-comment-dots fa-3x mb-3"></i>
                <p>Chưa có tin nhắn nào. Bắt đầu cuộc trò chuyện!</p>
            </div>
        `);
        return;
    }
    
    messages.forEach(msg => {
        const isOwn = msg.sender_id === currentUserId;
        const time = formatTime(msg.created_at);
        
        const messageHtml = $(`
            <div class="message-item ${isOwn ? 'own' : 'other'}">
                <div class="message-bubble">
                    ${!isOwn ? `<div style="font-size: 0.85em; font-weight: bold; margin-bottom: 4px;">${escapeHtml(msg.sender_name || 'Người dùng')}</div>` : ''}
                    <div>${escapeHtml(msg.message_text)}</div>
                    <div style="font-size: 0.75em; margin-top: 4px; opacity: 0.7;">${time}</div>
                </div>
            </div>
        `);
        
        container.append(messageHtml);
    });
}

// Gửi tin nhắn (hỗ trợ cả 1-1 và group chat)
async function sendMessage() {
    const messageText = $('#messageInput').val().trim();
    if (!messageText) return;
    
    // Kiểm tra xem có phải group chat không
    const activeItem = $(`.conversation-item.active`);
    const conversationType = activeItem.data('conversation-type') || 'DIRECT';
    const isGroupChat = conversationType === 'GROUP' || currentConversationId?.startsWith('group_');
    
    let requestBody = {
        message_text: messageText
    };
    
    if (isGroupChat && currentConversationId) {
        // Group chat: dùng conversation_id
        requestBody.conversation_id = currentConversationId;
    } else {
        // 1-1 chat: cần receiver_id
        let otherUserId = currentOtherUserId;
        
        if (!otherUserId) {
            otherUserId = activeItem.data('user-id');
        }
        
        if (!otherUserId) {
            otherUserId = $(`.conversation-item[data-user-id]`).first().data('user-id');
        }
        
        if (!otherUserId) {
            otherUserId = $('#chatHeader').data('user-id');
        }
        
        if (!otherUserId) {
            console.error('❌ [Chat] Không tìm thấy otherUserId');
            alert('Không tìm thấy người nhận. Vui lòng chọn lại người để chat.');
            return;
        }
        
        requestBody.receiver_id = otherUserId;
    }
    
    $('#messageInput').val('');
    
    try {
        console.log('💬 [Chat] Sending message:', requestBody);
        
        const response = await apiCall('/api/chat/send', {
            method: 'POST',
            body: JSON.stringify(requestBody)
        });
        
        console.log('💬 [Chat] Send response:', response);
        
        if (response && response.success) {
            // Nếu chưa có conversation_id (1-1 chat mới), reload để lấy ID
            if (!currentConversationId && !isGroupChat && response.data) {
                await loadConversations();
                const conversations = await apiCall('/api/chat/conversations', { method: 'GET' });
                if (conversations && conversations.success && conversations.data) {
                    const newConv = conversations.data.find(c => c.other_user_id === requestBody.receiver_id);
                    if (newConv) {
                        currentConversationId = newConv.conversation_id;
                        openConversation(newConv.conversation_id, requestBody.receiver_id, $('#chatUserName').text());
                    }
                }
            } else if (currentConversationId) {
                // Reload messages
                await loadMessages(currentConversationId);
            }
            await loadConversations();
        } else {
            alert('Lỗi: ' + (response?.message || response?.error || 'Không thể gửi tin nhắn'));
        }
    } catch (error) {
        console.error('❌ [Chat] Error send message:', error);
        alert('Lỗi khi gửi tin nhắn: ' + error.message);
    }
}

// Load danh sách nhân viên để chat
async function loadAvailableUsers() {
    try {
        console.log('💬 [Chat] Loading users...');
        const response = await apiCall('/api/chat/users', { method: 'GET' });
        console.log('💬 [Chat] Users response:', response);
        
        if (response && response.success) {
            const data = response.data || [];
            renderUsers(data);
        } else {
            console.error('❌ [Chat] Error load users:', response?.message || response?.error || 'Unknown error');
            $('#usersList').html(`
                <div class="text-center p-3">
                    <p class="text-danger">Lỗi: ${response?.message || response?.error || 'Không thể tải danh sách'}</p>
                </div>
            `);
        }
    } catch (error) {
        console.error('❌ [Chat] Error load users:', error);
        $('#usersList').html(`
            <div class="text-center p-3">
                <p class="text-danger">Lỗi: ${error.message}</p>
            </div>
        `);
    }
}

// Render danh sách nhân viên
function renderUsers(users) {
    const container = $('#usersList');
    container.empty();
    
    users.forEach(user => {
        const item = $(`
            <div class="list-group-item list-group-item-action user-item" data-user-id="${user.id}">
                <div class="d-flex align-items-center">
                    <div class="mr-3">
                        <div class="rounded-circle bg-primary text-white d-flex align-items-center justify-content-center" 
                             style="width: 40px; height: 40px;">
                            ${(user.full_name || 'U')[0].toUpperCase()}
                        </div>
                    </div>
                    <div>
                        <strong>${escapeHtml(user.full_name || 'Người dùng')}</strong>
                        <div class="text-muted small">${escapeHtml(user.department_name || 'Chưa có phòng ban')}</div>
                    </div>
                </div>
            </div>
        `);
        
        item.on('click', () => {
            startNewChat(user.id, user.full_name || 'Người dùng');
        });
        
        container.append(item);
    });
}

// Bắt đầu chat mới
async function startNewChat(otherUserId, displayName) {
    $('#newChatModal').modal('hide');
    
    // Tạo conversation mới bằng cách gửi tin nhắn đầu tiên
    // Hoặc tìm conversation đã có
    try {
        // Tìm conversation đã có
        const conversations = await apiCall('/api/chat/conversations', { method: 'GET' });
        if (conversations && conversations.success && conversations.data) {
            const existingConv = conversations.data.find(c => c.other_user_id === otherUserId);
            if (existingConv) {
                openConversation(existingConv.conversation_id, otherUserId, displayName);
                return;
            }
        }
        
        // Nếu chưa có, mở conversation với otherUserId
        // Conversation sẽ được tạo khi gửi tin nhắn đầu tiên
        currentConversationId = null;
        currentOtherUserId = otherUserId; // Lưu vào biến global
        
        $('#chatHeader').show();
        $('#chatInputArea').show();
        $('#chatUserName').text(displayName);
        $('#chatHeader').data('user-id', otherUserId); // Lưu vào data attribute
        $('#chatMessages').html(`
            <div class="empty-state">
                <i class="fas fa-comment-dots fa-3x mb-3"></i>
                <p>Bắt đầu cuộc trò chuyện với ${escapeHtml(displayName)}</p>
            </div>
        `);
        
        console.log('✅ [Chat] Started new chat with user ID:', otherUserId);
        
    } catch (error) {
        console.error('Lỗi start new chat:', error);
    }
}

// Polling để cập nhật tin nhắn mới
function startPolling() {
    pollingInterval = setInterval(() => {
        if (currentConversationId) {
            loadMessages(currentConversationId);
        }
        loadConversations();
        loadUnreadCount();
    }, 3000); // Mỗi 3 giây
}

// Load số tin nhắn chưa đọc
async function loadUnreadCount() {
    try {
        const response = await apiCall('/api/chat/unread-count', { method: 'GET' });
        if (response && response.success && response.data) {
            const count = response.data.unread_count || 0;
            // Có thể hiển thị badge ở đâu đó
            console.log('Unread count:', count);
        }
    } catch (error) {
        // Ignore
    }
}

// Load danh sách phòng ban để chat
async function loadAvailableDepartments() {
    try {
        console.log('💬 [Chat] Loading departments...');
        const response = await apiCall('/api/chat/departments', { method: 'GET' });
        console.log('💬 [Chat] Departments response:', response);
        
        if (response && response.success) {
            const data = response.data || [];
            renderDepartments(data);
        } else {
            console.error('❌ [Chat] Error load departments:', response?.message || response?.error || 'Unknown error');
            $('#departmentsList').html(`
                <div class="text-center p-3">
                    <p class="text-danger">Lỗi: ${response?.message || response?.error || 'Không thể tải danh sách'}</p>
                </div>
            `);
        }
    } catch (error) {
        console.error('❌ [Chat] Error load departments:', error);
        $('#departmentsList').html(`
            <div class="text-center p-3">
                <p class="text-danger">Lỗi: ${error.message}</p>
            </div>
        `);
    }
}

// Render danh sách phòng ban
function renderDepartments(departments) {
    const container = $('#departmentsList');
    container.empty();
    
    if (departments.length === 0) {
        container.html(`
            <div class="text-center p-3">
                <p class="text-muted">Không có phòng ban nào</p>
            </div>
        `);
        return;
    }
    
    departments.forEach(dept => {
        const item = $(`
            <div class="list-group-item list-group-item-action department-item" data-department-id="${dept.id}">
                <div class="d-flex align-items-center justify-content-between">
                    <div>
                        <i class="fas fa-building mr-2 text-primary"></i>
                        <strong>${escapeHtml(dept.name)}</strong>
                    </div>
                    <span class="badge badge-primary">${dept.member_count || 0} người</span>
                </div>
            </div>
        `);
        
        item.on('click', () => {
            startDepartmentChat(dept.id, dept.name);
        });
        
        container.append(item);
    });
}

// Bắt đầu chat với phòng ban
async function startDepartmentChat(departmentId, departmentName) {
    $('#newGroupChatModal').modal('hide');
    
    try {
        console.log('💬 [Chat] Starting department chat:', departmentId);
        
        const response = await apiCall('/api/chat/department-chat', {
            method: 'POST',
            body: JSON.stringify({
                department_id: departmentId
            })
        });
        
        console.log('💬 [Chat] Department chat response:', response);
        
        if (response && response.success) {
            const conversationId = response.data.id;
            await openGroupConversation(conversationId, departmentName);
            await loadConversations();
        } else {
            alert('Lỗi: ' + (response?.message || response?.error || 'Không thể tạo group chat'));
        }
    } catch (error) {
        console.error('❌ [Chat] Error start department chat:', error);
        alert('Lỗi khi tạo group chat: ' + error.message);
    }
}

// Filter users
function filterUsers() {
    const search = $('#searchUsers').val().toLowerCase();
    $('.user-item').each(function() {
        const text = $(this).text().toLowerCase();
        $(this).toggle(text.includes(search));
    });
}

// Filter departments
function filterDepartments() {
    const search = $('#searchDepartments').val().toLowerCase();
    $('.department-item').each(function() {
        const text = $(this).text().toLowerCase();
        $(this).toggle(text.includes(search));
    });
}

// Filter conversations
function filterConversations() {
    const search = $('#searchConversations').val().toLowerCase();
    $('.conversation-item').each(function() {
        const text = $(this).text().toLowerCase();
        $(this).toggle(text.includes(search));
    });
}

// Format time
function formatTime(dateTime) {
    if (!dateTime) return '';
    try {
        const dt = new Date(dateTime);
        const now = new Date();
        const diff = now - dt;
        
        if (diff < 60000) return 'Vừa xong';
        if (diff < 3600000) return Math.floor(diff / 60000) + ' phút trước';
        if (diff < 86400000) return Math.floor(diff / 3600000) + ' giờ trước';
        if (diff < 604800000) return Math.floor(diff / 86400000) + ' ngày trước';
        
        return dt.toLocaleDateString('vi-VN');
    } catch (e) {
        return '';
    }
}

// Scroll to bottom
function scrollToBottom() {
    const container = $('#chatMessages');
    container.scrollTop(container[0].scrollHeight);
}

// Escape HTML
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// Get current user ID từ token
async function getCurrentUserId() {
    try {
        // Thử lấy từ admin profile trước
        const profile = await apiCall('/api/admin/profile', { method: 'GET' });
        if (profile && profile.success && profile.data) {
            currentUserId = profile.data.id;
            console.log('✅ [Chat] Current user ID (Admin):', currentUserId);
            return;
        }
        
        // Nếu không có admin profile, thử employee profile
        const empProfile = await apiCall('/api/employee/profile', { method: 'GET' });
        if (empProfile && empProfile.success && empProfile.data) {
            currentUserId = empProfile.data.id;
            console.log('✅ [Chat] Current user ID (Employee):', currentUserId);
            return;
        }
        
        console.warn('⚠️ [Chat] Không thể lấy user ID từ profile');
    } catch (error) {
        console.error('❌ [Chat] Lỗi get current user:', error);
    }
}


